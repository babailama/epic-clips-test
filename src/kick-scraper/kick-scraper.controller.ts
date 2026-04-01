import { Controller, Get, Param } from '@nestjs/common';
import { KickScraperService } from './kick-scraper.service';

@Controller('scraper')
export class KickScraperController {
  constructor(private scraper: KickScraperService) {
  }

  @Get('category/:category')
  async categories(@Param('category') category: string) {
    return this.scraper.getStreamsByCategory(category);
  }

  @Get('channel/:channelUrl')
  async stream(@Param('channelUrl') channelUrl: string) {
    return this.scraper.getStreamM3u8(channelUrl);
  }
}
