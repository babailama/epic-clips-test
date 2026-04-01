import { spawn, ChildProcess, execSync } from 'child_process';
import { EventEmitter } from 'events';
import { Logger } from '@nestjs/common';

export interface WorkerConfig {
  fps: number;
  bufferSizeInSeconds: number;
  maxRuntimeMs: number; // Таймаут безпеки
}

export abstract class BaseStreamWorker extends EventEmitter {
  protected readonly logger = new Logger(BaseStreamWorker.name);
  private totalFrameCount = 0;
  protected actualFps: number = 30;
  protected ffmpegProcess: ChildProcess;
  protected frameBuffer: Buffer[] = [];
  protected timeoutHandle: NodeJS.Timeout;
  protected isStopping = false;

  constructor(
    protected readonly jobId: string,
    protected readonly m3u8Url: string,
    protected readonly config: WorkerConfig,
  ) {
    super();
  }

  start() {
    this.logger.log(`Worker is starting for a Job: ${this.jobId}`);

    this.actualFps = this.detectStreamFps();
    this.logger.log(
      `Job ${this.jobId}: Визначено FPS потоку: ${this.actualFps}`,
    );

    this.timeoutHandle = setTimeout(() => {
      this.logger.warn(`Job ${this.jobId} stopped by timeout.`);
      this.stop('TIMEOUT');
    }, this.config.maxRuntimeMs);

    this.ffmpegProcess = spawn('ffmpeg', [
      '-i',
      this.m3u8Url,
      // '-vf',
      // `fps=${this.config.fps}`,
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      'pipe:1',
    ]);

    let chunks: Buffer[] = [];

    this.ffmpegProcess.stdout!.on('data', (chunk: Buffer) => {
      chunks.push(chunk);

      if (
        chunk.length >= 2 &&
        chunk[chunk.length - 2] === 0xff &&
        chunk[chunk.length - 1] === 0xd9
      ) {
        const fullFrame = Buffer.concat(chunks);
        chunks = [];
        this.handleIncomingFrame(fullFrame);
      }
    });

    this.ffmpegProcess.on('error', (err) =>
      this.logger.error(`FFmpeg Error: ${err.message}`),
    );
  }

  private async handleIncomingFrame(frame: Buffer) {
    this.totalFrameCount++;

    this.frameBuffer.push(frame);

    const streamFps = 30;
    const maxFrames = streamFps * this.config.bufferSizeInSeconds;

    if (this.frameBuffer.length > maxFrames) {
      this.frameBuffer.shift();
    }

    if (this.totalFrameCount % streamFps === 0) {
      await this.onFrame(frame);
    }
  }

  protected abstract onFrame(frame: Buffer): Promise<void>;

  public stop(reason: string = 'MANUAL') {
    if (this.isStopping) return;
    this.isStopping = true;

    clearTimeout(this.timeoutHandle);

    if (this.ffmpegProcess) {
      this.ffmpegProcess.kill('SIGKILL');
    }

    this.emit('finished', { jobId: this.jobId, reason });
    this.logger.log(
      `The worker for the Job ${this.jobId} has been stopped : ${reason}`,
    );
  }

  private detectStreamFps(): number {
    try {
      const stdout = execSync(
        `ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of default=noprint_wrappers=1:nokey=1 "${this.m3u8Url}"`,
      ).toString();
      const parts = stdout.trim().split('/');
      if (parts.length === 2) {
        const num = Number(parts[0]);
        const den = Number(parts[1]);
        const exactFps = num / den;
        this.logger.log(
          `Job ${this.jobId}: Точний FPS: ${exactFps.toFixed(3)}`,
        );
        return Math.round(exactFps);
      }

      return Number(stdout.trim()) || 30;
    } catch (e) {
      this.logger.error(e);
      this.logger.warn(
        `Не вдалося визначити FPS для ${this.jobId}, використовуємо 30 за замовчуванням`,
      );
      return 30;
    }
  }
}
