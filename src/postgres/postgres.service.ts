import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { PgStatStatement } from '../shared/types/analysis.types';

// PostgreSQL error codes in the 42XXX class are all user/query errors
const PG_USER_ERROR_CODES = new Set([
  '42P01', // undefined_table
  '42703', // undefined_column
  '42601', // syntax_error
  '42883', // undefined_function
  '42P02', // undefined_parameter
]);

@Injectable()
export class PostgresService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async explain(query: string): Promise<string> {
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    try {
      await runner.query('BEGIN READ ONLY');
      const rows: Record<string, string>[] = await runner.query(
        `EXPLAIN ${query}`,
      );
      await runner.query('ROLLBACK');
      return rows.map((r) => Object.values(r)[0]).join('\n');
    } catch (err: any) {
      await runner.query('ROLLBACK').catch(() => {});
      if (PG_USER_ERROR_CODES.has(err?.code)) {
        throw new BadRequestException(err.message);
      }
      throw err;
    } finally {
      await runner.release();
    }
  }

  async resetStats(): Promise<void> {
    await this.dataSource.query('SELECT pg_stat_statements_reset()');
  }

  async getSlowQueries(minMeanTimeMs = 0): Promise<PgStatStatement[]> {
    try {
      return await this.dataSource.query(
        `SELECT left(query, 200) AS query, calls,
                mean_exec_time AS "meanExecTime",
                total_exec_time AS "totalExecTime"
         FROM pg_stat_statements
         WHERE mean_exec_time > $1
           AND query NOT LIKE '%pg_stat%'
         ORDER BY mean_exec_time DESC
         LIMIT 5`,
        [minMeanTimeMs],
      );
    } catch (err: any) {
      if (err?.code === '42P01' || err?.code === '42883') {
        return [];
      }
      throw err;
    }
  }
}
