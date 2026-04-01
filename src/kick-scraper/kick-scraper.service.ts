import { Injectable } from '@nestjs/common';
import { chromium } from 'playwright-extra';
import stealth from 'puppeteer-extra-plugin-stealth';
chromium.use(stealth());
const HEADLESS = true;
@Injectable()
export class KickScraperService {
  async getStreamsByCategory(category: string) {
    const browser = await chromium.launch({ headless: HEADLESS });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      await page.goto(`https://kick.com/category/${category}`, {
        waitUntil: 'domcontentloaded',
      });

      await page.waitForSelector('#main-container', { timeout: 10000 });

      const cardSelector = 'div[class*="group/card"]';
      await page.waitForSelector(cardSelector, { timeout: 15000 });

      const streams = await page.evaluate((selector) => {
        const cards = Array.from(document.querySelectorAll(selector));
        return cards.slice(0, 5).map(card => {
          const link = card.querySelector('a[href*="/"]');
          const name =
            card.querySelector('p[class*="font-bold"]') ||
            card.querySelector('.truncate');
          return {
            streamer: name?.textContent?.trim() || 'Unknown',
            url: link ? `https://kick.com${link.getAttribute('href')}` : null,
          };
        });
      }, cardSelector);

      return streams;
    } catch (error) {
      console.error('Помилка скрапінгу:', error.message);
      throw error;
    } finally {
      await browser.close();
    }
  }

  async getStreamM3u8(channelUrl: string): Promise<string> {
    const browser = await chromium.launch({ headless: HEADLESS });
    const page = await browser.newPage();
    let m3u8Url = '';

    page.on('request', (request) => {
      const url = request.url();
      if (url.includes('.m3u8')) {
        m3u8Url = url;
      }
    });

    await page.goto(`https://kick.com/${channelUrl}`, {
      waitUntil: 'domcontentloaded',
    });

    await page.waitForTimeout(5000);

    await browser.close();
    return m3u8Url;
  }
}
