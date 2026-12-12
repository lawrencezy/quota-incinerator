// 流程检查并截图：新存档 → 第一局 → 解锁框和钉在底部的「再烧一局」→ 战绩图和二维码 → 战书链接和横幅 →
// 通关后开放新环境 → 窄屏上的长提示 → 英文界面。每一步打印状态，最后报页面有没有脚本错误。
//
//   node tools/flow.js docs/index.html <截图输出目录>
const fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const [FILE, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const src = fs.readFileSync(FILE, 'utf8'), at = src.lastIndexOf('}\n</script>');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qi-')), tmp = path.join(tmpDir, 'index.html');
fs.writeFileSync(tmp, src.slice(0, at) + 'window.__ev = s => eval(s);\n' + src.slice(at));
const EV = (page, code) => page.evaluate((c) => window.__ev(c), code);
const log = (...a) => console.log(...a);
// plays in the page with the built-in bot until a condition; real save (no bench swap), so progress persists like a player's
const PLAY = (o) => `(() => { const O = ${JSON.stringify(o)}; const DT = 1 / 60; let guard = 0; BENCH = true;
  while (guard++ < 2e6) {
    if (state === 'lvup') { if (O.stopLv && G.lvN >= O.stopLv) break; lockT = 0; pick(botPick(O.bot)); continue; }
    if (state === 'chest') { lockT = 0; chestOk(); continue; }
    if (state === 'revive') { if (O.stopRevive) break; lockT = 0; if (O.revive === false) skipRevive(); else doRevive(); continue; }
    if (state === 'win') { if (O.stopWin) break; hide('win'); gameOver(true); continue; }
    if (state === 'dying') { update(DT * .4); if ((G.deathT -= DT) <= 0) gameOver(); continue; }
    if (state !== 'play') break;
    if (O.until && G.time >= O.until) break;
    if (O.cond && eval(O.cond)) break;
    botMove(O.bot); if (O.god) P.hp = P.maxHp; update(DT); toastTick(DT);
    if (G.winT > 0 && (G.winT -= DT) <= 0) openWin();
    G.shake = Math.max(0, G.shake - DT * 40);
    if (hurtT > 0 && (hurtT -= DT) <= 0) EL.hurt.classList.remove('on');
    if (flashT > 0 && (flashT -= DT) <= 0) EL.flash.classList.remove('on');
  }
  BENCH = false; lowCheck(); needDraw = true; draw(performance.now() / 1000);
  return { state, t: Math.round(G.time), lv: G.level, tok: Math.round(G.tokens), env: G.env, unlN, envMax }; })()`;
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-gpu'] });
  const mk = async (w, h, locale, hash) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: locale || 'zh-CN', timezoneId: 'Asia/Shanghai' });
    const page = await ctx.newPage(); page.setDefaultTimeout(0);
    const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 300)));
    await page.route(/fonts\.googleapis/, r => r.abort());
    await page.goto('file://' + tmp + (hash || '')); await page.waitForTimeout(900);
    await page.evaluate(() => { window.requestAnimationFrame = () => 0; }); await page.waitForTimeout(60);
    return { ctx, page, errs };
  };
  const shot = async (page, name) => { await page.screenshot({ path: path.join(OUT, name + '.png') }); log('  shot', name); };

  // ---- 1. a brand-new player on a 390x844 phone ----
  const A = await mk(390, 844);
  log('1. new save: unlN/envMax =', await EV(A.page, '[unlN, envMax, UNL.length]'));
  await EV(A.page, 'newGame(false)');
  let r = await EV(A.page, PLAY({ bot: 'walk', revive: false }));
  log('   first run (beginner bot):', JSON.stringify(r));
  await shot(A.page, 'f01_result_first_run');
  const geo = await A.page.evaluate(() => { const b = document.getElementById('again').getBoundingClientRect(), u = document.getElementById('unl'); return { againTop: Math.round(b.top), againBottom: Math.round(b.bottom), vh: innerHeight, unlHidden: u.hidden, unlText: u.innerText.replace(/\n/g, ' | ') }; });
  log('   play-again button:', JSON.stringify(geo), geo.againBottom <= geo.vh ? 'VISIBLE on first screen' : 'NOT VISIBLE');
  // share picture + QR
  const card = await EV(A.page, 'makeCard()'); fs.writeFileSync(path.join(OUT, 'f02_share_card.png'), Buffer.from(card.split(',')[1], 'base64'));
  const link = await EV(A.page, 'shareLink()'); fs.writeFileSync(path.join(OUT, 'link.txt'), link);
  const copyTxt = await A.page.evaluate(async () => { document.getElementById('copy').click(); await new Promise(r => setTimeout(r, 300)); return document.getElementById('copied').textContent; });
  log('   share link:', link, '| copy feedback:', copyTxt.slice(0, 40));
  const txt = await EV(A.page, `(() => { const G0 = G; return LG('zh', 'en'); })()`);
  // second run: the first unlock (bounty bug) must now be live
  await EV(A.page, `$('again').click()`); await A.page.waitForTimeout(50);
  log('   state right after clicking play-again inside the lock window (should still be over):', await EV(A.page, 'state'));
  await A.page.waitForTimeout(800); await EV(A.page, `$('again').click()`);
  log('   state after the lock (should be play):', await EV(A.page, 'state'), '| UL(gold) =', await EV(A.page, "UL('gold')"), '| UL(breath) =', await EV(A.page, "UL('breath')"));
  r = await EV(A.page, PLAY({ bot: 'dodge', until: 200 }));
  log('   second run to 3:20:', JSON.stringify(r), '| bounty bugs caught so far:', await EV(A.page, 'G.golds || 0'), '| gold timer armed:', await EV(A.page, 'G.nGold > 0'));
  await shot(A.page, 'f03_run2_hud');
  // title for a returning player
  await EV(A.page, 'toTitle(); for (let i = 0; i < 90; i++) update(1 / 60); draw(1)');
  await shot(A.page, 'f04_title_returning');
  log('   title scroll/client height:', await A.page.evaluate(() => { const el = document.getElementById('title'); return [el.scrollHeight, el.clientHeight]; }), '| unlock line:', await A.page.evaluate(() => document.getElementById('unlT').textContent));
  log('   page errors so far:', A.errs.length ? A.errs : 'none');

  // ---- 2. a friend opens the dare link on a small Android (360x780) ----
  const hash = link.slice(link.indexOf('#'));
  const B = await mk(360, 780, 'zh-CN', hash);
  log('2. dare link opened:', JSON.stringify(await EV(B.page, 'DARE')));
  await shot(B.page, 'f05_title_dare');
  await EV(B.page, `$('dareB').click()`);
  log('   after tapping the dare: state', await EV(B.page, 'state'), '| G.dare target', await EV(B.page, 'G.dare && G.dare.tk'));
  r = await EV(B.page, PLAY({ bot: 'dodge', cond: 'G.pbFx > 1.2', until: 400 }));
  log('   dare run until the target is passed:', JSON.stringify(r), '| won flag:', await EV(B.page, 'DARE && DARE.won'));
  await shot(B.page, 'f06_dare_beaten_banner');
  r = await EV(B.page, PLAY({ bot: 'walk', revive: false, until: 900 }));
  await shot(B.page, 'f07_result_dare');
  log('   result near-miss lines:', await B.page.evaluate(() => document.getElementById('near').innerText.replace(/\n/g, ' | ')));
  log('   page errors:', B.errs.length ? B.errs : 'none');

  // ---- 3. everything unlocked on the narrow phone: long two-line message, ticket beside the streak counter ----
  const C = await mk(360, 780);
  await EV(C.page, `unlN = UNL.length; store.set('unl', unlN); store.set('best', { time: 300, tokens: 5e6, level: 20, kills: 900 }); newGame(false)`);
  r = await EV(C.page, PLAY({ bot: 'dodge', god: true, cond: 'G.tk && G.combo >= 50 && G.tk.left < TK[G.tk.k].dur - 1.5', until: 700 }));
  log('3. ticket + streak:', JSON.stringify(r));
  await EV(C.page, `toast(LG('击败 限流器！用时 12.3 秒，新纪录，速杀奖励', 'Rate Limiter down in 12.3s, new best, speed bonus! Chest dropped')); toastTick(.4); draw(performance.now() / 1000)`);
  await shot(C.page, 'f08_ticket_streak_longmsg_360');
  // pause screen with the auto-overload button
  await EV(C.page, `G.ovPick = 'dmg'; G.over.dmg = 6; pause()`); await shot(C.page, 'f09_pause_overload');
  await EV(C.page, 'resume()');
  // snapshot / restore round trip
  const snapOk = await EV(C.page, `(() => { G.env = 2; const s = snap(); const before = [G.env, G.ovPick, G.level, G.weapons.length]; restore(s.run); return JSON.stringify([before, [G.env, G.ovPick, G.level, G.weapons.length]]); })()`);
  log('   snapshot round trip (before, after):', snapOk);
  log('   page errors:', C.errs.length ? C.errs : 'none');

  // ---- 4. clearing opens the next environment (fast-forward: put the final boss on one hit point) ----
  const D = await mk(390, 844);
  await EV(D.page, `unlN = UNL.length; store.set('unl', unlN); newGame(false); G.time = 898; G.bossIdx = BOSSES.length - 1; G.nBoss = 899`);
  r = await EV(D.page, PLAY({ bot: 'dodge', god: true, cond: 'G.boss && G.boss.final', until: 960 }));
  await EV(D.page, 'G.boss.hp = 1');
  r = await EV(D.page, PLAY({ bot: 'dodge', god: true, stopWin: true, until: 1000 }));
  log('4. clear:', JSON.stringify(r), '| winU:', await D.page.evaluate(() => document.getElementById('winU').textContent));
  await shot(D.page, 'f10_win_env_unlocked');
  await EV(D.page, `hide('win'); gameOver(true)`); await shot(D.page, 'f11_result_clear');
  await EV(D.page, 'toTitle(); for (let i = 0; i < 60; i++) update(1 / 60); draw(1)'); await shot(D.page, 'f12_title_env');
  log('   env button:', await D.page.evaluate(() => document.getElementById('envB').textContent), '| title scroll/client:', await D.page.evaluate(() => { const el = document.getElementById('title'); return [el.scrollHeight, el.clientHeight]; }));
  await EV(D.page, `dareOn = false; newGame(false)`);
  r = await EV(D.page, PLAY({ bot: 'dodge', until: 45 }));
  log('   next run starts in env', r.env, '| HUD threat chip uses the env name');
  await shot(D.page, 'f13_env1_hud');
  log('   page errors:', D.errs.length ? D.errs : 'none');

  // ---- 5. English ----
  const E = await mk(390, 844, 'en-US');
  log('5. English: lang =', await EV(E.page, 'lang'));
  await EV(E.page, 'newGame(false)');
  r = await EV(E.page, PLAY({ bot: 'dodge', stopLv: 3, until: 120 }));
  await EV(E.page, 'draw(performance.now() / 1000)'); await shot(E.page, 'f14_en_levelup');
  r = await EV(E.page, PLAY({ bot: 'walk', revive: false, until: 600 }));
  await shot(E.page, 'f15_en_result');
  const cardE = await EV(E.page, 'makeCard()'); fs.writeFileSync(path.join(OUT, 'f16_en_share_card.png'), Buffer.from(cardE.split(',')[1], 'base64'));
  log('   page errors:', E.errs.length ? E.errs : 'none');
  await browser.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
