# PostgresAI

Database Copilot que analisa queries PostgreSQL e gera recomendações técnicas usando agentes de IA e **evidências reais do banco** (`EXPLAIN` e `pg_stat_statements`), em vez de adivinhações do LLM.

Construído com **NestJS**, **LangGraphJS**, **LangChain** e **Ollama** (LLM local).

---

## Como funciona

A análise nunca parte de achismo do modelo: primeiro coletamos evidências do PostgreSQL, depois o LLM **interpreta dados reais**.

```
POST /analysis
      │
      ▼
AnalysisService ──► LangGraph workflow
                         │
                         ▼
                  collectEvidence   → roda EXPLAIN no Postgres (READ ONLY)
                         │
        ┌────────────┬───┴────────┬────────────┬────────────┐   (em paralelo)
        ▼            ▼            ▼            ▼            ▼
   sqlAnalyzer   parsePlan   performance     index      security
        └────────────┴────────────┴────┬───────┴────────────┘
                                        ▼
                                  buildReport      → summary + overallSeverity
                                        │
                                        ▼
                                 AnalysisReport (JSON)
```

Os 5 agentes de análise rodam **em paralelo** (após o EXPLAIN) e o `buildReport` junta os resultados — cerca de 2.6x mais rápido que execução sequencial. Cada agente tem **responsabilidade única**, um **prompt próprio** e retorna **structured output** validado com Zod.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | NestJS + TypeScript |
| Orquestração de agentes | LangGraphJS |
| LLM | Ollama (local) via LangChain |
| Banco | PostgreSQL + TypeORM (acesso read-only) |
| Validação de output | Zod |
| Validação de input | class-validator |
| Infra | Docker Compose |

---

## Pré-requisitos

- **Node.js 20+**
- **Docker** (para o PostgreSQL)
- **[Ollama](https://ollama.com)** rodando localmente

---

## Setup

### 1. Variáveis de ambiente

```bash
cp .env.example .env
```

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=postgres

OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2

NODE_ENV=development
```

### 2. Subir o PostgreSQL

O `docker-compose.yml` já habilita a extensão `pg_stat_statements` via `shared_preload_libraries`.

```bash
docker-compose up -d
```

Habilite a extensão (uma vez):

```bash
docker exec postgresai-postgres-1 psql -U postgres -d postgres \
  -c "CREATE EXTENSION IF NOT EXISTS pg_stat_statements;"
```

> **Opcional** — para testar `POST /analysis` com tabelas reais, há um seed em `src/database/seed.sql`:
> ```bash
> docker exec -i postgresai-postgres-1 psql -U postgres -d postgres < src/database/seed.sql
> ```

### 3. Baixar o modelo do Ollama

```bash
ollama pull llama3.2
```

### 4. Subir a aplicação

```bash
npm install
npm run start:dev
```

A API sobe em `http://localhost:3000`.

---

## Rotas

### `POST /analysis`

Analisa uma query SQL na hora e retorna o relatório completo.

```bash
curl -X POST http://localhost:3000/analysis \
  -H "Content-Type: application/json" \
  -d '{"query": "SELECT * FROM orders o JOIN users u ON o.user_id = u.id WHERE o.status = '\''pending'\''"}'
```

Resposta (`AnalysisReport`):

```jsonc
{
  "summary": "Query usa sequential scan na tabela orders...",
  "overallSeverity": "HIGH",
  "sqlAnalysis": { "queryType": "SELECT", "tables": ["orders", "users"], "...": "..." },
  "executionPlan": { "nodeType": "Seq Scan", "totalCost": 500, "...": "..." },
  "performanceFindings": [ { "severity": "HIGH", "problem": "...", "recommendation": "..." } ],
  "indexRecommendations": [ { "severity": "HIGH", "table": "orders", "columns": ["status"], "...": "..." } ],
  "securityFindings": []
}
```

**Validação de segurança:** somente queries que começam com `SELECT` ou `WITH` são aceitas, e ponto-e-vírgula é bloqueado. Requisições inválidas retornam `400`.

### `GET /stats`

Consulta o `pg_stat_statements`, identifica as queries mais lentas e retorna um relatório de performance interpretado pelo LLM.

```bash
# todas as queries registradas
curl http://localhost:3000/stats

# apenas queries com tempo médio > 500ms
curl "http://localhost:3000/stats?minTime=500"
```

Retorna `503` se o `pg_stat_statements` não estiver habilitado ou não houver queries acima do threshold.

### `DELETE /stats`

Reseta as estatísticas do `pg_stat_statements` (`pg_stat_statements_reset()`). Útil para criar uma janela de observação limpa.

```bash
curl -X DELETE http://localhost:3000/stats   # 204 No Content
```

---

## Segurança

Duas camadas protegem contra SQL injection:

1. **Validação na entrada** (`IsSelectQuery`) — só aceita `SELECT`/`WITH`, rejeita `;` (bloqueia multi-statement).
2. **Transação `READ ONLY`** — o `EXPLAIN` roda dentro de `BEGIN READ ONLY ... ROLLBACK`, então nenhum DML é executado mesmo que a validação seja contornada. (`EXPLAIN` sem `ANALYZE` também não executa a query.)

Erros de query do PostgreSQL (tabela inexistente, sintaxe inválida, etc. — classe `42XXX`) são convertidos em `400 Bad Request` em vez de `500`.

---

## Testes

```bash
npm test           # unitários (43 testes)
npm run test:cov   # com cobertura
```

Padrão NestJS com `TestingModule`, mocks por agente no `beforeEach`. Cada agente, o workflow, o service de stats e o validador de SQL têm testes.

---

## Estrutura

```
src/
  analysis/          # POST /analysis — workflow LangGraph
    workflow/        #   graph.state.ts + analysis.workflow.ts
    dto/
  stats/             # GET/DELETE /stats — pg_stat_statements
  ai/
    ai.service.ts    # ChatOllama (format: json)
    agents/          # um agente por pasta, um prompt por agente
  postgres/          # acesso read-only (EXPLAIN, pg_stat_statements)
  shared/
    types/           # tipos do domínio
    schemas/         # SeveritySchema (normaliza LOW/HIGH do LLM)
    validators/      # IsSelectQuery
  database/          # conexão TypeORM
```

---

## Notas de configuração do LLM

- O Ollama é configurado com `format: 'json'` para forçar saída JSON válida.
- Se o `GET /stats` ou `POST /analysis` estiver lento, troque para um modelo mais leve no `.env` (ex: `OLLAMA_MODEL=llama3.2:1b` ou `qwen2.5:3b`).
