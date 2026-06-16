import { Test } from '@nestjs/testing';
import { SqlAnalyzerAgent } from './sql-analyzer.agent';
import { AiService } from '../../ai.service';

describe('SqlAnalyzerAgent', () => {
  let agent: SqlAnalyzerAgent;
  let invokeMock: jest.Mock;

  beforeEach(async () => {
    invokeMock = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        SqlAnalyzerAgent,
        {
          provide: AiService,
          useFactory: () => ({ llm: { invoke: invokeMock } }),
        },
      ],
    }).compile();

    agent = module.get(SqlAnalyzerAgent);
  });

  it('should analyze a simple SELECT query', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({
        queryType: 'SELECT',
        tables: ['users'],
        hasWhereClause: true,
        hasJoins: false,
        hasSubqueries: false,
        estimatedComplexity: 'LOW',
      }),
    });

    const result = await agent.analyze('SELECT * FROM users WHERE id = 1');

    expect(result.queryType).toBe('SELECT');
    expect(result.tables).toEqual(['users']);
    expect(result.estimatedComplexity).toBe('LOW');
  });

  it('should detect HIGH complexity for a query with joins and subqueries', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({
        queryType: 'SELECT',
        tables: ['orders', 'users', 'products'],
        hasWhereClause: true,
        hasJoins: true,
        hasSubqueries: true,
        estimatedComplexity: 'HIGH',
      }),
    });

    const result = await agent.analyze(
      'SELECT * FROM orders o JOIN users u ON o.user_id = u.id WHERE u.id IN (SELECT id FROM users WHERE active = true)',
    );

    expect(result.hasJoins).toBe(true);
    expect(result.hasSubqueries).toBe(true);
    expect(result.estimatedComplexity).toBe('HIGH');
  });

  it('should throw when the LLM returns invalid JSON', async () => {
    invokeMock.mockResolvedValue({ content: 'not valid json' });
    await expect(agent.analyze('SELECT 1')).rejects.toThrow();
  });

  it('should throw when the LLM response is missing required fields', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({ queryType: 'SELECT' }),
    });
    await expect(agent.analyze('SELECT 1')).rejects.toThrow();
  });
});
