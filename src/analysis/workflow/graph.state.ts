import { Annotation } from '@langchain/langgraph';
import type {
  SqlAnalysis,
  ExecutionPlanResult,
  PerformanceFinding,
  IndexRecommendation,
  SecurityFinding,
  AnalysisReport,
} from '../../shared/types/analysis.types';

export const AnalysisStateAnnotation = Annotation.Root({
  query: Annotation<string>(),
  explainOutput: Annotation<string>({
    value: (_, b) => b,
    default: () => '',
  }),
  sqlAnalysis: Annotation<SqlAnalysis | null>({
    value: (_, b) => b,
    default: () => null,
  }),
  executionPlan: Annotation<ExecutionPlanResult | null>({
    value: (_, b) => b,
    default: () => null,
  }),
  performanceFindings: Annotation<PerformanceFinding[]>({
    value: (_, b) => b,
    default: () => [],
  }),
  indexRecommendations: Annotation<IndexRecommendation[]>({
    value: (_, b) => b,
    default: () => [],
  }),
  securityFindings: Annotation<SecurityFinding[]>({
    value: (_, b) => b,
    default: () => [],
  }),
  report: Annotation<AnalysisReport | null>({
    value: (_, b) => b,
    default: () => null,
  }),
});

export type AnalysisState = typeof AnalysisStateAnnotation.State;
