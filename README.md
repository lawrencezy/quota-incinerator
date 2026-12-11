# 额度焚化炉

手机竖屏就能玩的割草类生存小游戏。你是一团小火苗，在电路板上走位，自动烧掉成群的 Bug、404、500、内存泄漏、段错误和僵尸进程，捡 Token 升级，三选一插上技能扩展卡，开宝箱进化武器。

- **一局的节奏**：每 3 分钟一个芯片 Boss，15:00 迎来最终 Boss「额度清零者」，打倒就算通关。
- **无尽模式**：通关后可以继续，敌人无限变强，直到火灭为止；按烧掉的 Token 进本机排行榜。
- **不能挂机**：5 分钟后系统会对你执行 `kill -9`（地上的红圈），站着不动会被打死。
- **养成**：11 种武器、14 种被动、11 种进化；全部满级后升级改为“过载”，可以无限叠加。
- **局外成长**：每局结算拿算力芯片，在“升级仓库”里买永久强化，解锁电火花、岩浆块、鬼火、炉心、野火五个角色。
- **每日挑战和每日任务**：每天一条特殊规则（雷暴日、玻璃大炮、Boss 日……），三个任务完成送芯片。
- **复活一次、双倍芯片、额外换一批**：现在直接给；以后接激励视频广告，就改 `function rewardGate`。
- **战绩图**：结算时生成一张 1080×1350 的图，可以保存发朋友圈；界面支持中文和英文。

在线试玩：https://lawrencezy.github.io/quota-incinerator/

## v4 新内容（2026-12-11 晚）

- **局内事件**：赏金虫（出现了快追，抓到撒一地 Token）、算力节点（站进金圈充能，充满有奖励）、算力流星雨（2:30 起，站在金圈里接住多送一倍）、调试断点（捡到后全场 Bug 定住 4.5 秒）。
- **新敌人**：叉子炸弹 Bug（打死分裂成小的）、热修复补丁（给身边的 Bug 回血，要先烧掉）；1 分钟后精英会带词缀：疾速、厚甲、爆裂、分裂。
- **紧急工单**：每隔一分多钟弹出一个限时小挑战（20 秒烧够 N 个 Bug、15 秒不掉血……），完成送 Token 和随机奖励。
- **连杀狂热**：连杀冲到 100、200、400… 进入几秒狂热，伤害 +30%、跑得更快、Token 自动飞来。
- **契约**：高风险高回报，签下不能反悔，每份让结算 +10%；升级偶尔出金卡，一次连升两级。
- **新武器和新被动**：熔断地雷（边跑边埋雷，配「热点」进化成连环熔断）、连锁反应（击杀有几率引爆尸体，还能连环炸）。
- **成就和称号**：成就第一次达成送算力芯片；结算按打法送趣味称号（毫发无伤、人形割草机、钉子户……），可以收集。
- **连烧天数**：每天打完一局点燃火种送芯片，连续天数越多送得越多。
- **无尽模式**：通关后选“继续”，生命回满、3 秒无敌、5 秒内不刷怪，不会一进去就倒。

这些大多是另一个对话里每小时一轮的自动迭代做的，claude.ai 上的版本还在继续更新；这里是 2026-12-11 21:07 的快照。

## v3 改动（实测后调的可玩性）

用 `tools/playtest.js` 让机器人在手机尺寸浏览器里玩了几十局，按数据改的：

- **Boss 不再是血牛**：Boss 在场超过 30 秒会「芯片过热」，受到的伤害每秒 +5%，Boss 血条上写着倍数；第一发火球锁定 Boss、穿过小怪；Boss 在场时小怪上限降到六成。以前满屏小怪时 98% 的伤害打在小怪身上，第二个 Boss 能打 4～6 分钟。
- **最终 Boss 准时 15:00 出场**：到点时前一个 Boss 还没死，就被召回，宝箱照样留下。以前会一路顺延到 18 分钟。
- **中期不那么陡**：刷怪上限涨得慢一点，敌人伤害成长降一点，受伤后无敌时间 0.5→0.6 秒，血少时多掉咖啡。
- **更容易成型**：除了 0:50，4:30 和 9:30 也各来一个背宝箱的精英；附近的宝箱 1.5 秒后自己飞过来；基础拾取范围变大（64→84）。精英随机掉宝箱的概率随开过的宝箱数递减，防止后期爆箱。
- **低画质**：掉帧降到低画质后不再画敌人影子。

机器人（会躲但不如真人）的结果：存活时间中位数从约 5 分钟提到约 9 分钟，开始有通关的局。

## 自动试玩

```bash
npm i playwright   # 或用系统里已装的 Playwright
node tools/playtest.js 3 20 smart good   # 3 局、最多 20 分钟、按进化思路选卡、普通机器人
node tools/playtest.js 1 20 random god   # 随便选卡、无敌：看火力跟不跟得上、Boss 打多久、每分钟掉多少血
```

改了难度相关的数值以后跑一下，对比每局活到几分钟、每个 Boss 打了多久、宝箱开了几个。

## 它吃什么资源

- **纯静态网页，没有后端、没有数据库。** 整个游戏就是 `docs/index.html` 一个文件（约 239 KB，压缩传输后约 78 KB），图标和离线缓存是附加的小文件。
- 游戏完全在玩家自己的手机或电脑浏览器里运行，服务器只负责把文件发出去，几乎不占 CPU 和内存。
- 最佳纪录、排行榜、芯片和升级、设置都存在玩家自己浏览器的 localStorage 里，服务器不收集任何数据。换手机或清浏览器数据就没了；要跨设备的排行榜得另加后端。

## 目录

```
docs/                 网站根目录（GitHub Pages 从这里发布；自己部署时也只需要它）
  index.html          游戏本体，所有代码都在这一个文件里
  manifest.webmanifest  “添加到主屏幕”用的配置
  sw.js               离线缓存：玩过一次后断网也能打开
  icons/              网页图标、主屏幕图标
  fonts/zcool.css     自托管标题字体用（可选，见下文）
  .nojekyll           让 GitHub Pages 原样发布文件
deploy/nginx.conf     Nginx 站点配置
deploy/font-chars.txt 标题字体要用到的字（做字体子集用）
Dockerfile            Docker 镜像
docker-compose.yml    一条命令启动
```

## 部署

### 方式一：GitHub Pages（免费，不用自己的服务器）

本仓库已经开好：Settings → Pages → Deploy from a branch → `main` 分支 `/docs` 目录。
以后改了 `docs/` 里的文件，推送到 `main`，一两分钟后线上自动更新。

自己 fork 或新建仓库时照同样设置即可。免费账号的 GitHub Pages 需要仓库是公开的。

### 方式二：Docker（自己的服务器，最省事）

```bash
docker compose up -d
# 打开 http://服务器IP:8080
```

不用 compose 的话：

```bash
docker build -t quota-incinerator .
docker run -d --name quota-incinerator -p 8080:80 --restart unless-stopped quota-incinerator
```

### 方式三：服务器上已经有 Nginx

1. 把 `docs/` 里的全部文件上传到例如 `/var/www/quota-incinerator/`（`.nojekyll` 是给 GitHub 用的，传不传都行）。
2. `deploy/nginx.conf` 复制到 `/etc/nginx/conf.d/quota-incinerator.conf`，改 `server_name` 和 `root`。
3. `sudo nginx -t && sudo systemctl reload nginx`

放在子路径（例如 `example.com/game/`）也行：页面里全是相对路径；只是 nginx 配置里那几条 `location = /index.html` 要加上前缀。

### 方式四：其他静态托管

- 宝塔面板：新建静态站点，把 `docs/` 里的文件传到站点根目录。
- 对象存储 + CDN（阿里云 OSS、腾讯云 COS 等）：上传 `docs/` 里的文件，开启静态网站托管，首页填 `index.html`。
- 本地试玩：`cd docs && python3 -m http.server 8000`，浏览器打开 http://localhost:8000

## 建议开 HTTPS

- “添加到主屏幕”全屏启动、断网可玩（`sw.js`）只在 HTTPS 下生效。
- “复制战绩”按钮在 HTTPS 下最稳；HTTP 下会退回旧的复制方式，再不行就把文字显示出来让玩家长按复制。
- GitHub Pages 自带 HTTPS；自己的服务器可以用 `sudo certbot --nginx -d 你的域名`。

## 国内访问说明

- `github.io` 在国内一般能打开，但有时慢。要稳定可以部署到国内服务器，或在 GitHub Pages 设置里绑定自己的域名。
- 国内服务器用域名对外提供网站访问，需要先做 ICP 备案。
- 标题字体来自 Google Fonts，国内通常加载不到，页面会自动换成系统粗体，不影响游戏。

## 标题字体（可选）

想在国内也显示原版标题字体，可以把字体放在自己的站点里：

1. 在 Google Fonts 下载 **ZCOOL QingKe HuangYou**（站酷庆科黄油体，开源字体），得到 `ZCOOLQingKeHuangYou-Regular.ttf`。
2. 只保留游戏用到的字，体积从几 MB 降到几十 KB：
   ```bash
   pip install fonttools brotli
   pyftsubset ZCOOLQingKeHuangYou-Regular.ttf --text-file=deploy/font-chars.txt --flavor=woff2 --output-file=docs/fonts/zcool.woff2
   ```
3. 把 `docs/index.html` 里的 `const FONT_CSS = 'https://fonts.googleapis.com/...'` 改成 `const FONT_CSS = 'fonts/zcool.css';`

## 改游戏

所有代码都在 `docs/index.html`，常改的地方（在文件里搜这些名字）：

| 想改什么 | 搜索 |
|---|---|
| 刷怪数量和节奏 | `function director` 里的 `cap`、`rate` |
| 难度曲线（敌人血量、伤害随时间增长） | `const hpMul`、`const dmMul`、`const thr` |
| kill -9 定点打击 | `function director` 里的 `nStrike`；`function strike` |
| Boss 过热（打久了受伤加成） | `const HEAT0`、`HEATK` |
| 背宝箱的精英什么时候来 | `const ELITE_AT` |
| Boss 血量、名字、招式 | `function spawnBoss` 的 `hp`；`const BOSSES`（`pat` 是招式表，`final` 是最终 Boss） |
| 升级要多少 Token | `const xpFor` |
| 武器数值、文案 | `const WD` |
| 被动技能 | `const PD` |
| 满级后的过载 | `const OV` |
| 敌人属性 | `const ET` |
| 结算称号 | `function rank` |
| 角色 | `const CHARS` |
| 永久升级（升级仓库） | `const META` |
| 每局拿多少芯片 | `G.chipsGot` |
| 每日挑战规则、每日任务 | `const DAILY`、`const MIS` |
| 英文文案 | `const EN`，界面上的英文在 HTML 的 `data-en` 里 |
| 复活、双倍芯片、额外换一批（激励广告位） | `function rewardGate` |
| 契约 | `const PACT` |
| 成就、趣味称号 | `const ACH`、`const TITLES` |
| 精英词缀 | `const AFF` |
| 紧急工单 | `const TK` |
| 连杀档位和名字 | `const COMBO_MS` |
| 连烧天数送多少芯片 | `const STREAK_R` |

离线缓存是网络优先的，改完推上去玩家刷新就是新版，不需要改 `sw.js`。想强制清掉所有玩家的旧缓存，把 `sw.js` 第一行的 `qfire-v1` 改成 `qfire-v2`。

## 操作

- 手机：按住屏幕任意位置拖动移动，攻击全自动。
- 电脑：WASD 或方向键移动，Esc 暂停，升级时按 1 2 3 选卡、R 换一批，宝箱按回车收下。
