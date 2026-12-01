import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const FIREFOX_CANDIDATES = [
  process.env.FIREFOX_PATH,
  '/Applications/Firefox.app/Contents/MacOS/firefox',
  '/usr/bin/firefox',
  '/usr/local/bin/firefox',
  '/snap/bin/firefox',
].filter(Boolean);
const FIREFOX = FIREFOX_CANDIDATES.find((p) => existsSync(p));
const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';

if (!FIREFOX) {
  console.error('Firefox not found. Set FIREFOX_PATH.');
  process.exit(1);
}

async function run(label, body) {
  const browser = await puppeteer.launch({
    browser: 'firefox',
    executablePath: FIREFOX,
    headless: true,
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000 });

  await page.evaluateOnNewDocument((payload) => {
    const real = window.fetch.bind(window);
    window.fetch = (url, opts) => {
      const u = String(url);
      if (u.includes('/api/nowplaying')) {
        if (payload === null) return Promise.reject(new Error('stubbed network failure'));
        return Promise.resolve(
          new Response(JSON.stringify(payload), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        );
      }
      if (u.includes('itunes') || u.includes('coverartarchive')) {
        return Promise.resolve(new Response('{}', { status: 404 }));
      }
      return real(url, opts);
    };
  }, body);

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise((r) => setTimeout(r, 2500));

  const info = await page.evaluate(() => {
    const section = document.querySelector('section[aria-label="Now playing"]');
    if (!section) return { exists: false };
    const text = section.textContent.replace(/\s+/g, ' ').trim();
    const r = section.getBoundingClientRect();
    return {
      exists: true,
      text: text.slice(0, 120),
      width: Math.round(r.width),
      height: Math.round(r.height),
      hasRecent: /Recently played/i.test(text),
      hasLastPlayed: /Last played/i.test(text),
      hasListeningNow: /Listening now/i.test(text),
    };
  });

  console.log(`${label.padEnd(22)} ${JSON.stringify(info)}`);
  await browser.close();
  return info;
}

const LIVE_BODY = {
  isLive: true,
  name: 'Blinding Lights',
  artist: 'The Weeknd',
  album: 'After Hours',
  art: '',
  url: 'https://music.youtube.com/search?q=Blinding+Lights+The+Weeknd',
  recentTracks: [
    { isLive: true, name: 'Blinding Lights', artist: 'The Weeknd', album: 'After Hours', art: '', playedAt: null },
    { isLive: false, name: 'Save Your Tears', artist: 'The Weeknd', album: 'After Hours', art: '', playedAt: Date.now() - 3600000 },
  ],
};

const RECENT_BODY = {
  isLive: false,
  name: 'Blinding Lights',
  artist: 'The Weeknd',
  album: 'After Hours',
  art: '',
  url: 'https://music.youtube.com/search?q=Blinding+Lights+The+Weeknd',
  recentTracks: [
    { isLive: false, name: 'Blinding Lights', artist: 'The Weeknd', album: 'After Hours', art: '', playedAt: Date.now() - 3600000 },
    { isLive: false, name: 'Save Your Tears', artist: 'The Weeknd', album: 'After Hours', art: '', playedAt: Date.now() - 7200000 },
  ],
};

const EMPTY_BODY = {
  isLive: false,
  name: '',
  artist: '',
  album: '',
  art: '',
  recentTracks: [],
};

const results = {};
results.live = await run('live track', LIVE_BODY);
results.recent = await run('recent track', RECENT_BODY);
results.empty = await run('no recent tracks', EMPTY_BODY);
results.failed = await run('request failed', null);

const bad = [];
if (!results.live?.exists || !results.live?.hasListeningNow || !results.live?.hasRecent) bad.push('live');
if (!results.recent?.exists || !results.recent?.hasLastPlayed || !results.recent?.hasRecent) bad.push('recent');
if (!results.empty?.exists) bad.push('empty');
if (!results.failed?.exists) bad.push('failed');

console.log(bad.length ? `\nFAIL: ${bad.join(', ')}` : '\nPASS: now playing states render expected content');
process.exit(bad.length ? 1 : 0);
