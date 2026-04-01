import { ApiProperty } from '@nestjs/swagger';
import { JobNames } from '../../constants/common';
import { IsEnum, IsUrl } from 'class-validator';

export class JobCreateDto {
  @ApiProperty()
  @IsUrl()
  streamUrl: string;

  @ApiProperty()
  @IsEnum(JobNames)
  jobName: JobNames;
}
