import { Test } from '@nestjs/testing';
import { ExecutionPlanAgent } from './execution-plan.agent';
import { AiService } from '../../ai.service';

const EXPLAIN_OUTPUT = `Seq Scan on users  (cost=0.00..1.01 rows=1 width=244)
  Filter: (id = 1)`;

describe('ExecutionPlanAgent', () => {
  let agent: ExecutionPlanAgent;
  let invokeMock: jest.Mock;

  beforeEach(async () => {
    invokeMock = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        ExecutionPlanAgent,
        {
          provide: AiService,
          useFactory: () => ({ llm: { invoke: invokeMock } }),
        },
      ],
    }).compile();

    agent = module.get(ExecutionPlanAgent);
  });

  it('should parse a sequential scan plan', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({
        nodeType: 'Seq Scan',
        estimatedRows: 1,
        actualRows: null,
        totalCost: 1.01,
        planningTime: null,
        executionTime: null,
      }),
    });

    const result = await agent.parse(EXPLAIN_OUTPUT);

    expect(result.nodeType).toBe('Seq Scan');
    expect(result.totalCost).toBe(1.01);
    expect(result.raw).toBe(EXPLAIN_OUTPUT);
  });

  it('should parse EXPLAIN ANALYZE output with actual rows and timing', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({
        nodeType: 'Index Scan',
        estimatedRows: 1,
        actualRows: 1,
        totalCost: 8.29,
        planningTime: 0.123,
        executionTime: 0.045,
      }),
    });

    const result = await agent.parse('Index Scan...');

    expect(result.actualRows).toBe(1);
    expect(result.planningTime).toBe(0.123);
    expect(result.executionTime).toBe(0.045);
  });

  it('should throw when the LLM returns invalid JSON', async () => {
    invokeMock.mockResolvedValue({ content: 'invalid' });
    await expect(agent.parse(EXPLAIN_OUTPUT)).rejects.toThrow();
  });
});
