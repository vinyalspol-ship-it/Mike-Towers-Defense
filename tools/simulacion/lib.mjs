import puppeteer from 'puppeteer-core';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
const dir = path.dirname(fileURLToPath(import.meta.url));
export const botSrc = readFileSync(path.join(dir, 'bot.js'), 'utf8');
export async function launch() {
  return puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, protocolTimeout: 6 * 3600 * 1000, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'], defaultViewport: { width: 1280, height: 720 } });
}
export async function newGamePage(browser, saveJson) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:5199/?dev', { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 800));
  // partida nueva: sin guardado
  await p.evaluate((s) => { localStorage.clear(); if (s) localStorage.setItem('zmcd_save_v4', s); }, saveJson || null);
  await p.reload({ waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 5000));
  await p.evaluate(botSrc);
  await p.evaluate(() => BOT.init());
  p.errors = errors;
  return p;
}
