// 自动试玩：在手机尺寸的无头浏览器里让机器人玩真游戏，按 60 帧一步快进，输出难度曲线、Boss 用时、帧耗时。
//
//   node tools/playtest.js [局数=3] [最长分钟=20] [选卡=smart|random] [机器人=good|god] [文件=docs/index.html]
//
//   good：会躲怪、躲子弹、躲红圈、捡 Token 的普通机器人（比真人菜一点，能死）
//   god ：同样的走位，但每帧回满血，用来看火力跟不跟得上、Boss 打多久、每分钟掉多少血
//
// 需要 Playwright（npm i playwright 或用系统里已装的）。游戏代码包在一个块作用域里，
// 脚本会复制一份页面，在块末尾加一行 window.__ev = s => eval(s) 来读写游戏状态，不改原文件。
const fs = require('fs'), os = require('os'), pathM = require('path');
const { chromium } = require('playwright');
const [RUNS = 3, MAXMIN = 20, POLICY = 'smart', BOT = 'good', FILE = pathM.join(__dirname, '..', 'docs', 'index.html')] = process.argv.slice(2);
const src = fs.readFileSync(FILE, 'utf8'), at = src.lastIndexOf('}\n</script>');
if (at < 0) throw new Error('找不到游戏脚本的结尾');
const tmp = pathM.join(fs.mkdtempSync(pathM.join(os.tmpdir(), 'qi-')), 'index.html');
fs.writeFileSync(tmp, src.slice(0, at) + 'window.__ev = s => eval(s);\n' + src.slice(at));
const E = (page, fn, arg) => page.evaluate(([s, a]) => window.__ev('(' + s + ')')(a), [fn.toString(), arg]);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'zh-CN' });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.route(/fonts\.googleapis/, r => r.abort());
  await page.goto('file://' + tmp); await page.waitForTimeout(800);
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const all = [];
  for (let r = 0; r < +RUNS; r++) {
    await E(page, ([policy, bot]) => {
      localStorage.clear(); meta = {}; chips = 0; newGame(false);
      window.__R = { policy, bot, upd: [], drw: [], end: null, cleared: null, revivedAt: null, frames: 0, maxE: 0, lvAt: {}, tl: [], bossT: [], bs: null, tpm: {} };
    }, [POLICY, BOT]);
    let done = false;
    while (!done) {
      done = await E(page, (MAXMIN) => {
        const R = window.__R, DT = 1 / 60;
        const bot = () => {
          let fx = 0, fy = 0;
          for (const e of enemies) { if (e.dead) continue; const dx = P.x - e.x, dy = P.y - e.y, d2 = dx * dx + dy * dy, rr = e.boss ? 260 : 120; if (d2 < rr * rr) { const w = (e.boss ? 3 : 1) / Math.max(d2, 100); fx += dx * w * 400; fy += dy * w * 400; } }
          for (const z of ebul) { const dx = P.x - z.x, dy = P.y - z.y, d2 = dx * dx + dy * dy; if (d2 < 8100) { fx += dx / Math.max(d2, 50) * 600; fy += dy / Math.max(d2, 50) * 600; } }
          for (const z of strikes) { const dx = P.x - z.x, dy = P.y - z.y, d = Math.hypot(dx, dy); if (d < z.r + 30) { fx += dx / (d || 1) * 8; fy += dy / (d || 1) * 8; } }
          for (const z of hazards) { const dx = P.x - z.x, dy = P.y - z.y, d = Math.hypot(dx, dy); if (Math.abs(d - z.r) < 40) { fx += dx / (d || 1) * 4; fy += dy / (d || 1) * 4; } }
          let best = null, bd = 1e12;
          for (const g of gems) { const d = (g.x - P.x) ** 2 + (g.y - P.y) ** 2; if (d < bd) { bd = d; best = g; } }
          for (const p of pickups) { const d = ((p.x - P.x) ** 2 + (p.y - P.y) ** 2) * (p.k === 'chest' || (p.k === 'coffee' && P.hp < P.maxHp * .6) ? .1 : .6); if (d < bd) { bd = d; best = p; } }
          if (best) { const dx = best.x - P.x, dy = best.y - P.y, d = Math.hypot(dx, dy) || 1; fx += dx / d * .9; fy += dy / d * .9; }
          fx += Math.cos(G.time * .3) * .3; fy += Math.sin(G.time * .3) * .3;
          const l = Math.hypot(fx, fy); input.jId = 1; input.jx = l > .05 ? fx / l : 0; input.jy = l > .05 ? fy / l : 0;
        };
        const choose = () => {
          if (R.policy === 'random') return (Math.random() * choices.length) | 0;
          let bi = 0, bs = -1;
          choices.forEach((c, i) => {
            let s = 5;
            if (c.k === 'w') { const w = G.weapons.find(x => x.id === c.id); s = w ? 10 + w.lv : G.weapons.length < 4 ? 8 : 3; }
            else if (c.k === 'p') s = G.weapons.some(w => WD[w.id].with === c.id) ? 9 : ['might', 'haste', 'vital', 'wall', 'thread', 'area'].includes(c.id) ? 6 : 4;
            else if (c.k === 'heal') s = P.hp < P.maxHp * .4 ? 20 : 2;
            if (s > bs) { bs = s; bi = i; }
          });
          return bi;
        };
        const t0 = performance.now();
        while (performance.now() - t0 < 4000) {
          if (state === 'lvup') { lockT = 0; pick(choose()); continue; }
          if (state === 'chest') { lockT = 0; chestOk(); continue; }
          if (state === 'revive') { lockT = 0; R.revivedAt = Math.round(G.time); doRevive(); continue; }
          if (state === 'win') { R.cleared = Math.round(G.time); $('endless').click(); continue; }
          if (state === 'over') { R.end = Math.round(G.time); return true; }
          if (state === 'dying') { update(DT * .4); G.deathT -= DT; if (G.deathT <= 0) gameOver(); continue; }
          if (state !== 'play') return 'bad state ' + state;
          bot();
          const god = R.bot === 'god';
          if (god) P.hp = P.maxHp;
          const a = performance.now(); update(DT); R.upd.push(performance.now() - a);
          if (god) { const lost = P.maxHp - P.hp, m = Math.floor(G.time / 60); if (lost > 0) R.tpm[m] = (R.tpm[m] || 0) + lost; P.hp = P.maxHp; }
          if (G.winT > 0 && (G.winT -= DT) <= 0) openWin();
          G.shake = Math.max(0, G.shake - DT * 40);
          if (++R.frames % 6 === 0) { const c = performance.now(); draw(G.time); R.drw.push(performance.now() - c); }
          if (G.boss && (!R.bs || R.bs.b !== G.boss)) { if (R.bs) R.bossT.push(R.bs.nm + ' ' + Math.round(R.bs.t0) + 's 起 打了' + Math.round(G.time - R.bs.t0) + 's'); R.bs = { b: G.boss, nm: G.boss.nm, t0: G.time }; }
          if (!G.boss && R.bs) { R.bossT.push(R.bs.nm + ' ' + Math.round(R.bs.t0) + 's 起 打了' + Math.round(G.time - R.bs.t0) + 's'); R.bs = null; }
          R.maxE = Math.max(R.maxE, enemies.length);
          if (!R.lvAt[G.level]) R.lvAt[G.level] = Math.round(G.time);
          if (R.frames % 3600 === 0) R.tl.push(`${Math.round(G.time / 60)}分 Lv${G.level} 血${Math.round(P.hp)}/${P.maxHp} 怪${enemies.length} ${G.weapons.map(w => w.id + w.lv + (w.evo ? '★' : '')).join(',')}`);
          if (G.time > MAXMIN * 60) { R.end = '活到' + Math.round(G.time); return true; }
        }
        return false;
      }, +MAXMIN);
      if (typeof done === 'string') { console.log(done); break; }
    }
    const res = await E(page, () => {
      const R = window.__R, q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2) : 0; };
      if (R.bs) R.bossT.push(R.bs.nm + ' ' + Math.round(R.bs.t0) + 's 起 没打完(剩' + Math.round(G.boss ? G.boss.hp / G.boss.mhp * 100 : 0) + '%)');
      return { policy: R.policy, bot: R.bot, end: R.end, cleared: R.cleared, revivedAt: R.revivedAt, level: G.level, kills: G.kills, bossKills: G.bossKills, chests: G.chests, dmgBy: Object.fromEntries(Object.entries(G.dl).map(([k, v]) => [k, Math.round(v)])), maxE: R.maxE,
        updMs: { p50: q(R.upd, .5), p99: q(R.upd, .99) }, drawMs: { p50: q(R.drw, .5), p95: q(R.drw, .95) },
        lvAt: [5, 10, 20, 30, 40, 50].map(l => l + '级@' + (R.lvAt[l] != null ? R.lvAt[l] + 's' : '-')).join(' '),
        weapons: G.weapons.map(w => w.id + w.lv + (w.evo ? '★' : '')).join(','), bosses: R.bossT, lossPerMin: Object.fromEntries(Object.entries(R.tpm).map(([k, v]) => [k, Math.round(v)])), timeline: R.tl };
    });
    all.push(res); console.log(JSON.stringify(res, null, 1));
  }
  if (errs.length) console.log('页面报错:', errs.slice(0, 10));
  await browser.close();
})();
