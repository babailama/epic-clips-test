import { Module } from '@nestjs/common';
import { KickScraperModule } from './kick-scraper/kick-scraper.module';
import { BullModule } from '@nestjs/bullmq';
import { QueueManagerModule } from './queue-manager/queue-manager.module';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: 'localhost',
        port: 6379,
      },
    }),
    KickScraperModule,
    QueueManagerModule,
  ],
})
export class AppModule {}
