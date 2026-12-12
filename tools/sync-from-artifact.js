// 把 claude.ai 上那份游戏文件转成网站用的 docs/index.html。
//
//   node tools/sync-from-artifact.js <从 claude.ai 下载的 index.html>
//
// 两份文件只差四处，脚本逐处替换；任何一处对不上就报错退出，不写文件：
//   1. <head> 里的 LOOP-LOG 注释（自动迭代的内部记录）去掉
//   2. <meta name="claude:search"> 换成网站用的描述、分享卡片信息、图标和 manifest。
//      这一段沿用 docs/index.html 里现有的，所以武器、角色的数量变了以后，
//      要手动改 docs/index.html 开头的两处描述和 docs/manifest.webmanifest
//   3. 体检代码上面那段注释里的 NEXT 待办清单去掉（体检本身和 TARGETS 留着，tools/ 下的脚本要用）
//   4. 末尾的 /*@hook*/ 换成离线缓存 sw.js 的注册
const fs = require('fs'), path = require('path');
const SRC = process.argv[2], OUT = path.join(__dirname, '..', 'docs', 'index.html');
if (!SRC) { console.error('用法：node tools/sync-from-artifact.js <从 claude.ai 下载的 index.html>'); process.exit(1); }
let s = fs.readFileSync(SRC, 'utf8');
const old = fs.readFileSync(OUT, 'utf8');
const fail = m => { console.error('没有写文件：' + m); process.exit(1); };
const count = (hay, needle) => hay.split(needle).length - 1;

// 1 和 2：<title> 之后、第一个 <style> 之前的那一段
const headOf = t => { const a = t.indexOf('</title>'), b = t.indexOf('<style>'); return a < 0 || b < a ? null : [a + '</title>'.length, b]; };
const ho = headOf(old), hs = headOf(s);
if (!ho || !hs) fail('找不到 <title> 或 <style>');
const webHead = old.slice(ho[0], ho[1]);
if (!/rel="manifest"/.test(webHead) || /LOOP-LOG|claude:search/.test(webHead)) fail('docs/index.html 的开头不是网站用的那一段');
const artHead = s.slice(hs[0], hs[1]);
if (!/<!-- LOOP-LOG/.test(artHead) || !/claude:search/.test(artHead)) fail('下载的文件开头没有 LOOP-LOG 和 claude:search，可能不是 claude.ai 上的版本');
const rest = artHead.replace(/<!-- LOOP-LOG[\s\S]*?-->/, '').replace(/<meta name="claude:search"[^>]*>/, '');
if (rest.trim()) fail('下载的文件 <head> 里多了没见过的内容，先看看要不要带到网站上：' + rest.trim().slice(0, 160));
s = s.slice(0, hs[0]) + webHead + s.slice(hs[1]);

// 3：NEXT 待办清单（从 NEXT 那一行到注释结束）
if (s.includes('\n   NEXT（')) {
  const next = /\n   NEXT（[\s\S]*?\*\/\n(?=function botMove)/;
  if (!next.test(s)) fail('体检注释里的 NEXT 清单格式变了，脚本要跟着改');
  s = s.replace(next, ' */\n');
}

// 4：离线缓存的注册，沿用 docs/index.html 里现有的那一行
const sw = old.split('\n').find(l => l.includes("serviceWorker.register('sw.js')"));
if (!sw) fail("docs/index.html 里没找到 serviceWorker.register('sw.js') 那一行");
if (count(s, '/*@hook*/') !== 1) fail('下载的文件里 /*@hook*/ 不是恰好一处');
s = s.replace('/*@hook*/', () => sw);

// 检查：内部记录不能带出去，脚本要能解析
const left = s.match(/LOOP-LOG|claude:search|claude\.ai\/artifact|\/\*@hook\*\//);
if (left) fail('转换后还留着 ' + left[0]);
const a = s.indexOf('<script>'), b = s.lastIndexOf('</script>');
try { new Function(s.slice(a + '<script>'.length, b)); } catch (e) { fail('转换后的脚本解析失败：' + e.message); }

fs.writeFileSync(OUT, s);
console.log('已写入 docs/index.html，' + Buffer.byteLength(s) + ' 字节');

// 提醒：描述里的数量和游戏里的对不对
const weapons = (s.match(/\{ name: '[^']+', evo: '[^']+'/g) || []).length;
const said = (webHead.match(/用 (\d+) 种武器/) || [])[1];
if (said && weapons && +said !== weapons) console.log('注意：描述里写的是 ' + said + ' 种武器，游戏里现在有 ' + weapons + ' 种。改 docs/index.html 开头的两处描述和 docs/manifest.webmanifest，再跑一遍。');
