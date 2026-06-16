import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { SqlAnalyzerAgent } from './agents/sql-analyzer/sql-analyzer.agent';
import { ExecutionPlanAgent } from './agents/execution-plan/execution-plan.agent';
import { PerformanceAgent } from './agents/performance/performance.agent';
import { IndexAgent } from './agents/index/index.agent';
import { SecurityAgent } from './agents/security/security.agent';
import { ReportAgent } from './agents/report/report.agent';
import { StatsAgent } from './agents/stats/stats.agent';

const agents = [
  SqlAnalyzerAgent,
  ExecutionPlanAgent,
  PerformanceAgent,
  IndexAgent,
  SecurityAgent,
  ReportAgent,
  StatsAgent,
];

@Module({
  providers: [AiService, ...agents],
  exports: [AiService, ...agents],
})
export class AiModule {}
