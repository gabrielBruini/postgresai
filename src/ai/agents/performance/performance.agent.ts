import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AiService } from '../../ai.service';
import { PERFORMANCE_PROMPT } from './performance.prompt';
import { SeveritySchema } from '../../../shared/schemas/severity.schema';
import { parseLlmJson } from '../../parse-llm-json';
import type { PerformanceFinding } from '../../../shared/types/analysis.types';

const PerformanceFindingSchema = z.object({
  severity: SeveritySchema,
  problem: z.string(),
  recommendation: z.string(),
});

const PerformanceResponseSchema = z.object({
  findings: z.array(PerformanceFindingSchema),
});

@Injectable()
export class PerformanceAgent {
  constructor(private readonly ai: AiService) {}

  async analyze(query: string, explainOutput: string): Promise<PerformanceFinding[]> {
    const response = await this.ai.llm.invoke(
      `${PERFORMANCE_PROMPT}\n\nQuery:\n${query}\n\nEXPLAIN output:\n${explainOutput}`,
    );
    const parsed = parseLlmJson(response.content);
    return PerformanceResponseSchema.parse(parsed).findings;
  }
}
