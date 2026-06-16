import { Injectable } from '@nestjs/common';
import { StateGraph, START, END } from '@langchain/langgraph';
import { PostgresService } from '../../postgres/postgres.service';
import { SqlAnalyzerAgent } from '../../ai/agents/sql-analyzer/sql-analyzer.agent';
import { ExecutionPlanAgent } from '../../ai/agents/execution-plan/execution-plan.agent';
import { PerformanceAgent } from '../../ai/agents/performance/performance.agent';
import { IndexAgent } from '../../ai/agents/index/index.agent';
import { SecurityAgent } from '../../ai/agents/security/security.agent';
import { ReportAgent } from '../../ai/agents/report/report.agent';
import { AnalysisStateAnnotation, type AnalysisState } from './graph.state';
import type { AnalysisReport } from '../../shared/types/analysis.types';

@Injectable()
export class AnalysisWorkflow {
  private readonly graph: ReturnType<typeof this.buildGraph>;

  constructor(
    private readonly postgres: PostgresService,
    private readonly sqlAnalyzer: SqlAnalyzerAgent,
    private readonly executionPlan: ExecutionPlanAgent,
    private readonly performance: PerformanceAgent,
    private readonly index: IndexAgent,
    private readonly security: SecurityAgent,
    private readonly report: ReportAgent,
  ) {
    this.graph = this.buildGraph();
  }

  private buildGraph() {
    return new StateGraph(AnalysisStateAnnotation)
      .addNode('collectEvidence', async (state: AnalysisState) => {
        const explainOutput = await this.postgres.explain(state.query);
        return { explainOutput };
      })
      .addNode('sqlAnalyzer', async (state: AnalysisState) => {
        const sqlAnalysis = await this.sqlAnalyzer.analyze(state.query);
        return { sqlAnalysis };
      })
      .addNode('parsePlan', async (state: AnalysisState) => {
        const executionPlan = await this.executionPlan.parse(
          state.explainOutput,
        );
        return { executionPlan };
      })
      .addNode('performance', async (state: AnalysisState) => {
        const performanceFindings = await this.performance.analyze(
          state.query,
          state.explainOutput,
        );
        return { performanceFindings };
      })
      .addNode('index', async (state: AnalysisState) => {
        const indexRecommendations = await this.index.recommend(
          state.query,
          state.explainOutput,
        );
        return { indexRecommendations };
      })
      .addNode('security', async (state: AnalysisState) => {
        const securityFindings = await this.security.analyze(state.query);
        return { securityFindings };
      })
      .addNode('buildReport', async (state: AnalysisState) => {
        const { summary, overallSeverity } = await this.report.summarize(
          state.performanceFindings,
          state.indexRecommendations,
          state.securityFindings,
        );

        const report: AnalysisReport = {
          summary,
          overallSeverity,
          sqlAnalysis: state.sqlAnalysis!,
          executionPlan: state.executionPlan,
          performanceFindings: state.performanceFindings,
          indexRecommendations: state.indexRecommendations,
          securityFindings: state.securityFindings,
        };

        return { report };
      })
      // EXPLAIN first (fast DB call), then fan out all 5 LLM agents in a
      // single parallel superstep, then join in buildReport. The agents write
      // to distinct state channels, so there is no write conflict.
      .addEdge(START, 'collectEvidence')
      .addEdge('collectEvidence', 'sqlAnalyzer')
      .addEdge('collectEvidence', 'parsePlan')
      .addEdge('collectEvidence', 'performance')
      .addEdge('collectEvidence', 'index')
      .addEdge('collectEvidence', 'security')
      .addEdge('sqlAnalyzer', 'buildReport')
      .addEdge('parsePlan', 'buildReport')
      .addEdge('performance', 'buildReport')
      .addEdge('index', 'buildReport')
      .addEdge('security', 'buildReport')
      .addEdge('buildReport', END)
      .compile();
  }

  async run(query: string): Promise<AnalysisReport> {
    const result = await this.graph.invoke({ query });
    return result.report!;
  }
}
