import { preview } from 'astro';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const output = process.argv[2] || 'docs/visuals/illustration-reconstruction';
await mkdir(output, { recursive: true });
const server = await preview({ base: '/', logLevel: 'silent', server: { host: '127.0.0.1', port: 4331 } });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
const targets = [
  ['hero', '.hero-art', 0, 14], ['services-web', '.service-visual', 0, 10],
  ['services-app-web', '.service-visual', 1, 13], ['services-mobile', '.service-visual', 2, 11],
  ['approche-comprendre', '.approach-graphic-motion', 0, 12],
  ['approche-concevoir', '.approach-graphic-motion', 1, 14],
  ['approche-developper', '.approach-graphic-motion', 2, 11],
  ['apropos', '.about-graphic', 0, 15], ['contact', '.contact-art', 0, 12],
  ['footer', '.footer-bottom', 0, 9], ['daily-decoration', '.anticipation-showcase', 0, 13]
];

// Extract a full-frame GIF image and its palette from a single-frame encoder result.
function gifFrame(buffer) {
  const globalSize = buffer[10] & 128 ? 3 * (1 << ((buffer[10] & 7) + 1)) : 0;
  const global = buffer.subarray(13, 13 + globalSize);
  let p = 13 + globalSize;
  while (buffer[p] === 0x21) {
    p += 2;
    while (buffer[p]) p += 1 + buffer[p];
    p++;
  }
  if (buffer[p] !== 0x2c) throw new Error('Invalid GIF image descriptor');
  const descriptor = Buffer.from(buffer.subarray(p, p + 10));
  p += 10;
  const localSize = descriptor[9] & 128 ? 3 * (1 << ((descriptor[9] & 7) + 1)) : 0;
  const palette = localSize ? buffer.subarray(p, p + localSize) : global;
  p += localSize;
  const start = p++;
  while (buffer[p]) p += 1 + buffer[p];
  p++;
  if (!palette.length) throw new Error('Missing GIF palette');
  descriptor[9] = (descriptor[9] & 0x40) | 0x80 | (Math.log2(palette.length / 3) - 1);
  return { descriptor, palette, data: buffer.subarray(start, p) };
}

async function makeGif(frames, seconds) {
  const encoded = [];
  for (const frame of frames) encoded.push(await sharp(frame).gif({ colours: 128, dither: 0 }).toBuffer());
  const first = encoded[0];
  const globalSize = first[10] & 128 ? 3 * (1 << ((first[10] & 7) + 1)) : 0;
  const header = Buffer.from(first.subarray(0, 13 + globalSize));
  header.write('GIF89a', 0);
  const loop = Buffer.concat([Buffer.from([0x21, 0xff, 0x0b]), Buffer.from('NETSCAPE2.0'), Buffer.from([3, 1, 0, 0, 0])]);
  const delay = Math.round(seconds * 100 / frames.length);
  const parts = [header, loop];
  for (const frame of encoded) {
    const { descriptor, palette, data } = gifFrame(frame);
    parts.push(Buffer.from([0x21, 0xf9, 4, 4, delay & 255, delay >> 8, 0, 0]), descriptor, palette, data);
  }
  return Buffer.concat([...parts, Buffer.from([0x3b])]);
}

async function sheet(frames) {
  const tiles = await Promise.all(frames.map(frame => sharp(frame).resize(360, 420, { fit: 'contain', background: '#e5e7eb' }).png().toBuffer()));
  return sharp({ create: { width: 1440, height: 420, channels: 3, background: '#e5e7eb' } })
    .composite(tiles.map((input, i) => ({ input, left: i * 360, top: 0 }))).png().toBuffer();
}

try {
  const origin = 'http://127.0.0.1:' + server.port;
  for (const [width, height] of [[1440, 900], [390, 844], [360, 800]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.classList.contains('motion-ready'));
    // Capture the art at deterministic phases without unrelated entrance transitions.
    await page.addStyleTag({ content: '.site-header{visibility:hidden!important} .hero-art svg,.contact-art svg,.service-showcase-card,.approach-step,.about-heading,.about-content,.contact-intro{animation:none!important;opacity:1!important;translate:none!important}' });
    for (const [name, selector, index, seconds] of targets) {
      const target = page.locator(selector).nth(index);
      await target.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await page.waitForTimeout(120);
      const sample = async phase => {
        await page.evaluate(({ phase, seconds }) => {
          for (const animation of document.getAnimations()) {
            if (!animation.animationName?.startsWith('rebuild-')) continue;
            const timing = animation.effect.getTiming();
            if (typeof timing.duration !== 'number') continue;
            animation.pause();
            // Preserve each element's stagger and its own cycle length.
            animation.currentTime = timing.duration * (1 + phase);
          }
        }, { phase, seconds });
        return target.screenshot({ animations: 'allow' });
      };
      const phases = [0, .25, .55, .85];
      const stills = [];
      for (const phase of phases) stills.push(await sample(phase));
      await writeFile(join(output, name + '-' + width + '-phases.png'), await sheet(stills));
      if (width === 1440) {
        const frames = [];
        for (let i = 0; i < 40; i++) frames.push(await sample(i / 40));
        await writeFile(join(output, name + '-boucle.gif'), await makeGif(frames, seconds));
      }
      console.log(width, name);
    }
    await page.close();
  }
} finally {
  await browser.close();
  await server.stop();
}

