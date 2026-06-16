import { Test } from '@nestjs/testing';
import { AnalysisWorkflow } from './analysis.workflow';
import { PostgresService } from '../../postgres/postgres.service';
import { SqlAnalyzerAgent } from '../../ai/agents/sql-analyzer/sql-analyzer.agent';
import { ExecutionPlanAgent } from '../../ai/agents/execution-plan/execution-plan.agent';
import { PerformanceAgent } from '../../ai/agents/performance/performance.agent';
import { IndexAgent } from '../../ai/agents/index/index.agent';
import { SecurityAgent } from '../../ai/agents/security/security.agent';
import { ReportAgent } from '../../ai/agents/report/report.agent';

describe('AnalysisWorkflow', () => {
  let workflow: AnalysisWorkflow;

  const mockPostgres = { explain: jest.fn() };
  const mockSqlAnalyzer = { analyze: jest.fn() };
  const mockExecutionPlan = { parse: jest.fn() };
  const mockPerformance = { analyze: jest.fn() };
  const mockIndex = { recommend: jest.fn() };
  const mockSecurity = { analyze: jest.fn() };
  const mockReport = { summarize: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockPostgres.explain.mockResolvedValue(
      'Seq Scan on users  (cost=0.00..1.01 rows=1 width=8)',
    );
    mockSqlAnalyzer.analyze.mockResolvedValue({
      queryType: 'SELECT',
      tables: ['users'],
      hasWhereClause: false,
      hasJoins: false,
      hasSubqueries: false,
      estimatedComplexity: 'HIGH',
    });
    mockExecutionPlan.parse.mockResolvedValue({
      raw: 'Seq Scan on users...',
      nodeType: 'Seq Scan',
      estimatedRows: 1000,
      actualRows: null,
      totalCost: 500,
      planningTime: null,
      executionTime: null,
    });
    mockPerformance.analyze.mockResolvedValue([
      { severity: 'HIGH', problem: 'Sequential Scan', recommendation: 'Add index on id' },
    ]);
    mockIndex.recommend.mockResolvedValue([]);
    mockSecurity.analyze.mockResolvedValue([]);
    mockReport.summarize.mockResolvedValue({
      summary: 'Query uses a sequential scan on users table.',
      overallSeverity: 'HIGH',
    });

    const module = await Test.createTestingModule({
      providers: [
        AnalysisWorkflow,
        { provide: PostgresService, useValue: mockPostgres },
        { provide: SqlAnalyzerAgent, useValue: mockSqlAnalyzer },
        { provide: ExecutionPlanAgent, useValue: mockExecutionPlan },
        { provide: PerformanceAgent, useValue: mockPerformance },
        { provide: IndexAgent, useValue: mockIndex },
        { provide: SecurityAgent, useValue: mockSecurity },
        { provide: ReportAgent, useValue: mockReport },
      ],
    }).compile();

    workflow = module.get(AnalysisWorkflow);
  });

  it('should run the full pipeline and return a complete report', async () => {
    const report = await workflow.run('SELECT * FROM users');

    expect(mockPostgres.explain).toHaveBeenCalledWith('SELECT * FROM users');
    expect(mockSqlAnalyzer.analyze).toHaveBeenCalledWith('SELECT * FROM users');
    expect(mockReport.summarize).toHaveBeenCalledWith(
      [{ severity: 'HIGH', problem: 'Sequential Scan', recommendation: 'Add index on id' }],
      [],
      [],
    );
    expect(report.overallSeverity).toBe('HIGH');
    expect(report.summary).toContain('sequential scan');
    expect(report.sqlAnalysis.queryType).toBe('SELECT');
  });

  it('should run each agent exactly once (parallel fan-in joins cleanly)', async () => {
    await workflow.run('SELECT * FROM users');

    expect(mockPostgres.explain).toHaveBeenCalledTimes(1);
    expect(mockSqlAnalyzer.analyze).toHaveBeenCalledTimes(1);
    expect(mockExecutionPlan.parse).toHaveBeenCalledTimes(1);
    expect(mockPerformance.analyze).toHaveBeenCalledTimes(1);
    expect(mockIndex.recommend).toHaveBeenCalledTimes(1);
    expect(mockSecurity.analyze).toHaveBeenCalledTimes(1);
    expect(mockReport.summarize).toHaveBeenCalledTimes(1);
  });

  it('should pass the explain output to the performance and index agents', async () => {
    await workflow.run('SELECT * FROM users');

    expect(mockPerformance.analyze).toHaveBeenCalledWith(
      'SELECT * FROM users',
      'Seq Scan on users  (cost=0.00..1.01 rows=1 width=8)',
    );
    expect(mockIndex.recommend).toHaveBeenCalledWith(
      'SELECT * FROM users',
      'Seq Scan on users  (cost=0.00..1.01 rows=1 width=8)',
    );
  });
});
