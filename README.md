# 墨间 · WEN 的数字造物

WEN 的个人作品官网，以水墨古建筑壁纸为背景，搭配飘落枫叶、流动云雾与轻量视差动效；**没有音乐**。

在线访问：https://wen20070312.github.io/wen-ink-portfolio/

## 收录项目

1. **生命的年轮 · 生活照片墙** — [GitHub](https://github.com/wen20070312/cloud189-photo-wall) · [在线查看](https://wen20070312.github.io/cloud189-photo-wall/)（把本地照片收进散落 / 环形 / 堆叠 / 展览四种形态，支持手势拨动、捏合缩放、划动翻页、自动演示、纯净画面、一键发圈与一键清图；网页与安卓 App 双端可用，照片存本机 IndexedDB，仅本设备可见）
2. **墨间 · 本项目官网** — [GitHub](https://github.com/wen20070312/wen-ink-portfolio)（就是当前这个页面）
3. **2027 新年营地** — [GitHub](https://github.com/wen20070312/newyear-camp) · [在线体验](https://newyear-photo-wall.app.workbuddy.host/?sharecode=XNRXWUIYPZ)
4. **请假详情** — [GitHub](https://github.com/wen20070312/leave-detail) · [在线预览](https://wen20070312.github.io/leave-detail/)
5. **程府物语 · iOS** — [GitHub](https://github.com/wen20070312/ChengFuStory)（私有仓库，需登录与访问权限）
6. **我们的相册** — [GitHub](https://github.com/wen20070312/couple-album)

## 自动同步项目

`index.html` 的项目卡片由 `scripts/sync-projects.mjs` 根据 `projects.json` 与 GitHub 仓库实时状态生成，并配有 GitHub Actions 工作流 `.github/workflows/sync-projects.yml`（每 15 分钟检查一次，也可在 Actions 页手动触发）：

- **新增公开仓库** → 自动出现在项目列表最前面（标题、描述取仓库信息，有 Pages 时附在线链接）
- **删除仓库** → 自动从官网移除
- **修改介绍 / 标签 / 私有项目** → 编辑 `projects.json` 里对应仓库的字段，提交后即生效
- 同时自动更新首屏数量、区块标题、页脚小记与“核对日期”

本地手动执行（可选，需 Node 20）：

```bash
node scripts/sync-projects.mjs
```

## 页面说明

- 单文件静态页面：`index.html`
- 背景图、宣纸纹理与 favicon 已内嵌，不依赖本地资源路径
- 动态效果：Canvas 飘叶、CSS 流雾、鼠标视差、滚动显现
- 已适配 `prefers-reduced-motion`
- 字体通过 Fontsource CDN 加载，离线时回退到本地字体

## 部署

仓库已启用 GitHub Pages，从 `main` 分支根目录发布。
