# 独立国家入口

本次更新基于 2026-12-16 的 main 提交 `0519c5624bbe307d31b3ffdf2dcf227505b4aa27`，独立分支为 country-routes-refresh。旧基线以来只新增/更新 reports、audio 和 daily-manifest.json，原网页文件无冲突；旧补丁仅应用网页及相关测试/说明文件，最新归档和索引完整保留。

印度网页中外文共用已确认的 27 家客户数组，标题及简介数量均从数组长度生成。其他国家名单保持基线原样。网页统一使用“最新日报”；更新日期、汇率性质及换算口径以实际已发布的每期日报为准，不声明固定生成时刻或统一实时汇率。

已知现状：用户报告今天存在 INDEX_TREE_MISMATCH。它是既有数据一致性问题，本次仅记录，不放宽校验、不改写索引或原稿，也不将该问题归因于国家路由。未执行 WMA 后台一致性校验或生产任务。

四个国家的静态入口分别是 `india/index.html`、`russia/index.html`、`brazil/index.html`、`uscn/index.html`。GitHub Pages 可以直接解析目录和目录下的 index.html，无需 SPA 回退、404 页面跳转或服务端重写。

各入口和原 `index.html`、`index-en.html` 共用 `assets/daily.css`、`assets/countries.js`、`assets/daily.js`。沿用现有页面样式、国家配置、文件名正则及 GitHub reports 目录读取接口。根目录和 index.html 默认印度，旧 index-en.html 默认印度外文版。

国家切换使用 History API；初始化和 popstate 都从 URL 解析国家。外文展示使用国家目录下的 `?lang=en`，语言切换保留国家。巴西外文仍为葡语、俄罗斯外文仍为俄语，美国对华合规仍展示原有中文稿。没有新增生产任务。

共享资源基址从脚本自身 URL 推导，不依赖当前国家目录，不硬编码部署主机。首页生成的所有阅读链接均指向站点根目录 viewer.html。快速切换时忽略旧请求结果，加载、空列表和失败状态不保留上一国家的阅读链接。

原站点 reports/ 没有目录索引，直接访问返回 404。首页与阅读器的“查看目录”链接改为 GitHub 原稿目录；每个具体的 reports/*.md 原稿地址继续保留。窄屏下语言开关与国家选择框分行，避免原有重叠。

阅读器保留原取文顺序、Markdown 解析、内嵌音频和旧 file/play 参数。返回首页进入对应国家。正文未附音频链接时，只读现有 daily-manifest.json 的 documents/audio 字段补充音频入口；明确 missing、未收录和索引获取失败分别显示对应状态，不推测不存在的文件名。播放器播放失败时可重新点击播放；无音频时不显示虚假播放器。

## 兼容范围

- reports/、audio/、daily-manifest.json 的路径、文件内容、schema 和命名保持不变。
- 原 viewer.html?file=…、?play=1、原稿及 MP3 链接继续有效。
- pages_base 仍为 https://songjen.github.io/india-pharma-report/ 。
- 未修改生产/阅读技能、仓库/分支/pages_base 配置、WMA Agent、定时任务或企微推送。
- 发布前先完成本地回归及数据保护核对，经授权后以普通合并/推送更新 main，再等待并验收 GitHub Pages 部署；不使用 force push。

## 本地复核

测试需要 Node.js 20+、已安装的 Google Chrome 和完整的 reports/audio 文件。在完整仓库中运行：

```text
npm ci
npm test
```

测试自行启动普通 HTTP 静态服务，挂载于 `/india-pharma-report/`，没有路由回退。默认从 Git HEAD 的文件列表构建可重复的 GitHub API 列表响应；正文、索引和 MP3 使用仓库真实文件，播放器需要实际取得 duration、进入播放并推进 currentTime。测试会临时把原稿中的生产 MP3 URL 映射为同名本地原始 MP3，避免请求生产音频。

可设置 TEST_LIVE_API=1 额外验证浏览器直接访问真实 GitHub API；此步骤依赖外部网络和 API 配额。TEST_LISTING、TEST_DATA_ROOT、TEST_MARKED 可用于稀疏检出的原始数据缓存，缓存必须与基线 Git blob 校验一致。本次交付的测试报告说明具体使用方式。

测试覆盖目录与 index.html 直达、刷新、中外文阅读、根入口、切换/复制链接/前进后退、语言保留、历史日期、真实 MP3 播放、缺失状态、旧资源、快速切换、空列表/503、移动端布局、资源 404 和 JS 错误。默认输出 `test-results/results.json` 与截图。
