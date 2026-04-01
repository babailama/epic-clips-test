import { Module } from '@nestjs/common';
import { QueueManagerService } from './queue-manager.service';
import { QueueManagerController } from './queue-manager.controller';
import { BullModule } from '@nestjs/bullmq';
import { QueueNames } from '../constants/common';
import { FfmpegProcessor } from './processor/ffmpeg-processor';
import { VisionService } from '../stream-worker/vision/vision.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QueueNames.ffmpegQueue,
    }),
  ],
  providers: [QueueManagerService, FfmpegProcessor, VisionService],
  controllers: [QueueManagerController],
  exports: [QueueManagerService],
})
export class QueueManagerModule {}
