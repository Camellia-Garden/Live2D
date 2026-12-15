# 博客 Live2D 看板娘

## 博客接入与更新

**截至 2026-12-15**，[博客](https://camelliagarden.top/) 已通过 [companion-loader.js](https://camelliagarden.top/companion-loader.js) 延迟加载小狐仙。线上固定使用提交 `72dbaf99361728888fe1060bad70ed4bd62d7abf`，尚未启用自动跟随。

要跟随 Live2D 仓库更新，在博客公共模板中将原有加载器标签替换为下行并发布一次。

```html
<script src="companion-loader.js" data-widget-src="https://cdn.jsdelivr.net/gh/Camellia-Garden/Live2D@main/production/widget/fox-spirit.js"></script>
```

此后只要保持路径和接口兼容，每次在本仓库重新构建并把 `production/widget/fox-spirit.js` 推送到 `main` 即可。[jsDelivr 的分支缓存周期为 12 小时](https://github.com/jsdelivr/jsdelivr#caching)，缓存更新后重新加载页面可见新版。发布核对与回退步骤见 [交接报告](HANDOFF.md)。

其他网站若没有该加载器，可直接在公共模板的 `</body>` 前、路由容器外添加以下固定版本脚本。两种方式只选一种，均无需复制模型。

```html
<script async src="https://cdn.jsdelivr.net/gh/Camellia-Garden/Live2D@72dbaf99361728888fe1060bad70ed4bd62d7abf/production/widget/fox-spirit.js"></script>
```

## 小狐仙

默认在左下角展示半身。画布左侧留 32 像素，窗口宽度不超过 660 像素时留 12 像素。点脸眨单眼，轻点耳朵会吃惊。靠近角色可见收起按钮，点小花恢复。文章链接和按钮仍可点击。

脚本监听博客的 `body.night-mode`，从「庭院小管家」切换到「暖灯小狐」时沿用同一实例和动作进度。也支持 `html.dark` 及 html 或 body 的 `data-theme="dark"` 或 `"night"`。

以下属性由直接加载 `fox-spirit.js` 的 script 标签读取。博客现有加载器只读取 `data-widget-src`，不会转发这些属性。

| 属性 | 默认值 | 用途 |
| --- | --- | --- |
| `data-gap` / `data-mobile-gap` | 32 / 12 | 画布距侧边的像素数，调大即可往里移 |
| `data-width` / `data-mobile-width` | 270 / 136 | 画布宽度上限，手机宽度填 0 可隐藏 |
| `data-side` | left | 改成 right 可移到右下角 |
| `data-theme` | 自动 | 用 day 或 night 固定衣装 |
| `data-fps` / `data-z-index` | 30 / 80 | 帧率上限及层叠顺序 |

组件使用 WebGL。脚本内含 Cubism Core、MOC3、纹理和动作，未压缩约 5.37 MiB。使用内容安全策略的网站需允许脚本来源、WebAssembly 和组件样式。Core 的版权声明保留在脚本中，使用条款见 [Live2D 许可说明](production/preview/vendor/LICENSE-Cubism-Core.md)。

## 当前进度

头部转向、瞳孔、眉嘴、垂耳、定仙游扑翅与微光、系带回摆和全身联动由网页组件配合模型网格呈现。单独使用 v06 的 MOC3 只能显示已有绑定支持的动作。导出动作尚未在独立 Viewer 验证。

- 小狐仙参考方向：娇小、毛茸茸，天真调皮、依恋又认真管家，体现养女儿般的照料与陪伴感。
- **昼夜切换只换衣服、装饰及其配色**：同一模型的25个共用网格保持不变，5个庭院衣装与7个暖灯衣装网格反向显隐。本地检查7个动作时刻的共用顶点/透明度变化为0，其他参数及动作时间不重置。当前使用瞬时端点切换，未验收半透明渐变。
- **庭院款外观已定稿**：朱砂红宽袖外衣、象牙白交领内衫与花裙、深红系带和红色布鞋，以 `fox-courtyard-red-white-approved-v1.png` 为准；旧杏色/青绿图保留为历史。
- **暖灯款外观已定稿**：暖桃粉毛领披风、奶油白毛边、象牙白内搭、深红系带与鞋子、少量香槟金刺绣；以 `fox-courtyard-warm-peach-comparison-v1.png` 右侧为准，旧暖灯三视图仅作结构参考。
- 头部绿色蝴蝶是**定仙游**。打瞌睡时随点头轻扑两下，带出短暂微光。
- 参考图本地目录：`assets-local/selected-outfits/2026-12-11/`，未上传；来源、文件说明和历史选择见 HANDOFF。其他服装探索稿未采纳，当前不扩展衣装或角色候选。
- v06 原生模型为 Cubism 5.3 格式，1024×1536 画布、37 个制作网格、单张 2048 纹理。基础动作包含左右眼独立开合、呼吸、头身 Z 轴轻摆和小幅尾摆。眼球、嘴型、耳饰与物理的原生绑定仍待制作。
- 详细进度、验证记录和下一步见 [HANDOFF.md](HANDOFF.md)；后续协作规则见 [AGENTS.md](AGENTS.md)。

## 参考项目

- 网页看板娘参考：[stevenjoezhang/live2d-widget](https://github.com/stevenjoezhang/live2d-widget)
- 当前项目仓库：[Camellia-Garden/Live2D](https://github.com/Camellia-Garden/Live2D)

已在[参考项目演示页](https://live2d-widget.pages.dev/demo/demo.html)移动鼠标观察四向跟随。本地预览使用官方 Cubism Core 与小狐仙专用 WebGL 渲染代码，未引入参考项目的代码或模型。

## 下一步

1. 精修领口、尾根及拆分边缘；完全闭眼已使用独立线条，半闭眼仍有压缩感，需要自然眼睑与独立虹膜。
2. 根据互动预览反馈调整节奏，再把眼球、头部转向、耳朵和定仙游等效果逐项做进 Cubism 工程，避免与网页效果重复叠加。
3. 在已接入的博客上复核不同设备上的文字遮挡和加载速度。

## 运行说明

仓库包含[可编辑 Cubism 工程 v06](production/model/FoxSpirit_v06_public.cmo3)、[分层 PSD v10](production/psd/FoxSpirit_v10.psd) 和[运行模型与动作](production/model/export/)。两份可编辑文件均已排除隐藏参考图，访客加载组件时无需下载它们。

双击 Windows 下的 `production/preview/Start-Preview.cmd`，或在仓库根目录执行以下命令。需要 Node.js。

```sh
node production/scripts/build-widget.cjs
node production/preview/serve.cjs
```

打开[一行引入示例](http://127.0.0.1:18741/widget/demo.html)或[动作检查器](http://127.0.0.1:18741/?view=half)。首次构建从已提交的组件读取内置 Core 供本地预览使用。修改 `production/widget/mount.js`、`production/preview/` 下的共用渲染代码或 `production/model/export/` 后重跑构建。修改动作生成脚本后，先运行 `node production/scripts/make-idle-motion.cjs` 重新生成曲线。

安装 Playwright 和 Edge 后可用 `node production/scripts/check-widget.cjs` 检查本地示例和博客页面。追加脚本 URL 可直接验证远程组件。博客测试只在本机浏览器里替换响应内容。
