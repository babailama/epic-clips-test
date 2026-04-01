import { BaseStreamWorker, WorkerConfig } from './base-stream.worker';
import * as fs from 'fs';
import sharp from 'sharp';
import { VisionService } from './vision/vision.service';

export class TestPlayerCameraWorker extends BaseStreamWorker {
  private visionService: VisionService;
  constructor(
    jobId: string,
    m3u8Url: string,
    config: WorkerConfig,
    visionService: VisionService,
  ) {
    super(jobId, m3u8Url, config);
    this.visionService = visionService;
  }

  protected async onFrame(frame: Buffer): Promise<void> {
    const results = await this.visionService.detectAllFaces(frame);
    const metadata = await sharp(frame).metadata();
    const frameWidth = metadata.width || 1920;
    const frameHeight = metadata.height || 1080;
    const detection = results.find((det) => {
      const isTooLow = det.box.y > frameHeight * 0.8;
      return !isTooLow && det.score > 0.2; // також перевіряємо впевненість AI
    });
    if (detection) {
      const { x, y, width, height } = detection.box;
      this.logger.log(`Face found: ${Math.round(x)}:${Math.round(y)}`);

      this.logger.log(`Saving a screenshot for the Job ${this.jobId}`);
      const svgRect = `
      <svg width="${frameWidth}" height="${frameHeight}">
        <rect 
          x="${x}" y="${y}" 
          width="${width}" height="${height}" 
          style="fill:none;stroke:#00ff00;stroke-width:4" 
        />
      </svg>`;

      const processedBuffer = await sharp(frame)
        .composite([
          {
            input: Buffer.from(svgRect),
            top: 0,
            left: 0,
          },
        ])
        .jpeg()
        .toBuffer();
      const filePath = `./storage/face-${this.jobId}-${Date.now()}.jpg`;
      try {
        fs.writeFileSync(filePath, processedBuffer);
        this.logger.log(`File saved: ${filePath}`);
        this.stop('SCREENSHOT_TAKEN');
      } catch (err) {
        this.logger.error(`Error: ${err.message}`);
        this.stop('SAVE_ERROR');
      }
    }
  }
}
