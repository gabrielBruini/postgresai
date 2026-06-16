import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AiService } from '../../ai.service';
import { SQL_ANALYZER_PROMPT } from './sql-analyzer.prompt';
import { SeveritySchema } from '../../../shared/schemas/severity.schema';
import { parseLlmJson } from '../../parse-llm-json';
import type { SqlAnalysis } from '../../../shared/types/analysis.types';

const SqlAnalysisSchema = z.object({
  queryType: z.string(),
  tables: z.array(z.string()),
  hasWhereClause: z.boolean(),
  hasJoins: z.boolean(),
  hasSubqueries: z.boolean(),
  estimatedComplexity: SeveritySchema,
});

@Injectable()
export class SqlAnalyzerAgent {
  constructor(private readonly ai: AiService) {}

  async analyze(query: string): Promise<SqlAnalysis> {
    const response = await this.ai.llm.invoke(
      `${SQL_ANALYZER_PROMPT}\n\nQuery: ${query}`,
    );
    const parsed = parseLlmJson(response.content);
    return SqlAnalysisSchema.parse(parsed);
  }
}