import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AiService } from '../../ai.service';
import { REPORT_PROMPT } from './report.prompt';
import { SeveritySchema } from '../../../shared/schemas/severity.schema';
import { parseLlmJson } from '../../parse-llm-json';
import type {
  PerformanceFinding,
  IndexRecommendation,
  SecurityFinding,
  Severity,
} from '../../../shared/types/analysis.types';

const ReportSummarySchema = z.object({
  summary: z.string(),
  overallSeverity: SeveritySchema,
});

@Injectable()
export class ReportAgent {
  constructor(private readonly ai: AiService) {}

  async summarize(
    performanceFindings: PerformanceFinding[],
    indexRecommendations: IndexRecommendation[],
    securityFindings: SecurityFinding[],
  ): Promise<{ summary: string; overallSeverity: Severity }> {
    const findingsText = JSON.stringify(
      { performanceFindings, indexRecommendations, securityFindings },
      null,
      2,
    );

    const response = await this.ai.llm.invoke(
      `${REPORT_PROMPT}\n\nFindings:\n${findingsText}`,
    );
    const parsed = parseLlmJson(response.content);
    return ReportSummarySchema.parse(parsed);
  }
}
