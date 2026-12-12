// 连打模拟：一个新存档用游戏自带的机器人连打很多局，每局结束把买得起的东西从便宜的买起。
// 每局一行：环境、时长、是否通关、等级、Token、称号、芯片、仓库还差多少、解锁进度、成就数，以及击杀、连杀、宝箱等。
// 用来看第几局第一次通关、第几局买空仓库、成就是不是一局发完。
//
//   node tools/career.js docs/index.html [机器人=dodge|clumsy|walk] [最多几局=40]
//
// 脚本会在临时目录复制一份页面，在末尾加一行 window.__ev = s => eval(s) 来读写游戏状态，不改原文件。
const fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const [FILE, BOT = 'dodge', RUNS = '40'] = process.argv.slice(2);
const src = fs.readFileSync(FILE, 'utf8'), at = src.lastIndexOf('}\n</script>');
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'qi-')), 'index.html');
fs.writeFileSync(tmp, src.slice(0, at) + 'window.__ev = s => eval(s);\n' + src.slice(at));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-gpu'] });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' })).newPage();
  page.setDefaultTimeout(0); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await page.route(/fonts\.googleapis/, r => r.abort());
  await page.goto('file://' + tmp); await page.waitForTimeout(800);
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  let total = 0;
  for (let i = 0; i < +RUNS; i++) {
    const s = await page.evaluate((BOT) => window.__ev(`(() => { const mode = ${JSON.stringify(BOT)}, DT = 1 / 60; let guard = 0; BENCH = true; dareOn = false; newGame(false); const env0 = G.env;
      while (state !== 'over' && guard++ < 3e6) {
        if (state === 'lvup') { lockT = 0; pick(botPick(mode)); continue; }
        if (state === 'chest') { lockT = 0; chestOk(); continue; }
        if (state === 'revive') { lockT = 0; doRevive(); continue; }
        if (state === 'win') { hide('win'); gameOver(true); continue; }
        if (state === 'dying') { update(DT * .4); if ((G.deathT -= DT) <= 0) gameOver(); continue; }
        if (state !== 'play') break;
        if (G.time >= 1200) { gameOver(); break; }
        botMove(mode); update(DT); toastTick(DT); if (G.winT > 0 && (G.winT -= DT) <= 0) openWin();
      }
      BENCH = false; let spent = 0;
      for (;;) { let best = null;
        for (const id in META) { const l = meta[id] | 0; if (l < META[id].max) { const c = META[id].cost(l); if (c <= chips && (!best || c < best.c)) best = { t: 'm', id, c }; } }
        for (const id in CHARS) if (!owned.includes(id)) { const c = CHARS[id].cost; if (c <= chips && (!best || c < best.c)) best = { t: 'c', id, c }; }
        if (!best) break; if (best.t === 'm') buy(best.id); else { const cur = curChar; buyChar(best.id); setChar(cur); } spent += best.c; }
      const left = Object.keys(META).reduce((a, id) => { let s = 0; for (let l = meta[id] | 0; l < META[id].max; l++) s += META[id].cost(l); return a + s; }, 0) + Object.keys(CHARS).filter(id => !owned.includes(id)).reduce((a, id) => a + CHARS[id].cost, 0);
      return { env: env0, secs: Math.round(G.time), cleared: !!G.cleared, lv: G.level, chips: G.chipsGot, spent, left, unl: unlN, unlAll: UNL.length, envMax, ach: achDone.length, rank: rank(G.tokens)[0], tokM: +(G.tokens / 1e6).toFixed(1), k: G.kills, combo: G.bestCombo || 0, chests: G.chests || 0, patches: G.patches || 0, loops: G.loops || 0, fev: G.fevN || 0, race: G.raceS || 0, bk: G.bossKills || 0 }; })()`), BOT);
    total += s.secs;
    console.log(`run ${String(i + 1).padStart(2)}: ${ENVN(s.env)} ${String(s.secs).padStart(4)}s ${s.cleared ? 'CLEAR' : '     '} lv${String(s.lv).padStart(3)} ${String(s.tokM).padStart(7)}M ${s.rank}  chips +${s.chips} spent ${s.spent} shop-left ${s.left}  unl ${s.unl}/${s.unlAll} envMax ${s.envMax} ach ${s.ach} | kills ${s.k} combo ${s.combo} chests ${s.chests} patches ${s.patches} loops ${s.loops} fev ${s.fev} race ${s.race} boss ${s.bk} (${Math.round(total / 60)} min)`);
    if (s.left === 0) { console.log('shop bought out after run', i + 1); break; }
  }
  if (errs.length) console.log('PAGE ERRORS', errs.slice(0, 3));
  await browser.close();
  function ENVN(i) { return ['T0', 'T1', 'T2', 'T3'][i] || '?'; }
})().catch(e => { console.error('FAILED', e); process.exit(1); });
