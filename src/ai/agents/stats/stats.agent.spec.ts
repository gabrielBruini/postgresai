import { Test } from '@nestjs/testing';
import { StatsAgent } from './stats.agent';
import { AiService } from '../../ai.service';

const mockStatements = [
  { query: 'SELECT * FROM orders', calls: 500, meanExecTime: 800, totalExecTime: 400000 },
  { query: 'SELECT * FROM users WHERE email = $1', calls: 1000, meanExecTime: 250, totalExecTime: 250000 },
];

describe('StatsAgent', () => {
  let agent: StatsAgent;
  let invokeMock: jest.Mock;

  beforeEach(async () => {
    invokeMock = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        StatsAgent,
        {
          provide: AiService,
          useFactory: () => ({ llm: { invoke: invokeMock } }),
        },
      ],
    }).compile();

    agent = module.get(StatsAgent);
  });

  it('should return a stats report from pg_stat_statements data', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({
        summary: 'Two slow queries detected. Orders table has critical performance issues.',
        overallSeverity: 'HIGH',
        totalQueriesAnalyzed: 2,
        queries: [
          {
            query: 'SELECT * FROM orders',
            calls: 500,
            meanExecTime: 800,
            severity: 'HIGH',
            problem: 'Full table scan on orders',
            recommendation: 'Add index on orders.created_at',
          },
          {
            query: 'SELECT * FROM users WHERE email = $1',
            calls: 1000,
            meanExecTime: 250,
            severity: 'MEDIUM',
            problem: 'Missing index on email column',
            recommendation: 'CREATE INDEX ON users(email)',
          },
        ],
      }),
    });

    const result = await agent.analyze(mockStatements);

    expect(result.overallSeverity).toBe('HIGH');
    expect(result.totalQueriesAnalyzed).toBe(2);
    expect(result.queries).toHaveLength(2);
    expect(result.queries[0].severity).toBe('HIGH');
  });

  it('should throw when the LLM returns invalid JSON', async () => {
    invokeMock.mockResolvedValue({ content: 'invalid' });
    await expect(agent.analyze(mockStatements)).rejects.toThrow();
  });
});
