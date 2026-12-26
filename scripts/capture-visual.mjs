import { preview } from 'astro';
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [output, label] = process.argv.slice(2);
if (!output || !label) throw new Error('Usage: node scripts/capture-visual.mjs <directory> <label>');
await mkdir(output, { recursive: true });
const server = await preview({ base: '/', logLevel: 'silent', server: { host: '127.0.0.1', port: 4329 } });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
try {
  const origin = 'http://127.0.0.1:' + server.port;
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    for (const [name, path] of [['accueil', '/'], ['daily', '/daily/'], ['confidentialite', '/privacy/']]) {
      await page.goto(origin + path, { waitUntil: 'networkidle' });
      await page.evaluate(async () => {
        await document.fonts.ready;
        const images = [...document.images].filter(image => image.getClientRects().length);
        images.forEach(image => { image.loading = 'eager'; });
        await Promise.all(images.map(image => image.decode().catch(() => {})));
      });
      await page.screenshot({ path: join(output, label + '-' + name + '-' + width + '.png'), fullPage: true });
      if (name === 'accueil') {
        await page.locator('#contact').screenshot({
          path: join(output, label + '-contact-' + width + '.png'),
          style: '.site-header { visibility: hidden !important; }'
        });
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
  await server.stop();
}
