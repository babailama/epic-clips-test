import { Processor, WorkerHost } from '@nestjs/bullmq';
import { QueueManagerService } from '../queue-manager.service';
import { Job } from 'bullmq';
import { JobNames, maxRuntimeMs, QueueNames } from '../../constants/common';
import { Logger } from '@nestjs/common';
import { TestFrameWorker } from '../../stream-worker/test-frame.worker';
import { TestClipMakerWorker } from '../../stream-worker/test-clip-maker.worker';
import { VisionService } from '../../stream-worker/vision/vision.service';
import { TestPlayerCameraWorker } from '../../stream-worker/test-player-camera.worker';

@Processor(QueueNames.ffmpegQueue, { concurrency: 10 })
export class FfmpegProcessor extends WorkerHost {
  private readonly logger = new Logger(FfmpegProcessor.name);
  constructor(
    private queueManager: QueueManagerService,
    private visionService: VisionService,
  ) {
    super();
  }

  async process(job: Job) {
    switch (job.name as JobNames) {
      case JobNames.testScreenshot: {
        try {
          const worker = new TestFrameWorker(job.id!, job.data.streamUrl, {
            fps: 1,
            bufferSizeInSeconds: 15,
            maxRuntimeMs,
          });

          this.queueManager.registerWorker(job.id!.toString(), worker);

          return new Promise((resolve) => {
            worker.on('finished', (result) => resolve(result));
            worker.start();
          });
        } catch (e) {
          this.logger.error(e);
        }
        break;
      }
      case JobNames.testClip: {
        try {
          const worker = new TestClipMakerWorker(job.id!, job.data.streamUrl, {
            fps: 1,
            bufferSizeInSeconds: 15,
            maxRuntimeMs,
          });

          this.queueManager.registerWorker(job.id!.toString(), worker);

          return new Promise((resolve) => {
            worker.on('finished', (result) => resolve(result));
            worker.start();
          });
        } catch (e) {
          this.logger.error(e);
        }
        break;
      }
      case JobNames.testPlayerCamera: {
        try {
          const worker = new TestPlayerCameraWorker(
            job.id!,
            job.data.streamUrl,
            {
              fps: 1,
              bufferSizeInSeconds: 15,
              maxRuntimeMs,
            },
            this.visionService,
          );

          this.queueManager.registerWorker(job.id!.toString(), worker);

          return new Promise((resolve) => {
            worker.on('finished', (result) => resolve(result));
            worker.start();
          });
        } catch (e) {
          this.logger.error(e);
        }
        break;
      }
      default: {
        this.logger.warn(`Wrong job name: ${job.name}`);
      }
    }
  }
}
