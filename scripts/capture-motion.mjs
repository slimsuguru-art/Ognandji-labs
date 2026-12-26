import { preview } from 'astro';
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [output, label] = process.argv.slice(2);
if (!output || !label) throw new Error('Usage: node scripts/capture-motion.mjs <directory> <label>');
await mkdir(output, { recursive: true });
const server = await preview({ base: '/', logLevel: 'silent', server: { host: '127.0.0.1', port: 4331 } });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
const targets = [
  ['hero', '.hero-art'], ['services-web', '.service-visual'], ['services-app-web', '.service-visual'],
  ['services-mobile', '.service-visual'], ['approche-cible', '.approach-graphic-motion'],
  ['approche-couches', '.approach-graphic-motion'], ['approche-code', '.approach-graphic-motion'],
  ['apropos', '.about-graphic'], ['daily', '.anticipation-showcase'],
  ['contact', '.contact-art'], ['footer', '.footer-bottom']
];
try {
  const origin = 'http://127.0.0.1:' + server.port;
  for (const [width, height] of [[1440, 900], [390, 844], [360, 800]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.classList.contains('motion-ready'));
    let service = 0, approach = 0;
    for (const [name, selector] of targets) {
      const index = name.startsWith('services') ? service++ : name.startsWith('approche') ? approach++ : 0;
      const target = page.locator(selector).nth(index);
      await target.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await page.waitForTimeout(120);
      await page.evaluate(() => {
        for (const animation of document.getAnimations()) {
          const timing = animation.effect?.getTiming();
          if (!timing) continue;
          if (timing.iterations === Infinity && typeof timing.duration === 'number') {
            animation.pause();
            animation.currentTime = timing.delay + timing.duration * 1.25;
          } else if (typeof timing.duration === 'number' && timing.duration > 0) {
            try { animation.finish(); } catch {}
          }
        }
      });
      if (name === 'hero' && label === 'apres') {
        for (const seconds of [0, 4, 8, 12]) {
          await page.evaluate(time => {
            for (const animation of document.getAnimations()) {
              const timing = animation.effect?.getTiming();
              if (timing?.iterations === Infinity && typeof timing.duration === 'number') {
                animation.pause();
                animation.currentTime = time * 1000;
              }
            }
          }, seconds);
          await target.screenshot({
            path: join(output, label + '-hero-temps-' + seconds + 's-' + width + '.png'),
            style: '.site-header { visibility: hidden !important; }'
          });
        }
      }
      await target.screenshot({
        path: join(output, label + '-' + name + '-' + width + '.png'),
        style: '.site-header { visibility: hidden !important; } .anticipation-showcase .anticipation-frame { animation: none !important; opacity: 0 !important; transform: none !important; } .anticipation-showcase .anticipation-frame:first-child { opacity: 1 !important; }'
      });
    }
    await page.close();
  }
} finally {
  await browser.close();
  await server.stop();
}
