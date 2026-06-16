import { Module } from '@nestjs/common';
import { StatsController } from './stats.controller';
import { StatsService } from './stats.service';
import { StatsAgent } from '../ai/agents/stats/stats.agent';
import { AiModule } from '../ai/ai.module';
import { PostgresModule } from '../postgres/postgres.module';

@Module({
  imports: [AiModule, PostgresModule],
  controllers: [StatsController],
  providers: [StatsService, StatsAgent],
})
export class StatsModule {}
