import { Test } from '@nestjs/testing';
import { AnalysisService } from './analysis.service';
import { AnalysisWorkflow } from './workflow/analysis.workflow';
import type { AnalysisReport } from '../shared/types/analysis.types';

const mockReport: AnalysisReport = {
  summary: 'Query has a sequential scan.',
  overallSeverity: 'HIGH',
  sqlAnalysis: {
    queryType: 'SELECT',
    tables: ['users'],
    hasWhereClause: false,
    hasJoins: false,
    hasSubqueries: false,
    estimatedComplexity: 'HIGH',
  },
  executionPlan: null,
  performanceFindings: [{ severity: 'HIGH', problem: 'Seq Scan', recommendation: 'Add index' }],
  indexRecommendations: [],
  securityFindings: [],
};

describe('AnalysisService', () => {
  let service: AnalysisService;
  let workflowMock: { run: jest.Mock };

  beforeEach(async () => {
    workflowMock = { run: jest.fn() };

    const module = await Test.createTestingModule({
      providers: [
        AnalysisService,
        { provide: AnalysisWorkflow, useValue: workflowMock },
      ],
    }).compile();

    service = module.get(AnalysisService);
  });

  it('should delegate to the workflow and return the report', async () => {
    workflowMock.run.mockResolvedValue(mockReport);

    const result = await service.analyze('SELECT * FROM users');

    expect(workflowMock.run).toHaveBeenCalledWith('SELECT * FROM users');
    expect(result).toEqual(mockReport);
  });
});
