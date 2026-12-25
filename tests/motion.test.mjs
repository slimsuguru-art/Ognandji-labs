import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { preview } from 'astro';
import { chromium } from 'playwright-core';

const sizes = [[360, 800], [390, 844], [768, 1024], [1024, 768], [1440, 900]];
let server, browser, base;

async function availablePort() {
  const socket = createServer();
  await new Promise((resolve, reject) => socket.once('error', reject).listen(0, '127.0.0.1', resolve));
  const { port } = socket.address();
  await new Promise(resolve => socket.close(resolve));
  return port;
}

before(async () => {
  const port = await availablePort();
  server = await preview({
    base: '/',
    logLevel: 'silent',
    server: { host: '127.0.0.1', port }
  });
  base = `http://127.0.0.1:${server.port}`;
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  browser = await chromium.launch(executablePath ? { executablePath } : {});
});

after(async () => {
  await browser?.close();
  await server?.stop();
});

async function open({ width = 1440, height = 900, reducedMotion = 'no-preference', noObserver = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion, serviceWorkers: 'block' });
  // These tests need only local assets. No external form submission is performed.
  await page.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  if (noObserver) await page.addInitScript(() => {
    Object.defineProperty(window, 'IntersectionObserver', { value: undefined, configurable: true });
  });
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.classList.contains('motion-ready'));
  return page;
}

async function showStage(page) {
  await page.locator('.anticipation-showcase .anticipation-stage').evaluate(el =>
    el.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.waitForFunction(() => document.querySelector('.anticipation-showcase .anticipation-stage').hasAttribute('data-motion-visible'));
}

for (const noObserver of [false, true]) {
  test(`pause and resume preserve Daily position (fallback: ${noObserver})`, async () => {
    const page = await open({ noObserver });
    try {
      await showStage(page);
      const toggle = page.locator('.anticipation-controls [data-motion-toggle]');
      const frame = page.locator('.anticipation-showcase .anticipation-frame').first();
      await toggle.click();
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
      assert.equal(await frame.evaluate(el => getComputedStyle(el).animationPlayState), 'paused');
      const time = await frame.evaluate(el => el.getAnimations()[0].currentTime);
      await page.waitForTimeout(250);
      assert.equal(await frame.evaluate(el => el.getAnimations()[0].currentTime), time);
      await toggle.click();
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
      await page.waitForTimeout(200);
      const resumed = await frame.evaluate(el => el.getAnimations()[0].currentTime);
      assert.ok(resumed > time && resumed - time < 1000, 'resume continues from the paused time');
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForFunction(() => !document.querySelector('.anticipation-showcase .anticipation-stage').hasAttribute('data-motion-visible'));
      assert.equal(await frame.evaluate(el => getComputedStyle(el).animationPlayState), 'paused');
      await showStage(page);
      assert.equal(await frame.evaluate(el => getComputedStyle(el).animationPlayState), 'running');
    } finally { await page.close(); }
  });
}

test('Daily cycles through the three supplied frames with a crossfade', async () => {
  const page = await open();
  try {
    await showStage(page);
    const values = await page.locator('.anticipation-showcase .anticipation-frame').evaluateAll(els => {
      const animations = els.map(el => el.getAnimations()[0]);
      animations.forEach(animation => animation.pause());
      return [0, 4600, 5000, 10000].map(time => {
        animations.forEach(animation => { animation.currentTime = time; });
        return els.map(el => Number(getComputedStyle(el).opacity));
      });
    });
    assert.deepEqual(values[0], [1, 0, 0]);
    assert.ok(values[1][0] > 0 && values[1][0] < 1 && values[1][1] > 0 && values[1][1] < 1);
    assert.deepEqual(values[2], [0, 1, 0]);
    assert.deepEqual(values[3], [0, 0, 1]);
    assert.equal(await page.locator('.anticipation-showcase img').count(), 3);
  } finally { await page.close(); }
});

test('approach rotation and hover translation coexist', async () => {
  const page = await open();
  try {
    const step = page.locator('.approach-step').first();
    const wrapper = step.locator('.approach-graphic-motion');
    const icon = step.locator('.approach-graphic');
    await step.hover();
    await page.waitForTimeout(300);
    assert.equal(await icon.evaluate(el => getComputedStyle(el).animationName), 'graphic-turn');
    assert.equal(await icon.evaluate(el => getComputedStyle(el).opacity), '1');
    const y = await wrapper.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42);
    assert.ok(y < -2, 'the wrapper translates while the SVG rotates');
  } finally { await page.close(); }
});

test('reduced motion shows all Daily frames without continuous animation', async () => {
  const page = await open({ reducedMotion: 'reduce' });
  try {
    const frames = page.locator('.anticipation-showcase .anticipation-frame');
    assert.deepEqual(await frames.evaluateAll(els => els.map(el => getComputedStyle(el).animationName)), ['none', 'none', 'none']);
    assert.ok(await page.locator('[data-motion-toggle]').first().isHidden());
    assert.equal(await page.locator('.approach-graphic').first().evaluate(el => getComputedStyle(el).animationName), 'none');
    const positions = await frames.evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
    assert.ok(positions[0] < positions[1] && positions[1] < positions[2]);
  } finally { await page.close(); }
});

test('home, Daily and privacy have no horizontal overflow at all target sizes', async () => {
  for (const [width, height] of sizes) {
    const page = await open({ width, height });
    try {
      for (const path of ['/', '/daily/', '/privacy/']) {
        if (path !== '/') await page.goto(base + path, { waitUntil: 'domcontentloaded' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        assert.equal(overflow, false, `${width} × ${height} ${path}`);
      }
    } finally { await page.close(); }
  }
});
