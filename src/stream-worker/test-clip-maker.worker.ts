import { BaseStreamWorker, WorkerConfig } from './base-stream.worker';
import { spawn } from 'child_process';
import * as path from 'path';

export class TestClipMakerWorker extends BaseStreamWorker {
  private frameCount = 0;
  private isRecording = false;
  private recorderProcess: any = null;
  private readonly triggerFrame: number;
  private readonly endFrame: number;

  constructor(jobId: string, m3u8Url: string, config: WorkerConfig) {
    super(jobId, m3u8Url, config);
    // Тригер на 5-й секунді, закінчення на 15-й (5 сек буфера + 10 сек запису)
    this.triggerFrame = config.fps * 5;
    this.endFrame = this.triggerFrame + config.fps * 10;
  }

  protected async onFrame(frame: Buffer): Promise<void> {
    this.frameCount++;

    // 1. Чекаємо моменту для старту запису
    if (this.frameCount === this.triggerFrame && !this.isRecording) {
      this.startRecording();
    }

    // 2. Якщо ми в режимі запису — "згодовуємо" кадр енкодеру
    if (this.isRecording && this.recorderProcess) {
      this.recorderProcess.stdin.write(frame);
    }

    // 3. Завершуємо запис
    if (this.frameCount >= this.endFrame) {
      this.stopRecording();
    }
  }

  private startRecording() {
    this.isRecording = true;
    this.logger.log(`🎬 Починаю запис кліпу для Job ${this.jobId}...`);

    const fileName = `clip-${this.jobId}-${Date.now()}.mp4`;
    const filePath = path.join(__dirname, '../../storage', fileName);

    // Запускаємо другий FFmpeg, який зшиває кадри в MP4
    this.recorderProcess = spawn('ffmpeg', [
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-r',
      `${this.actualFps}`,
      '-i',
      'pipe:0', // Читаємо з stdin
      '-vcodec',
      'libx264', // Кодек для MP4
      '-pix_fmt',
      'yuv420p', // Сумісність для більшості плеєрів
      '-crf',
      '23', // Якість (менше = краще)
      '-y', // Перезаписувати файл, якщо існує
      filePath,
    ]);

    // Важливо: спочатку вкидаємо в нього все, що вже є в кільцевому буфері (минуле)
    this.logger.debug(
      `Додаю ${this.frameBuffer.length} кадрів з буфера (минуле)`,
    );
    this.frameBuffer.forEach((f) => this.recorderProcess.stdin.write(f));

    this.recorderProcess.on('error', (err) =>
      this.logger.error(`Recorder Error: ${err.message}`),
    );
  }

  private stopRecording() {
    this.logger.log(`🏁 Завершую запис кліпу для Job ${this.jobId}`);
    if (this.recorderProcess) {
      this.recorderProcess.stdin.end(); // Закриваємо потік — FFmpeg фіналізує файл
      this.recorderProcess = null;
    }
    this.isRecording = false;
    this.stop('CLIP_CREATED');
  }
}
