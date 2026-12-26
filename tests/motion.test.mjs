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

async function open({ width = 1440, height = 900, reducedMotion = 'no-preference', noObserver = false, touch = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion, serviceWorkers: 'block', hasTouch: touch, isMobile: touch });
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

test('approach layer motion and hover translation coexist', async () => {
  const page = await open();
  try {
    const step = page.locator('.approach-step').first();
    const wrapper = step.locator('.approach-graphic-motion');
    const icon = step.locator('.approach-graphic');
    await step.hover();
    await page.waitForTimeout(300);
    assert.equal(await step.locator('.approach-crosshair').evaluate(el => getComputedStyle(el).animationName), 'crosshair-turn');
    assert.equal(await icon.evaluate(el => getComputedStyle(el).opacity), '1');
    const y = await wrapper.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42);
    assert.ok(y < -2, 'the wrapper translates independently of the SVG layers');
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

test('individual service and approach icons respond to hover', async () => {
  const page = await open();
  try {
    const cases = [
      ['.service-showcase-card:nth-child(1)', '.icon-window-panel', 'm42', -1],
      ['.service-showcase-card:nth-child(2)', '.icon-layer-top', 'm42', -1],
      ['.service-showcase-card:nth-child(3)', '.icon-mobile-home', 'm11', 1.2],
      ['.approach-step:nth-child(1)', '.icon-target-core', 'm11', 1.2],
      ['.approach-step:nth-child(2)', '.icon-layer-top', 'm42', -1],
      ['.approach-step:nth-child(3)', '.icon-code-slash', 'm41', 1]
    ];
    for (const [parent, icon, property, threshold] of cases) {
      await page.locator(parent).hover();
      const value = await page.locator(parent).locator(icon).evaluate(async (el, property) => {
        await new Promise(resolve => setTimeout(resolve, 300));
        const transform = getComputedStyle(el).transform;
        return new DOMMatrix(transform === 'none' ? undefined : transform)[property];
      }, property);
      assert.ok(threshold < 0 ? value < threshold : value > threshold, `${parent} ${icon}: ${value}`);
    }
  } finally { await page.close(); }
});

test('arrow focus, FAQ disclosure and mobile menu states', async () => {
  const page = await open();
  try {
    await page.keyboard.press('Tab');
    const link = page.locator('.hero .button').first();
    await link.focus();
    await page.waitForTimeout(300);
    const x = await link.locator('.icon-arrow').evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m41);
    assert.ok(x > 1);
    await link.click();
    assert.equal(new URL(page.url()).hash, '#services');
    const summary = page.locator('.faq-item summary').first();
    const closed = await summary.evaluate(el => getComputedStyle(el, '::after').transform);
    await summary.focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('.faq-item').first().getAttribute('open'), '');
    await page.waitForTimeout(300);
    assert.notEqual(await summary.evaluate(el => getComputedStyle(el, '::after').transform), closed);
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('.faq-item').first().getAttribute('open'), null);
  } finally { await page.close(); }

  const mobile = await open({ width: 390, height: 844, touch: true });
  try {
    const toggle = mobile.locator('.menu-toggle');
    await toggle.tap();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    await mobile.waitForTimeout(300);
    assert.notEqual(await toggle.locator('span').first().evaluate(el => getComputedStyle(el).transform), 'none');
    await mobile.locator('.nav-links').getByRole('link', { name: 'Contact' }).tap();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(new URL(mobile.url()).hash, '#contact');
  } finally { await mobile.close(); }
});

test('reduced motion keeps icon states without animated transitions', async () => {
  const page = await open({ reducedMotion: 'reduce' });
  try {
    const icon = page.locator('.icon-code-slash');
    assert.equal(await icon.evaluate(el => getComputedStyle(el).animationName), 'none');
    assert.equal(await icon.evaluate(el => getComputedStyle(el).transitionDuration), '0s');
    const summary = page.locator('.faq-item summary').first();
    await summary.click();
    assert.equal(await page.locator('.faq-item').first().getAttribute('open'), '');
    assert.equal(await summary.evaluate(el => getComputedStyle(el, '::after').transitionDuration), '0s');
  } finally { await page.close(); }
});


test('decorative layers have independent seamless cycles on desktop and mobile', async () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844, touch: true }]) {
    const page = await open(viewport);
    try {
      const layers = ['.hero-layer', '.hero-points', '.service-web-lines', '.service-web-panel',
        '.service-layer-upper', '.service-layer-middle', '.service-layer-bottom', '.service-mobile-content',
        '.approach-rings', '.approach-crosshair', '.approach-layer-upper', '.approach-layer-lower',
        '.approach-code-brackets', '.about-layer', '.about-rail', '.contact-trace', '.contact-node'];
      for (const selector of layers) {
        const result = await page.locator(selector).first().evaluate(el => {
          const animation = el.getAnimations()[0];
          if (!animation) return null;
          animation.pause();
          const { duration, delay } = animation.effect.getTiming();
          const sample = time => {
            animation.currentTime = delay + duration + time;
            const style = getComputedStyle(el);
            return [style.transform, style.opacity];
          };
          const start = sample(0), middle = sample(duration / 2), end = sample(duration);
          return { duration, start, middle, end, iterations: animation.effect.getTiming().iterations === Infinity };
        });
        assert.ok(result, selector + ' must animate');
        assert.ok(result.duration >= 4000 && result.duration <= 30000, selector);
        assert.ok(result.iterations, selector);
        assert.deepEqual(result.start, result.end, selector + ' loop boundary');
        assert.notDeepEqual(result.start, result.middle, selector + ' movement');
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      for (const selector of ['.anticipation-showcase', '.footer-bottom']) {
        assert.notEqual(await page.locator(selector).first().evaluate(el => getComputedStyle(el, '::before').animationName), 'none');
      }
    } finally { await page.close(); }
  }
});

test('decorative motion respects reduced motion and global pause', async () => {
  const reduced = await open({ reducedMotion: 'reduce' });
  try {
    assert.equal(await reduced.locator('.hero-layer').first().evaluate(el => getComputedStyle(el).animationName), 'none');
    assert.equal(await reduced.locator('.footer-bottom').evaluate(el => getComputedStyle(el, '::before').animationName), 'none');
    assert.equal(await reduced.locator('.anticipation-showcase').evaluate(el => getComputedStyle(el, '::before').animationName), 'none');
  } finally { await reduced.close(); }
  const page = await open({ noObserver: true });
  try {
    const layer = page.locator('.hero-layer').first();
    await page.waitForFunction(() => document.querySelector('.hero-art').hasAttribute('data-motion-visible'));
    await page.locator('[data-motion-toggle]').first().click();
    assert.equal(await layer.evaluate(el => getComputedStyle(el).animationPlayState), 'paused');
    await page.locator('[data-motion-toggle]').first().click();
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForFunction(() => document.querySelector('.hero-art').hasAttribute('data-motion-visible'));
    assert.equal(await layer.evaluate(el => getComputedStyle(el).animationPlayState), 'running');
  } finally { await page.close(); }
});

test('Daily gallery exposes every supplied view and supports keyboard disclosure', async () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844, touch: true }]) {
    const page = await open(viewport);
    try {
      await page.goto(base + '/daily/', { waitUntil: 'domcontentloaded' });
      const groups = page.locator('.gallery-group');
      assert.equal(await groups.count(), 7);
      assert.equal(await page.locator('.daily-gallery img').count(), 21);
      assert.equal(await page.locator('.anticipation-gallery img').count(), 3);
      const second = groups.nth(1);
      await second.locator('summary').focus();
      await page.keyboard.press('Enter');
      assert.equal(await second.getAttribute('open'), '');
      const images = await page.locator('.daily-gallery img, .anticipation-gallery img').evaluateAll(els =>
        els.map(el => ({ src: el.src, alt: el.alt })));
      assert.ok(images.every(image => image.alt.length > 0));
      const responses = await Promise.all(images.map(image => page.request.get(image.src)));
      assert.ok(responses.every(response => response.ok() && response.headers()['content-type']?.includes('image/')));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    } finally { await page.close(); }
  }
});

test('all 24 Daily views decode in their categories at every target size', async () => {
  for (const [width, height] of sizes) {
    const page = await open({ width, height, touch: width <= 390 });
    try {
      await page.goto(base + '/daily/', { waitUntil: 'domcontentloaded' });
      const result = await page.evaluate(async () => {
        const groups = [...document.querySelectorAll('.gallery-group')];
        groups.forEach(group => { group.open = true; });
        const images = [...document.querySelectorAll('.daily-gallery img, .anticipation-gallery img')];
        images.forEach(image => { image.loading = 'eager'; });
        await Promise.all(images.map(image => image.decode()));
        return {
          dimensions: images.map(image => [image.naturalWidth, image.naturalHeight]),
          groups: groups.map(group => group.querySelectorAll('img').length),
          overflow: document.documentElement.scrollWidth > innerWidth
        };
      });
      assert.equal(result.dimensions.length, 24);
      assert.ok(result.dimensions.every(([w, h]) => w === 780 && h === 1688));
      assert.deepEqual(result.groups, Array(7).fill(3));
      assert.equal(result.overflow, false, width + ' gallery overflow');
    } finally { await page.close(); }
  }
});

test('project choices validate and preserve submitted fields without a real send', async () => {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const page = await open({ width, height, touch: width === 390 });
    try {
      await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm', route => route.fulfill({
        contentType: 'application/javascript',
        headers: { 'access-control-allow-origin': '*' },
        body: 'export function createClient(){ return { from(){ return { insert(rows){ window.__testRows = rows; return Promise.resolve({error:null}); } }; } }; }'
      }));
      await page.locator('#projectForm button[type=submit]').click();
      assert.equal(await page.locator('#nom').getAttribute('aria-invalid'), 'true');
      await page.locator('#nom').fill('Camille Test');
      await page.locator('#email').fill('camille@example.com');
      await page.locator('#projectForm button[type=submit]').click();
      assert.equal(await page.locator('#type_projet').getAttribute('aria-invalid'), 'true');
      await page.locator('[name=type_projet][value=application-web]').check();
      await page.locator('#description').fill('Une application pour organiser les demandes de mon entreprise.');
      await page.locator('#projectForm button[type=submit]').click();
      await page.waitForFunction(() => Array.isArray(window.__testRows));
      const row = await page.evaluate(() => window.__testRows[0]);
      assert.equal(row.type_projet, 'application-web');
      assert.equal(row.nom, 'Camille Test');
      assert.equal(row.email, 'camille@example.com');
      assert.match(await page.locator('#formSuccess').innerText(), /bien été envoyée/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    } finally { await page.close(); }
  }
});

test('illustration motion has visible amplitude and seamless endpoints', async () => {
  const page = await open();
  try {
    const delta = await page.locator('.hero-layer').first().evaluate(el => {
      const animation = el.getAnimations()[0];
      animation.pause();
      const { duration, delay } = animation.effect.getTiming();
      const sample = t => {
        animation.currentTime = delay + duration + t;
        return new DOMMatrix(getComputedStyle(el).transform).m42;
      };
      return [sample(0), sample(duration / 2), sample(duration)];
    });
    assert.equal(delta[0], delta[2]);
    assert.ok(Math.abs(delta[1] - delta[0]) >= 14);
  } finally { await page.close(); }
});

test('key text remains readable on the updated surfaces', async () => {
  const page = await open({ reducedMotion: 'reduce' });
  try {
    for (const [path, selectors] of [
      ['/', ['.services-surface .section-heading > p:not(.eyebrow)', '.about-content > p',
        '.contact-lead', '.project-heading > p:last-child']],
      ['/daily/', ['.gallery-intro', '.gallery-group summary']],
      ['/privacy/', ['.privacy-lead']]
    ]) {
      await page.goto(base + path, { waitUntil: 'domcontentloaded' });
      for (const selector of selectors) {
        const ratio = await page.locator(selector).first().evaluate(el => {
          const rgb = value => (value.match(/[\d.]+/g) || []).map(Number);
          const luminance = color => {
            const [r,g,b] = color.slice(0,3).map(n => {
              const v = n / 255;
              return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
            });
            return .2126*r + .7152*g + .0722*b;
          };
          let parent = el, background = [255,255,255];
          while (parent) {
            const color = rgb(getComputedStyle(parent).backgroundColor);
            if (color.length === 3 || color[3] === 1) { background = color; break; }
            parent = parent.parentElement;
          }
          const a = luminance(rgb(getComputedStyle(el).color)), b = luminance(background);
          return (Math.max(a,b) + .05) / (Math.min(a,b) + .05);
        });
        assert.ok(ratio >= 4.5, path + ' ' + selector + ': ' + ratio.toFixed(2));
      }
    }
  } finally { await page.close(); }
});

test('advanced choreography combines orbital, depth and trace motion', async () => {
  const page = await open();
  try {
    const hero = await page.locator('.hero-layer').first().evaluate(el => {
      const orbit = el.getAnimations()[0], plane = el.querySelector('.hero-plane'), depth = plane.getAnimations()[0];
      orbit.pause(); depth.pause();
      const sample = phase => {
        for (const animation of [orbit, depth]) {
          const { duration, delay } = animation.effect.getTiming();
          animation.currentTime = delay + duration * (1 + phase);
        }
        const matrix = new DOMMatrix(getComputedStyle(el).transform);
        return [matrix.m41, matrix.m42, new DOMMatrix(getComputedStyle(plane).transform).m11];
      };
      return [0, .25, .5, .75, 1].map(sample);
    });
    assert.ok(hero[1][0] > 5 && hero[3][0] < -5);
    assert.ok(hero[2][1] < -14 && hero[2][2] > 1.02);
    assert.deepEqual(hero[0], hero[4]);
    const traces = await page.locator('.trace-glint, .approach-line-glint').evaluateAll(els =>
      els.map(el => getComputedStyle(el).animationName));
    assert.ok(traces.length >= 4 && traces.every(name => name === 'trace-sweep'));
    assert.equal(await page.locator('.anticipation-showcase .anticipation-frame').first()
      .evaluate(el => getComputedStyle(el).transform), 'none');
  } finally { await page.close(); }
});

test('decorative animation frame timing on desktop and mobile emulation', async () => {
  for (const [width, height] of [[1440, 900], [390, 844], [360, 800]]) {
    const page = await open({ width, height, touch: width < 500 });
    try {
      const timing = await page.evaluate(() => new Promise(resolve => {
        const intervals = [];
        let previous;
        const tick = time => {
          if (previous !== undefined) intervals.push(time - previous);
          previous = time;
          if (intervals.length < 45) requestAnimationFrame(tick);
          else {
            intervals.sort((a,b) => a-b);
            resolve({ median: intervals[22], p95: intervals[42], max: intervals[44] });
          }
        };
        requestAnimationFrame(tick);
      }));
      console.log(width + 'px frame intervals (ms): ' + JSON.stringify(timing));
      assert.ok(timing.median > 0 && Number.isFinite(timing.p95));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    } finally { await page.close(); }
  }
});

test('decorative sweeps stay within the viewport at late phases', async () => {
  for (const [width, height] of [[1440, 900], [390, 844], [360, 800]]) {
    const page = await open({ width, height, touch: width < 500 });
    try {
      await page.locator('.footer-bottom').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
      await page.waitForFunction(() => document.querySelector('.footer-bottom').hasAttribute('data-motion-visible'));
      const result = await page.evaluate(() => {
        const sweep = document.getAnimations().find(animation => animation.animationName === 'footer-sweep');
        if (!sweep) return null;
        sweep.pause();
        const { duration, delay } = sweep.effect.getTiming();
        return [.1, .5, .9, .99].map(phase => {
          sweep.currentTime = delay + duration * (1 + phase);
          return document.documentElement.scrollWidth > innerWidth;
        });
      });
      assert.deepEqual(result, [false, false, false, false]);
    } finally { await page.close(); }
  }
});
