import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BaseStreamWorker } from '../stream-worker/base-stream.worker';
import { JobNames, QueueNames } from '../constants/common';
import { JobCreateDto } from './dto/job-create.dto';

@Injectable()
export class QueueManagerService {
  private activeWorkers = new Map<string, BaseStreamWorker>();

  constructor(
    @InjectQueue(QueueNames.ffmpegQueue) private ffmpegQueue: Queue,
  ) {}

  async addJob(body: JobCreateDto) {
    const job = await this.ffmpegQueue.add(body.jobName, {
      streamUrl: body.streamUrl,
    });
    return { jobId: job.id };
  }

  registerWorker(jobId: string, worker: BaseStreamWorker) {
    this.activeWorkers.set(jobId, worker);

    worker.on('finished', () => {
      this.activeWorkers.delete(jobId);
    });
  }

  async stopJob(jobId: string) {
    const worker = this.activeWorkers.get(jobId);
    if (worker) {
      worker.stop('USER_REQUEST');
      return { success: true, message: 'Worker stopped' };
    }

    const job = await this.ffmpegQueue.getJob(jobId);
    if (job) {
      await job.remove();
      return { success: true, message: 'Job removed from queue' };
    }

    return { success: false, message: 'Job not found' };
  }
}
