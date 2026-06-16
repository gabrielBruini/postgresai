import { Test } from '@nestjs/testing';
import { IndexAgent } from './index.agent';
import { AiService } from '../../ai.service';

describe('IndexAgent', () => {
  let agent: IndexAgent;
  let invokeMock: jest.Mock;

  beforeEach(async () => {
    invokeMock = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        IndexAgent,
        {
          provide: AiService,
          useFactory: () => ({ llm: { invoke: invokeMock } }),
        },
      ],
    }).compile();

    agent = module.get(IndexAgent);
  });

  it('should recommend an index for an unindexed WHERE column', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({
        recommendations: [
          {
            severity: 'HIGH',
            table: 'orders',
            columns: ['status'],
            indexType: 'BTREE',
            reason: 'Column is used in WHERE clause with Seq Scan',
          },
        ],
      }),
    });

    const result = await agent.recommend(
      'SELECT * FROM orders WHERE status = $1',
      'Seq Scan on orders...',
    );

    expect(result).toHaveLength(1);
    expect(result[0].table).toBe('orders');
    expect(result[0].columns).toContain('status');
    expect(result[0].indexType).toBe('BTREE');
  });

  it('should return empty array when no indexes needed', async () => {
    invokeMock.mockResolvedValue({
      content: JSON.stringify({ recommendations: [] }),
    });

    const result = await agent.recommend('SELECT 1', '');
    expect(result).toEqual([]);
  });

  it('should throw when the LLM returns invalid JSON', async () => {
    invokeMock.mockResolvedValue({ content: 'invalid' });
    await expect(agent.recommend('SELECT 1', '')).rejects.toThrow();
  });
});
