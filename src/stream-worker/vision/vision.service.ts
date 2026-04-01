import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as faceapi from '@vladmandic/face-api';
import * as tf from '@tensorflow/tfjs-node';
import * as path from 'path';

@Injectable()
export class VisionService implements OnModuleInit {
  private readonly logger = new Logger(VisionService.name);

  async onModuleInit() {
    this.logger.log('Завантаження моделей TensorFlow...');
    const modelPath = path.join(process.cwd(), 'models');

    await faceapi.nets.tinyFaceDetector.loadFromDisk(modelPath);
    this.logger.log('AI models were loaded');
  }

  async detectAllFaces(frameBuffer: Buffer) {
    const tensor = tf.node.decodeImage(frameBuffer, 3);
    const options = new faceapi.TinyFaceDetectorOptions({
      inputSize: 608,
      scoreThreshold: 0.3,
    });
    const results = await faceapi.detectAllFaces(tensor as any, options);

    tf.dispose(tensor);
    if (results.length) {
      this.logger.debug(`Detected ${results.length} face(s)`);
    }
    return results;
  }

  async detectFace(frameBuffer: Buffer) {
    const tensor = tf.node.decodeImage(frameBuffer, 3);

    const options = new faceapi.TinyFaceDetectorOptions({
      inputSize: 320,
      scoreThreshold: 0.5,
    });

    const result = await faceapi.detectSingleFace(tensor as any, options);

    tf.dispose(tensor);

    return result;
  }
}
