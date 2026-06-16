import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AiService } from '../../ai.service';
import { STATS_PROMPT } from './stats.prompt';
import { SeveritySchema } from '../../../shared/schemas/severity.schema';
import { parseLlmJson } from '../../parse-llm-json';
import type { PgStatStatement, StatsReport } from '../../../shared/types/analysis.types';

const StatsReportSchema = z.object({
  summary: z.string(),
  overallSeverity: SeveritySchema,
  totalQueriesAnalyzed: z.number(),
  queries: z.array(
    z.object({
      query: z.string(),
      calls: z.number(),
      meanExecTime: z.number(),
      severity: SeveritySchema,
      problem: z.string(),
      recommendation: z.string(),
    }),
  ),
});

@Injectable()
export class StatsAgent {
  constructor(private readonly ai: AiService) {}

  async analyze(statements: PgStatStatement[]): Promise<StatsReport> {
    const response = await this.ai.llm.invoke(
      `${STATS_PROMPT}\n\nStatements:\n${JSON.stringify(statements, null, 2)}`,
    );
    const parsed = parseLlmJson(response.content);
    return StatsReportSchema.parse(parsed);
  }
}
