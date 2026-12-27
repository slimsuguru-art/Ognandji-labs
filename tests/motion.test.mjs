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

async function showDailyDecoration(page) {
  await page.locator('.anticipation-showcase').evaluate(el =>
    el.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.waitForFunction(() => document.querySelector('.anticipation-showcase').hasAttribute('data-motion-visible'));
}

for (const noObserver of [false, true]) {
  test(`pause and resume preserve decorative phase (fallback: ${noObserver})`, async () => {
    const page = await open({ noObserver });
    try {
      await showDailyDecoration(page);
      const toggle = page.locator('.anticipation-controls [data-motion-toggle]');
      const phase = () => page.evaluate(() => document.getAnimations().find(a => a.animationName === 'rebuild-grid')?.currentTime);
      await toggle.click();
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.anticipation-showcase').evaluate(el => getComputedStyle(el, '::before').animationPlayState), 'paused');
      const time = await phase();
      await page.waitForTimeout(200);
      assert.equal(await phase(), time);
      await toggle.click();
      await page.waitForTimeout(200);
      assert.ok(await phase() > time);
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForFunction(() => !document.querySelector('.anticipation-showcase').hasAttribute('data-motion-visible'));
      assert.equal(await page.locator('.anticipation-showcase').evaluate(el => getComputedStyle(el, '::before').animationPlayState), 'paused');
    } finally { await page.close(); }
  });
}

test('Daily images stay static and can be selected without animation', async () => {
  const page = await open();
  try {
    const frames = page.locator('.anticipation-showcase .anticipation-frame');
    for (let i = 0; i < 3; i++) {
      await page.locator(`label[for="daily-view-${i}"]`).click();
      assert.ok(await page.locator(`#daily-view-${i}`).isChecked());
      assert.ok(await frames.nth(i).isVisible());
      assert.equal(await frames.evaluateAll(els => els.filter(el => getComputedStyle(el).display !== 'none').length), 1);
      assert.deepEqual(await frames.evaluateAll(els => els.map(el => {
        const style = getComputedStyle(el);
        return [style.animationName, style.transform];
      })), [['none','none'], ['none','none'], ['none','none']]);
    }
    assert.equal(await page.locator('.anticipation-showcase img').count(), 3);
  } finally { await page.close(); }
});

test('reduced motion displays complete static illustrations', async () => {
  const page = await open({ reducedMotion: 'reduce' });
  try {
    const result = await page.locator('.rebuild-piece, .rebuild-stroke').evaluateAll(els => els.map(el => {
      const style = getComputedStyle(el);
      return [style.animationName, style.opacity, style.strokeDasharray];
    }));
    assert.ok(result.length > 30);
    assert.ok(result.every(([name, , dash]) => name === 'none' && dash === 'none'));
    assert.ok(await page.locator('[data-motion-toggle]').first().isHidden());
    assert.equal(await page.locator('.anticipation-showcase').evaluate(el => getComputedStyle(el, '::before').animationName), 'none');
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


test('each illustration reconstructs and returns smoothly', async () => {
  const page = await open();
  try {
    for (const selector of ['.hero-layer', '[data-rebuild="web"] .rebuild-piece',
      '[data-rebuild="stack"] .rebuild-piece', '[data-rebuild="mobile"] .rebuild-piece',
      '.approach-graphic .rebuild-piece', '.about-layer', '.contact-trace']) {
      const result = await page.locator(selector).first().evaluate(el => {
        const animation = el.getAnimations()[0];
        if (!animation) return null;
        animation.pause();
        const { duration, delay, iterations } = animation.effect.getTiming();
        const sample = phase => {
          animation.currentTime = delay + duration * (1 + phase);
          const style = getComputedStyle(el);
          return [style.transform, Number(style.opacity)];
        };
        const phases = [0, .25, .55, .8, 1].map(sample);
        const boundary = [-.001, 0, .001].map(phase => {
          const [transform, opacity] = sample(1 + phase);
          return [...new DOMMatrix(transform).toFloat64Array(), opacity];
        });
        return { duration, iterations, phases, boundary };
      });
      assert.ok(result, selector);
      assert.ok(result.duration >= 8000 && result.duration <= 15000);
      assert.equal(result.iterations, Infinity);
      const [start, assembling, complete, separating, end] = result.phases;
      assert.deepEqual(start, end, selector + ' seamless boundary');
      assert.ok(assembling[1] > start[1] && complete[1] === 1 && separating[1] < 1, selector);
      for (const sample of result.boundary) {
        assert.ok(sample.every((value, i) => Math.abs(value - result.boundary[1][i]) < .1),
          selector + ' has no visible jump at the loop boundary');
      }
    }
    for (const selector of ['.hero-art .rebuild-stroke', '.service-visual .rebuild-stroke',
      '.approach-graphic .rebuild-stroke', '.about-graphic .rebuild-stroke', '.contact-art .rebuild-stroke']) {
      const phases = await page.locator(selector).first().evaluate(el => {
        const animation = el.getAnimations().find(a => a.animationName === 'rebuild-draw');
        if (!animation) return null;
        animation.pause();
        const { duration, delay } = animation.effect.getTiming();
        return [0, .25, .55, .8, 1].map(phase => {
          animation.currentTime = delay + duration * (1 + phase);
          return parseFloat(getComputedStyle(el).strokeDashoffset);
        });
      });
      assert.ok(phases, selector);
      assert.equal(phases[0], 1);
      assert.ok(phases[1] > 0 && phases[1] < 1);
      assert.equal(phases[2], 0);
      assert.equal(phases[4], 1);
    }
  } finally { await page.close(); }
});

test('reconstruction remains in bounds at all phases on target viewports', async () => {
  for (const [width, height] of [[1440, 900], [390, 844], [360, 800]]) {
    const page = await open({ width, height, touch: width < 500 });
    try {
      const overflow = await page.evaluate(() => {
        const animations = document.getAnimations().filter(a => a.animationName?.startsWith('rebuild-'));
        return [0, .25, .55, .8, .99].map(phase => {
          for (const animation of animations) {
            animation.pause();
            const { duration, delay } = animation.effect.getTiming();
            animation.currentTime = delay + duration * (1 + phase);
          }
          return document.documentElement.scrollWidth > innerWidth;
        });
      });
      assert.deepEqual(overflow, Array(5).fill(false), width + 'px');
    } finally { await page.close(); }
  }
});

test('frame timing in desktop and mobile emulation', async () => {
  for (const [width, height] of [[1440, 900], [390, 844], [360, 800]]) {
    const page = await open({ width, height, touch: width < 500 });
    try {
      const timing = await page.evaluate(() => new Promise(resolve => {
        const intervals = []; let previous;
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
    } finally { await page.close(); }
  }
});
