import { Test } from '@nestjs/testing';
import { SecurityAgent } from './security.agent';
import { AiService } from '../../ai.service';

describe('SecurityAgent', () => {
  let agent: SecurityAgent;
  let invokeMock: jest.Mock;

  beforeEach(async () => {
    invokeMock = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        SecurityAgent,
        {
          provide: AiService,
          useFactory: () => ({ llm: { invoke: invokeMock } }),
        },
      ],
    }).compile();

    agent = module.get(SecurityAgent);
  });

  it('should detect SQL injection risk', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({
        findings: [
          {
            severity: 'CRITICAL',
            problem: 'Potential SQL injection via string concatenation',
            recommendation: 'Use parameterized queries ($1, $2) instead of string interpolation',
          },
        ],
      }),
    });

    const result = await agent.analyze("SELECT * FROM users WHERE name = '" + "user_input'");

    expect(result).toHaveLength(1);
    expect(result[0].severity).toBe('CRITICAL');
  });

  it('should return empty array for safe queries', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({ findings: [] }),
    });

    const result = await agent.analyze('SELECT id, name FROM users WHERE id = $1');
    expect(result).toEqual([]);
  });

  it('should throw when the LLM returns invalid JSON', async () => {
    invokeMock.mockResolvedValue({ content: 'invalid' });
    await expect(agent.analyze('SELECT 1')).rejects.toThrow();
  });
});
