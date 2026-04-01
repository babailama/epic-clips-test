import { BaseStreamWorker, WorkerConfig } from './base-stream.worker';
import * as fs from 'fs';
import * as path from 'path';

export class TestFrameWorker extends BaseStreamWorker {
  private frameCount = 0;
  private targetFrame: number;

  constructor(
    jobId: string,
    m3u8Url: string,
    config: WorkerConfig,
  ) {
    super(jobId, m3u8Url, config);
    this.targetFrame = config.fps * 2;
  }

  protected async onFrame(frame: Buffer): Promise<void> {
    this.frameCount++;
    this.logger.debug(`Job ${this.jobId}: Frame#${this.frameCount}`);

    if (this.frameCount === this.targetFrame) {
      this.logger.log(`Saving a screenshot for the Job ${this.jobId}`);

      const fileName = `screenshot-${this.jobId}-${Date.now()}.jpg`;
      const filePath = path.join(__dirname, '../../storage', fileName);

      if (!fs.existsSync(path.dirname(filePath))) {
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
      }

      try {
        fs.writeFileSync(filePath, frame);
        this.logger.log(`File saved: ${filePath}`);

        this.stop('SCREENSHOT_TAKEN');
      } catch (err) {
        this.logger.error(`Error: ${err.message}`);
        this.stop('SAVE_ERROR');
      }
    }
  }
}
