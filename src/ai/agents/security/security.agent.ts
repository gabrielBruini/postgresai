import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AiService } from '../../ai.service';
import { SECURITY_PROMPT } from './security.prompt';
import { SeveritySchema } from '../../../shared/schemas/severity.schema';
import { parseLlmJson } from '../../parse-llm-json';
import type { SecurityFinding } from '../../../shared/types/analysis.types';

const SecurityFindingSchema = z.object({
  severity: SeveritySchema,
  problem: z.string(),
  recommendation: z.string(),
});

const SecurityResponseSchema = z.object({
  findings: z.array(SecurityFindingSchema),
});

@Injectable()
export class SecurityAgent {
  constructor(private readonly ai: AiService) {}

  async analyze(query: string): Promise<SecurityFinding[]> {
    const response = await this.ai.llm.invoke(
      `${SECURITY_PROMPT}\n\nQuery:\n${query}`,
    );
    const parsed = parseLlmJson(response.content);
    return SecurityResponseSchema.parse(parsed).findings;
  }
}
