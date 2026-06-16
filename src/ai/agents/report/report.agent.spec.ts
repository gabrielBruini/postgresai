import { Test } from '@nestjs/testing';
import { ReportAgent } from './report.agent';
import { AiService } from '../../ai.service';

describe('ReportAgent', () => {
  let agent: ReportAgent;
  let invokeMock: jest.Mock;

  beforeEach(async () => {
    invokeMock = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        ReportAgent,
        {
          provide: AiService,
          useFactory: () => ({ llm: { invoke: invokeMock } }),
        },
      ],
    }).compile();

    agent = module.get(ReportAgent);
  });

  it('should produce a summary with CRITICAL severity when critical findings exist', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({
        summary: 'Query has critical security and performance issues.',
        overallSeverity: 'CRITICAL',
      }),
    });

    const result = await agent.summarize(
      [{ severity: 'HIGH', problem: 'Seq Scan', recommendation: 'Add index' }],
      [],
      [{ severity: 'CRITICAL', problem: 'SQL injection', recommendation: 'Use params' }],
    );

    expect(result.overallSeverity).toBe('CRITICAL');
    expect(result.summary).toContain('critical');
  });

  it('should produce LOW severity for clean queries', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({
        summary: 'Query looks well-optimized with no issues found.',
        overallSeverity: 'LOW',
      }),
    });

    const result = await agent.summarize([], [], []);

    expect(result.overallSeverity).toBe('LOW');
  });

  it('should throw when the LLM returns invalid JSON', async () => {
    invokeMock.mockResolvedValue({ content: 'invalid' });
    await expect(agent.summarize([], [], [])).rejects.toThrow();
  });
});
