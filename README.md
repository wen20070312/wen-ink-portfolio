# 墨间 · WEN 的数字造物

WEN 的个人作品官网。以一处**山门庭院**为幕：WebGL 实时渲染的山门、松树、石灯与朱红月亮，枫叶缓缓飘落，巨型 `WEN` 字模从草后升起；中英混排的文案收进「章」的阅读节奏，**桌面与触屏各自适配**。

庭院分**昼 / 夜**两套光景（夜晚朱月流萤，白天晨雾暖阳），并带**晴 / 雨 / 雪 / 雾**四种天气，可在页面右下角随时切换，也可用 URL 参数直出。

在线访问：https://wen20070312.github.io/wen-ink-portfolio/

> 版式与场景基于 [ThreeUI · Kage Landing Page](https://threeui.com/landing-pages/kage-landing-page) 改写；全部图片、字体与 three.js 已下载到本仓库 `assets/`，页面不再请求任何外部资源。

## 页面结构

| 区块 | 内容 |
| --- | --- |
| 序章 `#hero` | 中文主标「把想法，做成可以触摸的造物。」、巨型 WEN 字模、四枚概览数字、右下「年轮」预览窗、竖排「墨间造物」 |
| 01 关于 `#gate` | 宣言标题 + 两段自述 + 四个数字（作品数、平台数、最近更新、好奇心） |
| 02 精选 `#pathways` | 三张整卡可点的精选作品：生命的年轮 / 2027 新年营地 / 请假详情（夜间卡片窗口里是实时 3D 场景，白天为晨雾静帧） |
| 本期焦点 `#dragon` | 重点作品「龙榻之上 · huangcheng-web」：18+ 古风宫廷 AI 角色扮演，封面 + 四条特色 + 带年龄确认弹层的入口；首屏副标下方另有「18+ 本期焦点 · 龙榻之上」直达链接 |
| 03 全部作品 `#lessons` | 全部公开仓库的列表，整行可点（标题、类型、描述、打开 ↗），由 GitHub 自动同步 |
| 04 未完待续 `#eternity` | 竖排 `AFTERGLOW` 收束 + 去 GitHub 的按钮 |
| 页脚 | 品牌自述、作品列（随同步更新）、导航、链接 |

## 触屏优先

- 触屏设备上顶栏 / 抽屉导航直接显示中文（关于 · 精选 · 作品 · 联系），不依赖 hover 翻字
- 精选卡片与作品行是**整块可点的链接**，点按直接打开；卡片箭头常显，按压有高亮反馈
- 抽屉菜单每项 53px、汉堡按钮命中区外扩到约 54px，底部留出 iPhone 横条安全区
- 移动端单列排布：作品卡纵向堆叠、精选卡单列、首屏隐藏竖排小字与预览窗
- 环境面板在窄屏（≤820px）收成一枚 52px 圆钮，点开才展开「环境」设置，可随时收起；触控按钮加高到 42px
- 没有 WebGL 的低端设备自动降级为静态排版（`no-webgl` 样式），内容与链接完全可用
- 支持 `prefers-reduced-motion`，关闭动效后内容直接呈现

## 昼夜与天气

页面右下角（手机端为圆钮）的「环境」面板可切换：

| 选项 | 夜晚 | 白天 |
| --- | --- | --- |
| 画面 | 深墨夜空、朱红月亮、暖灯与流萤 | 晨空青灰、远山淡影、暖阳光晕、浮尘 |
| 文字 | 骨白亮字 | 深墨字 |
| 场景灯光 | 月光 + 灯笼暖光 | 天光 + 柔和日光 |

天气为 `晴`（夜流萤 / 昼浮尘）、`雨`（斜落雨丝 + 湿雾压暗）、`雪`（侧摆飘雪）、`雾`（缓动雾团 + 泛白遮罩），与昼夜自由组合，全部叠加在 WebGL 场景之上（Canvas 2D，不影响帧率）。

- 选择保存在 `localStorage`（`wen.env.theme` / `wen.env.weather`），下次打开自动恢复
- URL 参数直出，适合分享与截图：`?theme=day|night&weather=clear|rain|snow|mist`
- 白天时三张精选卡与首屏预览窗改用 `assets/img/day-*.webp` 晨雾静帧，夜间仍为实时 3D 视窗
- 无 WebGL 的降级模式同样支持昼 / 夜配色切换

## 自动同步项目

`index.html` 里可被改写的区块用注释标记包住，由 `scripts/sync-projects.mjs` 根据 `projects.json` 与 GitHub 仓库状态重写：

- `<!-- PROJECTS:START --> … <!-- PROJECTS:END -->`：全部作品列表（`.les` 卡片）
- `<!-- WORKS:START --> … <!-- WORKS:END -->`：页脚「作品」列
- 同时更新作品数量、最近更新月份、首屏统计、页脚自述与 SEO / OG 文案

规则与之前一致：

- **新增公开仓库** → 自动出现在全部作品列表最前面
- **删除仓库** → 自动从官网移除
- **修改标题 / 描述 / 标签 / 私有项目** → 编辑 `projects.json` 对应字段即可
- 公开仓库、私有仓库、`order` 排序都在 `projects.json` 里维护

工作流 `.github/workflows/sync-projects.yml` 每 15 分钟检查一次，也可在 Actions 页手动触发。本地手动执行（需 Node 20）：

```bash
GITHUB_TOKEN=你的令牌 node scripts/sync-projects.mjs
```

## 目录

```
index.html                 单文件页面（样式与交互内联）
projects.json              作品文案、链接、排序与私有条目
assets/
  css/fonts.css            字体声明（Onest + WenSerif）
  fonts/*.woff2            Onest 四个字重、Noto Serif SC 按页面用字子集化
  img/*.webp               场景前景、卡片静帧、日间静帧与纹理（18 张）
  js/three.min.js          three.js（MIT）
  favicon.ico / favicon-32.png / apple-touch-icon.png
scripts/sync-projects.mjs  从 GitHub 同步作品列表
.github/workflows/         Actions 定时同步
```

## 本地预览与部署

```bash
python3 -m http.server 8080
# 打开 http://127.0.0.1:8080/
```

纯静态站点，`main` 分支根目录直接由 GitHub Pages 发布，无需构建。

- 中文字体由思源宋体（Noto Serif SC）按页面用字子集化而来；正文里的中文超出子集时自动回退到系统黑体，不影响阅读
- 若大改文案并希望新增汉字也保持宋体，可用 `fontTools` 重新子集化后覆盖 `assets/fonts/wen-serif.woff2`
- 场景全部运行时生成（Three.js），搭建任务带进度条加载；WebGL 不可用时自动走静态降级
- 昼夜切换时场景光照、天空、远山、日月、字模与后处理约 1.5 秒平滑过渡，文字颜色即时切换
