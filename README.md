# 额度焚化炉

手机竖屏就能玩的割草类生存小游戏。你是一团小火苗，在电路板上走位，自动烧掉成群的 Bug、404、500 和 429，捡 Token 升级，三选一插上技能扩展卡，每 3 分钟打一个芯片 Boss，开宝箱进化武器。

在线试玩：https://lawrencezy.github.io/quota-incinerator/

## 它吃什么资源

- **纯静态网页，没有后端、没有数据库。** 整个游戏就是 `docs/index.html` 一个文件（约 100 KB，压缩传输后约 33 KB），图标和离线缓存是附加的小文件。
- 游戏完全在玩家自己的手机或电脑浏览器里运行，服务器只负责把文件发出去，几乎不占 CPU 和内存。
- 最佳纪录和设置存在玩家自己浏览器的 localStorage 里，服务器不收集任何数据。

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
| Boss 血量、名字 | `function spawnBoss` 的 `hp`；`const BOSSES` |
| 升级要多少 Token | `const xpFor` |
| 武器数值、文案 | `const WD` |
| 被动技能 | `const PD` |
| 敌人属性 | `const ET` |
| 结算称号 | `function rank` |

离线缓存是网络优先的，改完推上去玩家刷新就是新版，不需要改 `sw.js`。想强制清掉所有玩家的旧缓存，把 `sw.js` 第一行的 `qfire-v1` 改成 `qfire-v2`。

## 操作

- 手机：按住屏幕任意位置拖动移动，攻击全自动。
- 电脑：WASD 或方向键移动，Esc 暂停，升级时按 1 2 3 选卡。
