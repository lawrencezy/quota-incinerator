# 工具

除了 `sync-from-artifact.js`（它负责生成 `docs/index.html`），这些脚本都只读游戏文件，不改它。
测出来的数字全部来自机器人，不是真人：机器人不会无聊，也不会被吓走。

## 环境

- Node 18 以上，`npm i playwright`（或用系统里已装的）。
- 浏览器默认用 Playwright 自带的 Chromium。想用系统里的 Chrome，在命令前加 `CHROME=/usr/bin/google-chrome`。
- 都从仓库根目录运行。

## 游戏自带的体检

`docs/index.html` 里有一个开发用的函数 `window.__qiBench(参数)`，正常游玩不会调用。
它让机器人在空存档上整局整局地打，返回节奏和难度的数字；跑的时候真实存档被换到内存里，跑完放回去。

| 参数 | 含义 |
|---|---|
| `runs` | 打几局，默认 3 |
| `bot` | `dodge`（默认）、`clumsy`、`walk`，见下 |
| `unl` | 解锁进度。`0` 是新存档，不写是全部解锁 |
| `meta` | 仓库。不写是没买，`'max'` 是买满 |
| `env` | 环境。0 测试，1 预发，2 生产，3 双十一 |
| `ch` | 用哪个角色，比如 `'clock'`；不写是小火苗 |
| `maxMin` | 一局最多模拟多少分钟，默认 20。最终 Boss 15:00 才出场，设得太短会把没打完的局算成没通关 |

三种机器人：

- `dodge`：反应完美，选卡合理。它前 9 分钟一次都不挨打，只能当上限看，不代表熟练的真人。
- `clumsy`：反应慢，只看得见近处，一半的卡随便选。当作普通玩家。
- `walk`：不躲，随便选。当作完全的新手。

目标值写在 `docs/index.html` 里体检代码上面的注释里（TARGETS）。量的时候固定用 390×844 的手机尺寸，脚本已经这样设了。
机器人的波动很大，8 局一组的通关数能差出 0 到 4 局；要下结论至少量 12 局，调难度时量 24 局。

## 脚本

| 脚本 | 做什么 | 用法 |
|---|---|---|
| `qibench.js` | 最小的体检运行器，打印每一局和中位数 | `node tools/qibench.js docs/index.html '{"runs":6,"bot":"clumsy","unl":0}'` |
| `bench.js` | 同上，多开浏览器并行，一局一行 | `node tools/bench.js docs/index.html '{"runs":12,"bot":"clumsy","unl":0}' 2` |
| `career.js` | 连打模拟：新存档连打，每局结束从便宜的买起；看第几局通关、第几局买空仓库、成就是不是一局发完 | `node tools/career.js docs/index.html clumsy 40` |
| `flow.js` | 流程检查并截图：新存档、第一局、解锁框、战绩图、战书链接、通关开放新环境、窄屏、英文 | `node tools/flow.js docs/index.html 输出目录` |
| `quick.js` | 四项小检查：战绩图二维码、窄屏两行提示、「再烧一局」防误触、第一次升级有开局武器 | `node tools/quick.js docs/index.html 输出目录` |
| `realtime.js` | 不加速，用真实触摸打 40 秒，确认页面自己的循环和升级点击正常 | `node tools/realtime.js docs/index.html 输出目录` |
| `qrtest.js` | 把游戏自己生成的二维码存成图片，交给别的解码器读回来 | `node tools/qrtest.js docs/index.html 输出目录` |
| `probe.js` | 通用探针：在游戏作用域里跑机器人，先执行一段设置代码，最后求一个表达式 | 见文件开头 |
| `webcheck.js` | 发布前检查：把 `docs/` 当网站起本地服务，查脚本错误、离线缓存、战书链接 | `node tools/webcheck.js [输出目录]` |
| `sync-from-artifact.js` | 把 claude.ai 上的游戏文件转成 `docs/index.html` | `node tools/sync-from-artifact.js 下载的index.html` |
| `playtest.js` | v3 时写的自动试玩，机器人写在脚本里；输出难度曲线、Boss 用时、帧耗时 | `node tools/playtest.js 3 20 smart good` |

`career.js`、`flow.js`、`quick.js`、`qrtest.js`、`probe.js`、`playtest.js` 会在临时目录复制一份页面，
在脚本末尾加一行 `window.__ev = s => eval(s)` 来读写游戏内部状态。原文件不动。

## 改了数值以后跑什么

```bash
# 新手的第一局：中位 8 到 12 分钟，基本不通关
node tools/bench.js docs/index.html '{"runs":12,"bot":"clumsy","unl":0}'
# 完全不躲的人：中位不低于 100 秒
node tools/bench.js docs/index.html '{"runs":12,"bot":"walk","unl":0}'
# 通关后的第二档环境：普通玩家买满仓库，24 局里通关 3 到 9 局
node tools/bench.js docs/index.html '{"runs":24,"bot":"clumsy","meta":"max","env":1}'
# 整条成长线：第几局通关、仓库够买多少局
node tools/career.js docs/index.html clumsy 40
```

每一行输出里还有每分钟的升级弹窗数（目标不超过 3.5）和提示条数（目标不超过 4）。

## 从 claude.ai 同步新版本

1. 在 claude.ai 上把游戏的 `index.html` 下载下来。
2. `node tools/sync-from-artifact.js 下载的index.html`。脚本会去掉内部记录、换上网站用的描述和图标、接上离线缓存；哪一处对不上就报错，不写文件。
3. 武器或角色的数量变了，脚本会提醒：改 `docs/index.html` 开头的两处描述和 `docs/manifest.webmanifest`，再跑一遍第 2 步。
4. `node tools/webcheck.js`，全部通过再提交、推送到 `main`。一两分钟后线上更新。
