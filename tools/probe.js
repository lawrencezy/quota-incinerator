// 通用探针：在游戏自己的作用域里跑机器人，可以先执行一段设置代码（pre），结束时求一个表达式（post）。
//
//   node tools/probe.js docs/index.html '{"bot":"dodge","maxSecs":180,"post":"JSON.stringify({ t: G.time, lv: G.level })"}'
//
// 可用字段：pre、post、bot、maxSecs、blank（空存档）、god（无敌）、runs
const fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const [FILE, OPTS = '{}'] = process.argv.slice(2);
const O = JSON.parse(OPTS);
const src = fs.readFileSync(FILE, 'utf8'), at = src.lastIndexOf('}\n</script>');
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'qi-')), 'index.html');
fs.writeFileSync(tmp, src.slice(0, at) + 'window.__ev = s => eval(s);\n' + src.slice(at));
(async () => {
  const one = async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-gpu'] });
    const ctx = await browser.newContext({ viewport: { width: O.w || 390, height: O.h || 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: O.locale || 'zh-CN', timezoneId: 'Asia/Shanghai' });
    const page = await ctx.newPage(); page.setDefaultTimeout(0);
    const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 300)));
    await page.route(/fonts\.googleapis/, r => r.abort());
    await page.goto('file://' + tmp + (O.hash || '')); await page.waitForTimeout(800);
    await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
    const r = await page.evaluate((O) => window.__ev(`(() => {
      const O = ${JSON.stringify(O)};
      const g0 = store.get, s0 = store.set; let mem = {}; store.get = (k, d) => (k in mem ? mem[k] : d); store.set = (k, v) => { mem[k] = v; };
      BENCH = true; benchBlank(O.blank || {});
      if (O.pre) eval(O.pre);
      newGame(!!O.daily);
      if (O.start) eval(O.start);
      const DT = 1 / 60, mode = O.bot || 'dodge'; let guard = 0;
      while (state !== 'over' && guard++ < 3e6) {
        if (state === 'lvup') { lockT = 0; pick(botPick(mode)); continue; }
        if (state === 'chest') { lockT = 0; chestOk(); continue; }
        if (state === 'revive') { lockT = 0; if (O.noRevive) skipRevive(); else doRevive(); continue; }
        if (state === 'win') { hide('win'); gameOver(true); continue; }
        if (state === 'dying') { update(DT * .4); if ((G.deathT -= DT) <= 0) gameOver(); continue; }
        if (state !== 'play') break;
        if (O.maxSecs && G.time >= O.maxSecs) break;
        botMove(mode); if (O.god) P.hp = P.maxHp; update(DT); toastTick(DT);
        if (G.winT > 0 && (G.winT -= DT) <= 0) openWin();
      }
      const res = { end: Math.round(G.time), state, cleared: !!G.cleared, level: G.level, menus: G.lvN, post: O.post ? eval(O.post) : null };
      BENCH = false; store.get = g0; store.set = s0;
      return res;
    })()`), O);
    await browser.close(); r.errs = errs; return r;
  };
  const n = O.runs || 1, all = [];
  for (let i = 0; i < n; i += 2) all.push(...await Promise.all([one(), i + 1 < n ? one() : null].filter(Boolean)));
  for (const r of all) console.log(JSON.stringify(r));
})().catch(e => { console.error('FAILED', e); process.exit(1); });
