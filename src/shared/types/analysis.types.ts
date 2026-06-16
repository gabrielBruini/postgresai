export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface SqlAnalysis {
  queryType: string;
  tables: string[];
  hasWhereClause: boolean;
  hasJoins: boolean;
  hasSubqueries: boolean;
  estimatedComplexity: Severity;
}

export interface ExecutionPlanResult {
  raw: string;
  nodeType: string;
  estimatedRows: number;
  actualRows: number | null;
  totalCost: number;
  planningTime: number | null;
  executionTime: number | null;
}

export interface PerformanceFinding {
  severity: Severity;
  problem: string;
  recommendation: string;
}

export interface IndexRecommendation {
  severity: Severity;
  table: string;
  columns: string[];
  indexType: string;
  reason: string;
}

export interface SecurityFinding {
  severity: Severity;
  problem: string;
  recommendation: string;
}

export interface PgStatStatement {
  query: string;
  calls: number;
  meanExecTime: number;
  totalExecTime: number;
}

export interface StatsQueryReport {
  query: string;
  calls: number;
  meanExecTime: number;
  severity: Severity;
  problem: string;
  recommendation: string;
}

export interface StatsReport {
  summary: string;
  overallSeverity: Severity;
  totalQueriesAnalyzed: number;
  queries: StatsQueryReport[];
}

export interface AnalysisReport {
  summary: string;
  overallSeverity: Severity;
  sqlAnalysis: SqlAnalysis;
  executionPlan: ExecutionPlanResult | null;
  performanceFindings: PerformanceFinding[];
  indexRecommendations: IndexRecommendation[];
  securityFindings: SecurityFinding[];
}