// 最小的体检运行器：在手机尺寸的无头浏览器里调用游戏自带的 window.__qiBench，打印每一局和中位数。
//
//   node tools/qibench.js docs/index.html '{"runs":6,"bot":"clumsy","unl":0}'
//
// 参数和目标值见 tools/README.md。用系统里的 Chrome 时前面加 CHROME=/usr/bin/google-chrome
const path = require('path'), { chromium } = require('playwright');
const [file, opts = '{}'] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'zh-CN' });
  page.setDefaultTimeout(0);
  page.on('pageerror', e => console.log('PAGE ERROR', String(e)));
  await page.goto('file://' + path.resolve(file));
  await page.waitForTimeout(900);
  const r = await page.evaluate(o => window.__qiBench(o), JSON.parse(opts));
  r.runs.forEach(x => console.log(JSON.stringify(x)));
  console.log('MEDIAN', JSON.stringify(r.median), 'clears', r.clears + '/' + r.runs.length);
  await browser.close();
})();
