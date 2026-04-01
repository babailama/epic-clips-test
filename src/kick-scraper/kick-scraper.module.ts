import { Module } from '@nestjs/common';
import { KickScraperService } from './kick-scraper.service';
import { KickScraperController } from './kick-scraper.controller';

@Module({
  providers: [KickScraperService],
  controllers: [KickScraperController],
})
export class KickScraperModule {}
