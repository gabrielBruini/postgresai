import { Test } from '@nestjs/testing';
import { PerformanceAgent } from './performance.agent';
import { AiService } from '../../ai.service';

describe('PerformanceAgent', () => {
  let agent: PerformanceAgent;
  let invokeMock: jest.Mock;

  beforeEach(async () => {
    invokeMock = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        PerformanceAgent,
        {
          provide: AiService,
          useFactory: () => ({ llm: { invoke: invokeMock } }),
        },
      ],
    }).compile();

    agent = module.get(PerformanceAgent);
  });

  it('should return performance findings for a bad query', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({
        findings: [
          {
            severity: 'HIGH',
            problem: 'Sequential Scan on large table',
            recommendation: 'Create index on status column',
          },
        ],
      }),
    });

    const result = await agent.analyze('SELECT * FROM orders', 'Seq Scan on orders...');

    expect(result).toHaveLength(1);
    expect(result[0].severity).toBe('HIGH');
    expect(result[0].problem).toBe('Sequential Scan on large table');
  });

  it('should return empty array when no issues found', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({ findings: [] }),
    });

    const result = await agent.analyze('SELECT 1', '');
    expect(result).toEqual([]);
  });

  it('should throw when the LLM returns invalid JSON', async () => {
    invokeMock.mockResolvedValue({ content: 'invalid' });
    await expect(agent.analyze('SELECT 1', '')).rejects.toThrow();
  });
});
