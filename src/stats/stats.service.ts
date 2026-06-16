import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PostgresService } from '../postgres/postgres.service';
import { StatsAgent } from '../ai/agents/stats/stats.agent';
import type { StatsReport } from '../shared/types/analysis.types';

@Injectable()
export class StatsService {
  constructor(
    private readonly postgres: PostgresService,
    private readonly statsAgent: StatsAgent,
  ) {}

  resetStats(): Promise<void> {
    return this.postgres.resetStats();
  }

  async analyze(minMeanTimeMs = 0): Promise<StatsReport> {
    const statements = await this.postgres.getSlowQueries(minMeanTimeMs);

    if (statements.length === 0) {
      throw new ServiceUnavailableException(
        'No slow queries found. pg_stat_statements may not be enabled or no queries exceed the threshold.',
      );
    }

    return this.statsAgent.analyze(statements);
  }
}
