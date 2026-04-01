import {
  Body,
  Controller, Delete,
  Logger, Param,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { QueueManagerService } from './queue-manager.service';
import { JobCreateDto } from './dto/job-create.dto';

@Controller('queue-manager')
export class QueueManagerController {
  private readonly logger = new Logger(QueueManagerController.name);
  constructor(private readonly manager: QueueManagerService) {}

  @Post()
  @UsePipes(new ValidationPipe({ transform: true }))
  async addJob(@Body() body: JobCreateDto) {
    return this.manager.addJob(body);
  }

  @Delete('/:jobId')
  async stopJob(@Param('jobId') jobId: string) {
    return this.manager.stopJob(jobId);
  }
}
