// 不加速的冒烟测试：页面自己的动画循环，真实的触摸拖动，升级弹窗真的去点。打 40 秒左右，报升级次数和页面错误。
//
//   node tools/realtime.js docs/index.html <截图输出目录>
const path = require('path'); const { chromium } = require('playwright');
const [FILE, OUT] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-gpu'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'zh-CN' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });   // 标题字体取不到不算错
  await page.route(/fonts\.googleapis/, r => r.abort());
  await page.goto('file://' + path.resolve(FILE)); await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT, 'r1_title.png') });
  await page.tap('#start'); await page.waitForTimeout(400);
  // drag: hold and circle the thumb for a while, as a player would
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await touch('touchStart', 195, 650);
  let menus = 0, t0 = Date.now(), shots = 0;
  while (Date.now() - t0 < 38000) {
    const a = (Date.now() - t0) / 900; await touch('touchMove', 195 + Math.cos(a) * 50, 650 + Math.sin(a) * 50); await page.waitForTimeout(60);
    const titleHidden = await page.evaluate(() => document.getElementById('title').hidden);
    // a level-up menu is drawn on the canvas; detect it through the body class the loop sets
    const ov = await page.evaluate(() => document.body.classList.contains('ov'));
    if (ov) {
      await touch('touchEnd', 0, 0); await page.waitForTimeout(550);
      if (shots++ < 1) await page.screenshot({ path: path.join(OUT, 'r2_levelup_live.png') });
      await page.touchscreen.tap(195, 330); await page.waitForTimeout(250);   // first card
      if (await page.evaluate(() => document.body.classList.contains('ov'))) { await page.touchscreen.tap(195, 420); await page.waitForTimeout(250); }
      menus++; await touch('touchStart', 195, 650);
    }
  }
  await page.screenshot({ path: path.join(OUT, 'r3_play_live.png') });
  await touch('touchEnd', 0, 0);
  console.log('real-time run: level-up menus answered', menus, '| errors', errs.length ? errs : 'none');
  await browser.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
