import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { PostgresService } from './postgres.service';

describe('PostgresService', () => {
  let service: PostgresService;
  let runnerQueryMock: jest.Mock;
  let dataSourceQueryMock: jest.Mock;
  let mockQueryRunner: Record<string, jest.Mock>;

  beforeEach(async () => {
    runnerQueryMock = jest.fn().mockResolvedValue(undefined);
    dataSourceQueryMock = jest.fn();

    mockQueryRunner = {
      connect: jest.fn(),
      query: runnerQueryMock,
      release: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        PostgresService,
        {
          provide: DataSource,
          useValue: {
            createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
            query: dataSourceQueryMock,
          },
        },
      ],
    }).compile();

    service = module.get(PostgresService);
  });

  describe('explain', () => {
    it('should return the EXPLAIN output as a string', async () => {
      runnerQueryMock
        .mockResolvedValueOnce(undefined) // BEGIN READ ONLY
        .mockResolvedValueOnce([
          { 'QUERY PLAN': 'Seq Scan on users  (cost=0.00..1.01 rows=1 width=8)' },
          { 'QUERY PLAN': '  Filter: (id = 1)' },
        ]) // EXPLAIN
        .mockResolvedValueOnce(undefined); // ROLLBACK

      const result = await service.explain('SELECT * FROM users WHERE id = 1');

      expect(runnerQueryMock).toHaveBeenCalledWith('BEGIN READ ONLY');
      expect(runnerQueryMock).toHaveBeenCalledWith('EXPLAIN SELECT * FROM users WHERE id = 1');
      expect(runnerQueryMock).toHaveBeenCalledWith('ROLLBACK');
      expect(result).toContain('Seq Scan on users');
      expect(result).toContain('Filter: (id = 1)');
    });

    it('should always release the query runner', async () => {
      runnerQueryMock
        .mockResolvedValueOnce(undefined) // BEGIN READ ONLY
        .mockResolvedValueOnce([])        // EXPLAIN → empty rows
        .mockResolvedValueOnce(undefined); // ROLLBACK

      await service.explain('SELECT 1');

      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should throw BadRequestException when table does not exist (42P01)', async () => {
      runnerQueryMock
        .mockResolvedValueOnce(undefined) // BEGIN READ ONLY
        .mockRejectedValueOnce(
          Object.assign(new Error('relation "users" does not exist'), { code: '42P01' }),
        );
      // ROLLBACK in catch falls back to default mockResolvedValue(undefined)

      await expect(service.explain('SELECT * FROM users')).rejects.toThrow(BadRequestException);
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should throw BadRequestException on syntax error (42601)', async () => {
      runnerQueryMock
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(
          Object.assign(new Error('syntax error at or near "SELEC"'), { code: '42601' }),
        );

      await expect(service.explain('SELEC 1')).rejects.toThrow(BadRequestException);
    });

    it('should rethrow non-user errors as-is', async () => {
      runnerQueryMock.mockRejectedValueOnce(new Error('connection refused'));

      await expect(service.explain('SELECT 1')).rejects.toThrow('connection refused');
    });
  });

  describe('getSlowQueries', () => {
    it('should return slow queries from pg_stat_statements', async () => {
      dataSourceQueryMock.mockResolvedValue([
        { query: 'SELECT * FROM orders', calls: 100, meanExecTime: 500, totalExecTime: 50000 },
      ]);

      const result = await service.getSlowQueries(100);
      expect(result).toHaveLength(1);
      expect(result[0].meanExecTime).toBe(500);
    });

    it('should return empty array when pg_stat_statements is not enabled', async () => {
      dataSourceQueryMock.mockRejectedValue(
        Object.assign(new Error('relation "pg_stat_statements" does not exist'), {
          code: '42P01',
        }),
      );

      const result = await service.getSlowQueries();
      expect(result).toEqual([]);
    });

    it('should rethrow errors unrelated to the missing extension', async () => {
      dataSourceQueryMock.mockRejectedValue(
        Object.assign(new Error('connection terminated'), { code: '08006' }),
      );

      await expect(service.getSlowQueries()).rejects.toThrow('connection terminated');
    });
  });
});
