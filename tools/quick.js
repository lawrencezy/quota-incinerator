// 四项小检查：战绩图上的二维码、窄屏上两行的提示条、「再烧一局」的防误触、每局第一次升级有没有开局武器。
//
//   node tools/quick.js docs/index.html <截图输出目录>
const fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const [FILE, OUT] = process.argv.slice(2);
const src = fs.readFileSync(FILE, 'utf8'), at = src.lastIndexOf('}\n</script>');
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'qi-')), 'index.html');
fs.writeFileSync(tmp, src.slice(0, at) + 'window.__ev = s => eval(s);\n' + src.slice(at));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-gpu'] });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'zh-CN' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await page.route(/fonts\.googleapis/, r => r.abort());
  await page.goto('file://' + tmp); await page.waitForTimeout(800);
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const EV = (c) => page.evaluate((c) => window.__ev(c), c);
  // first level-up always offers the starting weapon
  const offers = await EV(`(() => { const res = []; BENCH = true; for (let i = 0; i < 12; i++) { newGame(false); let g = 0; while (state === 'play' && g++ < 4000) { botMove('dodge'); update(1 / 60); } res.push(state === 'lvup' ? choices.map(c => c.k + ':' + (c.id || '')).join(',') : state); } BENCH = false; return res; })()`);
  console.log('first level-up offers (12 runs), starting weapon present in', offers.filter(o => /w:fireball/.test(o)).length, 'of', offers.length, '| sample:', offers.slice(0, 3).join(' | '));
  // two-line message at 360 wide
  await EV(`newGame(false); for (let i = 0; i < 600; i++) { botMove('dodge'); if (state === 'play') update(1 / 60); else if (state === 'lvup') { lockT = 0; pick(0); } } toastT = 0; toastQ.length = 0; toast(LG('击败 限流器！用时 12.3 秒，新纪录，速杀奖励', 'x'), 0); toastTick(.5); draw(performance.now() / 1000)`);
  await page.screenshot({ path: path.join(OUT, 'q1_twoline_360.png'), clip: { x: 0, y: 0, width: 360, height: 300 } });
  // play-again lock
  const lock = await EV(`(() => { P.hp = 0; G.revived = true; state = 'play'; die(); let g = 0; while (state === 'dying' && g++ < 400) { update(1 / 150); if ((G.deathT -= 1 / 60) <= 0) gameOver(); } const a = state; $('again').click(); const b = state; overLock = 0; $('again').click(); return [a, b, state]; })()`);
  console.log('play-again lock: state at result / after an instant tap / after the lock passes =', lock.join(' / '));
  // share picture
  await EV(`G.tokens = 123456789; G.time = 939; G.env = 1; G.bestCombo = 512`);
  const card = await EV('makeCard()'); fs.writeFileSync(path.join(OUT, 'q2_card.png'), Buffer.from(card.split(',')[1], 'base64'));
  console.log('link', await EV('shareLink()'), '| errors', errs.length ? errs : 'none');
  await browser.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
