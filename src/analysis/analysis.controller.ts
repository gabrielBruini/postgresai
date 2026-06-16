import { Controller, Post, Body } from '@nestjs/common';
import { AnalysisService } from './analysis.service';
import { CreateAnalysisDto } from './dto/create-analysis.dto';

@Controller('analysis')
export class AnalysisController {
  constructor(private readonly service: AnalysisService) {}

  @Post()
  analyze(@Body() dto: CreateAnalysisDto) {
    return this.service.analyze(dto.query);
  }
}
