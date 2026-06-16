import { Module } from '@nestjs/common';
import { AnalysisController } from './analysis.controller';
import { AnalysisService } from './analysis.service';
import { AnalysisWorkflow } from './workflow/analysis.workflow';
import { AiModule } from '../ai/ai.module';
import { PostgresModule } from '../postgres/postgres.module';

@Module({
  imports: [AiModule, PostgresModule],
  controllers: [AnalysisController],
  providers: [AnalysisService, AnalysisWorkflow],
})
export class AnalysisModule {}
