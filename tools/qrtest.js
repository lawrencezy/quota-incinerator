// 把游戏自己的 qrMake 生成的二维码存成 PNG，交给别的解码器读回来验证（比如 Python 的 OpenCV：cv2.QRCodeDetector）。
//
//   node tools/qrtest.js docs/index.html <输出目录>
const fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const FILE = process.argv[2], OUT = process.argv[3];
const src = fs.readFileSync(FILE, 'utf8'), at = src.lastIndexOf('}\n</script>');
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'qi-')), 'index.html');
fs.writeFileSync(tmp, src.slice(0, at) + 'window.__ev = s => eval(s);\n' + src.slice(at));
const texts = ['A', 'https://x.io/#c=1-zz-0-a-0-', 'https://lawrencezy.github.io/quota-incinerator/#c=1-1zj8c2q-0-q3-0-', 'https://lawrencezy.github.io/quota-incinerator/#c=1-3w5e11264sg-3-q3-7-fk9', 'https://example-domain-that-is-long.com/games/quota-incinerator/index.html#c=1-3w5e11264sg-3-q3-7-fk9x', '额度焚化炉 https://a.b/#c=1-zz-0-a-0-', 'x'.repeat(106), 'y'.repeat(107)];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-gpu'] });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.route(/fonts\.googleapis/, r => r.abort());
  await page.goto('file://' + tmp); await page.waitForTimeout(700);
  const res = await page.evaluate((texts) => texts.map(t => {
    const q = window.__ev('qrMake')(t); if (!q) return null;
    const n = q.length, ms = 6, c = document.createElement('canvas'); c.width = c.height = (n + 8) * ms; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let x = 0; x < n; x++) if (q[r][x]) g.fillRect((x + 4) * ms, (r + 4) * ms, ms, ms);
    return [n, c.toDataURL('image/png')];
  }), texts);
  const meta = [];
  res.forEach((r, i) => { if (!r) { meta.push({ i, text: texts[i], size: null }); return; } fs.writeFileSync(path.join(OUT, `qr${i}.png`), Buffer.from(r[1].split(',')[1], 'base64')); meta.push({ i, text: texts[i], size: r[0] }); });
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta));
  console.log('rendered', meta.map(m => m.size).join(','), 'errors', errs.length ? errs : 'none');
  await browser.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
