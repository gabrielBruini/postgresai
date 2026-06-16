import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Query,
} from '@nestjs/common';
import { StatsService } from './stats.service';

@Controller('stats')
export class StatsController {
  constructor(private readonly service: StatsService) {}

  @Get()
  analyze(@Query('minTime') minTime?: string) {
    let parsed: number | undefined;
    if (minTime !== undefined) {
      parsed = Number(minTime);
      if (Number.isNaN(parsed) || parsed < 0) {
        throw new BadRequestException('minTime must be a non-negative number');
      }
    }
    return this.service.analyze(parsed);
  }

  @Delete()
  @HttpCode(204)
  reset() {
    return this.service.resetStats();
  }
}
