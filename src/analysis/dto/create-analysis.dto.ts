import { IsString, IsNotEmpty, MinLength } from 'class-validator';
import { IsSelectQuery } from '../../shared/validators/select-query.validator';

export class CreateAnalysisDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @IsSelectQuery()
  query: string;
}
