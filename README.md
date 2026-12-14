# 痕迹备忘录

《痕迹备忘录：Z 世代大学生数字身后事》数据新闻期末作业 · 分工 C 网页

一句话：你留在网上的那一部分，在人走了以后会变成什么。全站 18 页，四幕，一张可以自己填的痕迹备忘录。

## 在线看

- 正式链接（GitHub Pages）：<https://annawhsdovf.github.io/henji-memo/>
- 仓库地址：<https://github.com/annawhsdovf/henji-memo>
- 本地看：双击 `index.html` 即可，不需要装任何东西，也不需要联网。

## 怎么翻

- 点纸面任意位置 / 右下角 →：下一页
- 右下角 ←：上一页
- 右侧四张大标签：直接跳到对应那一幕。第一幕的标签在封面右侧，拆封之后才出现
- 封面上的五件小物（铜尺、回形针盒、印章、皮筋、便签）和档案袋都能点

## 目录

```
index.html          主站，全部 18 页的结构和文案都在这里
shared/
  base.css          纸张材质、四张大标签、桌面道具的基础样式
  layout.css        舞台缩放、书页、翻页条、三张幕扉
  p01.css           封面
  p02.css           七家平台对照表
  p1415.css         封存页等后半部分页面
  app.js            翻页、跳幕、缩放、盖章状态（状态存在 sessionStorage）
使用说明.html        给组员的改稿说明（分工、每页归谁、红线）
视觉规范.html        配色、字号、材质、组件规范
.nojekyll           告诉 GitHub Pages 不要走 Jekyll 处理
```

## 怎么改

1. 文案：直接改 `index.html` 里对应 `<section class="pg" data-page="N">` 里的文字。**不要动** `data-page`、`data-sec`、`data-title`、`data-seal`、`data-memo` 这几个属性，导航、页码、备忘表都靠它们。
2. 样式：在 `shared/` 对应文件里改。
3. 改完把 `index.html` 里所有 `?v=9` 改成 `?v=10`（防浏览器用旧缓存），双击 `index.html` 从封面点到最后一页过一遍。
4. 不要引入外部字体、CDN、框架——整站零依赖、可离线，这是老师提示词里的技术基线。

## 怎么发布

纯静态站点，根目录就是 `index.html`，没有构建步骤。

- GitHub Pages：仓库 Settings → Pages → Source 选 `Deploy from a branch`，分支 `main`，目录 `/ (root)`。
- Netlify：新建站点时 Build command 留空，Publish directory 填 `.`（或者直接把本文件夹拖进 Netlify Drop）。
- 任何静态托管（Vercel、Cloudflare Pages、对象存储）同理。

改了 `main` 分支，GitHub Pages / Netlify 都会自动重新发布，一般一两分钟生效。

## 分工与署名

章亦颜 · 窦夏宜 · 常一然 · 杨高琪
指导老师 魏潇然 ｜ 数据新闻期末作业
