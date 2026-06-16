import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AiService } from '../../ai.service';
import { EXECUTION_PLAN_PROMPT } from './execution-plan.prompt';
import { parseLlmJson } from '../../parse-llm-json';
import type { ExecutionPlanResult } from '../../../shared/types/analysis.types';

const ExecutionPlanSchema = z.object({
  nodeType: z.string(),
  estimatedRows: z.number(),
  actualRows: z.number().nullable(),
  totalCost: z.number(),
  planningTime: z.number().nullable(),
  executionTime: z.number().nullable(),
});

@Injectable()
export class ExecutionPlanAgent {
  constructor(private readonly ai: AiService) {}

  async parse(explainOutput: string): Promise<ExecutionPlanResult> {
    const response = await this.ai.llm.invoke(
      `${EXECUTION_PLAN_PROMPT}\n\nEXPLAIN output:\n${explainOutput}`,
    );
    const parsed = parseLlmJson(response.content);
    return { raw: explainOutput, ...ExecutionPlanSchema.parse(parsed) };
  }
}
