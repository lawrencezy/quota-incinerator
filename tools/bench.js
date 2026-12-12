// 体检运行器，多开几个浏览器并行跑：调用游戏自带的 window.__qiBench，一局一行，最后给中位数和通关数。
//
//   node tools/bench.js docs/index.html '{"runs":12,"bot":"clumsy","unl":0}' [并行数=2]
//
// 参数和目标值见 tools/README.md。用系统里的 Chrome 时前面加 CHROME=/usr/bin/google-chrome
const path = require('path');
const { chromium } = require('playwright');
const [FILE, OPTS = '{}', WORKERS = '2'] = process.argv.slice(2);
const opts = JSON.parse(OPTS), K = Math.max(1, Math.min(+WORKERS, opts.runs || 3));
const med = a => { const b = a.filter(v => v != null).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
(async () => {
  const total = opts.runs || 3, parts = Array.from({ length: K }, (_, i) => Math.floor(total / K) + (i < total % K ? 1 : 0));
  const res = await Promise.all(parts.map(async (n) => {
    const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-gpu'] });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    const page = await ctx.newPage(); page.setDefaultTimeout(0);
    const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 300)));
    await page.route(/fonts\.googleapis/, r => r.abort());
    await page.goto('file://' + path.resolve(FILE)); await page.waitForTimeout(900);
    const out = await page.evaluate((o) => window.__qiBench(o), Object.assign({}, opts, { runs: n }));
    const state = await page.evaluate(() => document.getElementById('title').hidden ? 'not-title' : 'title');
    await browser.close();
    return { out, errs, state };
  }));
  const runs = res.flatMap(r => r.out.runs), errs = res.flatMap(r => r.errs);
  const line = r => `${String(r.secs).padStart(4)}s ${r.cleared ? 'CLEAR' : '     '} lv${String(r.level).padStart(3)} menus ${String(r.menus).padStart(3)} (${r.menusPerMin}/min, first3min ${r.menusFirst3Min}) msgs ${r.msgsPerMin}/min firstHit ${r.firstHitSecs} rev ${r.revivedAt} boss ${JSON.stringify(r.bossSecs)} tok ${(r.tokens / 1e6).toFixed(2)}M chips ${r.chips} ${r.build}`;
  runs.forEach(r => console.log(line(r)));
  const m = { secs: med(runs.map(r => r.secs)), menusPerMin: med(runs.map(r => r.menusPerMin)), menusFirst3Min: med(runs.map(r => r.menusFirst3Min)), msgsPerMin: med(runs.map(r => r.msgsPerMin)), firstHitSecs: med(runs.map(r => r.firstHitSecs)), boss1Secs: med(runs.map(r => r.bossSecs[0])), level: med(runs.map(r => r.level)), tokensM: +(med(runs.map(r => r.tokens)) / 1e6).toFixed(2), chips: med(runs.map(r => r.chips)) };
  console.log('MEDIAN', JSON.stringify(m), 'clears', runs.filter(r => r.cleared).length + '/' + runs.length, 'opts', OPTS, 'after-state', res.map(r => r.state).join(','));
  if (errs.length) console.log('PAGE ERRORS', errs.slice(0, 5));
})().catch(e => { console.error('FAILED', e); process.exit(1); });
