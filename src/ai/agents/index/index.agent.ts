import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AiService } from '../../ai.service';
import { INDEX_PROMPT } from './index.prompt';
import { SeveritySchema } from '../../../shared/schemas/severity.schema';
import { parseLlmJson } from '../../parse-llm-json';
import type { IndexRecommendation } from '../../../shared/types/analysis.types';

const IndexRecommendationSchema = z.object({
  severity: SeveritySchema,
  table: z.string(),
  columns: z.array(z.string()),
  indexType: z.string(),
  reason: z.string(),
});

const IndexResponseSchema = z.object({
  recommendations: z.array(IndexRecommendationSchema),
});

@Injectable()
export class IndexAgent {
  constructor(private readonly ai: AiService) {}

  async recommend(query: string, explainOutput: string): Promise<IndexRecommendation[]> {
    const response = await this.ai.llm.invoke(
      `${INDEX_PROMPT}\n\nQuery:\n${query}\n\nEXPLAIN output:\n${explainOutput}`,
    );
    const parsed = parseLlmJson(response.content);
    return IndexResponseSchema.parse(parsed).recommendations;
  }
}
