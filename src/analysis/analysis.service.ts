import { Injectable } from '@nestjs/common';
import { AnalysisWorkflow } from './workflow/analysis.workflow';
import type { AnalysisReport } from '../shared/types/analysis.types';

@Injectable()
export class AnalysisService {
  constructor(private readonly workflow: AnalysisWorkflow) {}

  analyze(query: string): Promise<AnalysisReport> {
    return this.workflow.run(query);
  }
}
