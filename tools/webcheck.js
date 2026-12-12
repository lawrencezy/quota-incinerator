// 发布前检查：把 docs/ 当成网站在本机起一个服务，用手机尺寸的无头浏览器打开，确认
//   1. 页面没有脚本错误，图标、manifest、sw.js 都取得到
//   2. 离线缓存注册成功，断网后刷新还能打开
//   3. 带战书的链接（#c=…）打开后，标题页出现战书横幅，点一下能开局
//
//   node tools/webcheck.js [截图输出目录]
//
// 需要 Playwright。用系统里的 Chrome 时：CHROME=/usr/bin/google-chrome node tools/webcheck.js
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', 'docs'), OUT = process.argv[2];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, path.normalize(p));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-gpu'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'zh-CN' });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());   // 标题字体取不到时游戏自己退回系统字体
  let fails = 0; const say = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
  const shot = async name => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, name + '.png') }); } };

  await page.goto(base); await page.waitForTimeout(1500);
  for (const f of ['manifest.webmanifest', 'sw.js', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'icons/favicon.svg']) { const r = await page.request.get(base + f); say(r.ok(), f + '  ' + r.status()); }
  say(await page.isVisible('#start'), '标题页有开始按钮');
  const sw = await page.evaluate(async () => { try { const r = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 8000))]); return !!(r && r.active); } catch (e) { return String(e); } });
  say(sw === true, '离线缓存已注册');
  await shot('web_title');

  // 开一局，真实时间跑 6 秒，确认循环在转、没有报错
  await page.tap('#start'); await page.waitForTimeout(6000);
  say(await page.evaluate(() => document.getElementById('title').hidden), '点开始后进入游戏');
  await shot('web_play');

  // 断网后刷新：应该从缓存打开
  await page.reload(); await page.waitForTimeout(1200);   // 再取一次，保证缓存里是当前版本
  await ctx.setOffline(true);
  let offline = false; try { await page.reload({ timeout: 15000 }); await page.waitForTimeout(1200); offline = await page.isVisible('#start'); } catch (e) {}
  say(offline, '断网后刷新还能打开');
  await ctx.setOffline(false);

  // 战书链接：250 万 Token、测试环境、5 分钟、小火苗
  const code = [1, (2500000).toString(36), 0, (300).toString(36), 0, ''].join('-');
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p2.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p2.goto(base + '#c=' + code); await p2.waitForTimeout(1500);
  const banner = await p2.evaluate(() => { const b = document.getElementById('dareB'); return b && !b.hidden ? b.innerText.replace(/\s+/g, ' ') : ''; });
  say(/战书/.test(banner), '战书横幅：' + (banner || '（没有出现）'));
  if (OUT) await p2.screenshot({ path: path.join(OUT, 'web_dare.png') });
  if (banner) { await p2.tap('#dareB'); await p2.waitForTimeout(1500); say(await p2.evaluate(() => document.getElementById('title').hidden), '点战书横幅后开局'); }

  say(!errs.length, errs.length ? '页面报错：' + errs.join(' | ') : '页面没有脚本错误');
  await browser.close(); server.close();
  console.log(fails ? fails + ' 项没过' : '全部通过');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('FAILED', e); process.exit(1); });
