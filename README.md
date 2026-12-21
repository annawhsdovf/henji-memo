# 痕迹备忘录

《痕迹备忘录：Z 世代大学生数字身后事》数据新闻期末作业 · 分工 C 网页

一句话：你留在网上的那一部分，在人走了以后会变成什么。全站 18 页，四幕，一张可以自己填的痕迹备忘录。

当前版本：v10（2026-12-14）—— 已同步组员完整文案与图表；P14 统一改为预设结果；P18 保管期限可填写并同步；全站正文收紧到纸面内，不再压页脚。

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
index.html          主站，单文件快照：18 页结构、样式、脚本、图表、图片都内联
shared/             早期外链版本备份，当前 index.html 已不再引用；保留用于回溯
使用说明.html        给组员的改稿说明（分工、每页归谁、红线）
视觉规范.html        配色、字号、材质、组件规范
.nojekyll           告诉 GitHub Pages 不要走 Jekyll 处理
```

## 怎么改

1. 文案：在 `index.html` 里搜 `data-page="N"`，只改对应 `<section>` 里的文字。**不要动** `data-page`、`data-sec`、`data-title`、`data-seal`、`data-memo` 和所有 `id`，导航、页码、备忘表、填写状态都靠它们。
2. 样式与交互：当前是单文件版，样式在 `<style>`、脚本在 `<script>` 里；不要用编辑器把整页重新导出，避免带回编辑器属性。
3. P14 只能写「预设结果 / 预设情形」，不能写成访谈结果；P18「保管期限」输入框必须保持可点、可填、可同步到右侧封存卡。
4. 改完从封面翻到最后一页，重点看正文有没有压到页脚、四张索引签高亮是否正常、P18 是否能填。
5. 不要引入外部字体、CDN、框架——整站零依赖、可离线，这是老师提示词里的技术基线。

## 怎么发布

纯静态站点，根目录就是 `index.html`，没有构建步骤。

- GitHub Pages：仓库 Settings → Pages → Source 选 `Deploy from a branch`，分支 `main`，目录 `/ (root)`。
- Netlify：新建站点时 Build command 留空，Publish directory 填 `.`（或者直接把本文件夹拖进 Netlify Drop）。
- 任何静态托管（Vercel、Cloudflare Pages、对象存储）同理。

改了 `main` 分支，GitHub Pages / Netlify 都会自动重新发布，一般一两分钟生效。

## 分工与署名

章亦颜 · 窦夏宜 · 常一然 · 杨高琪
指导老师 魏潇然 ｜ 数据新闻期末作业
