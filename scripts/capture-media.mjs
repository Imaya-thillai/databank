import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const OUT_DIR = path.resolve('docs/media');
const FRAMES_DIR = path.join(OUT_DIR, '_frames');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(FRAMES_DIR, { recursive: true });

const PORT = 4173;
const URL = `http://127.0.0.1:${PORT}/`;

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Preview server did not start in time');
}

const server = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
  { stdio: 'pipe', shell: true },
);

let browser;
try {
  await waitForServer(URL);
  const existingChrome = 'C:\\Users\\imaya\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
  browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(existingChrome) ? existingChrome : undefined,
  });

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);

  // 1. Home page
  await page.screenshot({ path: path.join(OUT_DIR, 'home.png') });
  await page.screenshot({ path: path.join(FRAMES_DIR, '01-home.png') });

  // Home interactive SIM 2 (Unlimited ineligible)
  await page.getByRole('tab', { name: /SIM 2/i }).click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(FRAMES_DIR, '02-home-sim2.png') });

  // Home back to SIM 1 + Use 500 MB
  await page.getByRole('tab', { name: /SIM 1/i }).click();
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: /Use 500 MB/i }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(FRAMES_DIR, '03-home-used.png') });

  // 2. Demo page (Subscriber Wallet + Tank + Ledger)
  await page.getByRole('button', { name: /^Demo$/i }).first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, 'demo.png') });
  await page.screenshot({ path: path.join(FRAMES_DIR, '04-demo.png') });

  // Demo fault test (Fail -> retrying!)
  await page.getByRole('button', { name: /^Fail$/i }).click();
  await page.getByRole('button', { name: /Redeem 500 MB/i }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(FRAMES_DIR, '05-demo-fail.png') });

  // 3. Operator Console
  await page.getByRole('button', { name: /^Operator$/i }).first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, 'operator.png') });
  await page.screenshot({ path: path.join(FRAMES_DIR, '06-operator.png') });

  // 4. How it works
  await page.getByRole('button', { name: /^How it works$/i }).first().click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT_DIR, 'how-it-works.png') });
  await page.screenshot({ path: path.join(FRAMES_DIR, '07-how-it-works.png') });

  // 5. Security
  await page.getByRole('button', { name: /^Security$/i }).first().click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT_DIR, 'security.png') });

  // 6. Pilot
  await page.getByRole('button', { name: /^Pilot$/i }).first().click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT_DIR, 'pilot.png') });
  await page.screenshot({ path: path.join(FRAMES_DIR, '08-pilot.png') });

  // 7. Mobile 390px view
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mobilePage = await mobileCtx.newPage();
  await mobilePage.goto(URL, { waitUntil: 'networkidle' });
  await mobilePage.evaluate(() => document.fonts.ready);
  await mobilePage.waitForTimeout(300);
  await mobilePage.screenshot({ path: path.join(OUT_DIR, 'mobile-home.png') });

  console.log('CAPTURED_OK');
} finally {
  if (browser) await browser.close();
  server.kill();
}
