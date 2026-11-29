# 小小记账 · Little Ledger

基于 **uni-app x + Cool Unix / Cool UI + UTS** 的移动端记账界面。按提供的 Stitch 设计资料还原 33 份页面设计（记账三种状态共用一个页面），保留浅绿主题、图标、数字字体、图表、卡片、键盘、表单与底部导航。

## 运行

1. 执行 `pnpm install`。
2. 用 HBuilderX 5.34 或更新版本打开本目录。
3. 选择「运行到浏览器」，或「运行到手机或模拟器」。首页为 `pages/index/index`。

CLI 示例（macOS）：

```sh
/Applications/HBuilderX.app/Contents/MacOS/cli launch web --project "$PWD" --browser Chrome
```

主页面：

- 首页 → 账单 / 统计 / 我的 / 记一笔。
- 我的 → 账户、分类、预算、数据导出、心愿、主题、提醒、隐私、关于。
- 心愿 → 商品详情、添加心愿、存入、转出。
- 个人资料 → 邮箱、密码相关界面；登录、注册、找回密码可独立打开。
- 成就 → 徽章、解锁弹层、海报。

页面内容外间距与卡片之间的间距统一为固定 **12px**，顶部和底部安全区单独计算。

完整路由对应见 [页面清单](docs/design/PAGES.md)。`_23`、`_24` 原稿是 200×200 插画资源，不是独立页面。

## 实现结构

- `pages/`：31 个原生 `.uvue` 页面，脚本使用 `lang="uts"`。
- `components/ledger-shell.uvue`：Cool UI 页面容器。
- `components/ledger-navbar.uvue`：统一顶部标题栏，默认 44px 内容高度，自动适配状态栏和占位。
- `pages/record/index.uvue`：统一记账入口；`type=expense/income/transfer` 指定初始页签。
- `components/ledger-record-*.uvue`：支出、收入、转账内容组件，页签切换保留各自草稿。
- `components/ledger-transactions.uvue`：响应式账单列表与筛选。
- `services/ledger.uts`：本地账本、账户、心愿和持久化。
- `services/screen.uts`：页面行为、导航、预算、金额输入及操作校验。
- `static/design/`：本地设计图片、重绘 Logo、转换后的图表和两张插画。
- `static/fonts/`：Material Symbols 与 Plus Jakarta Sans 数字字体。
- `docs/design/`：原始设计规范、HTML、页面清单与验证结果。

页面使用原生 `view / text / image / input / textarea`，没有嵌入 HTML 或 WebView。原始 HTML 仅作为样式与结构的转换依据保存在文档中。

## 数据和服务范围

已实现本机新增收支、账户内转账记录、按类型筛选、账单详情与删除、预算调整、心愿存入与转出记录、添加账户与心愿、设置表单保存及 CSV 导出。使用 `little-ledger.data.v1` 保存数据。清除应用数据或点击隐私页面的清除操作会删除这些本地数据。

初始页面使用设计稿示例。原稿的月份汇总、近期账单笔数、部分账户余额彼此并不完全对应；月份汇总保留设计给出的期初累计额，新增或删除记录会继续更新汇总。此数据适合界面演示。

以下是待接入的外部能力，按钮会提示实际状态：短信和邮箱验证、登录注册接口、真实支付或银行资金划转、生物识别、系统通知计划、商品链接解析、应用商店更新与评分、原生海报保存、Excel `.xlsx` 导出。当前心愿存取只更新本地账本。隐私页中的 AES、云备份等文字来自视觉原稿，不代表已实现对应安全能力。

## 验证

- HBuilderX Web：31 个路由覆盖 33 份界面设计，无 JavaScript 运行时错误。
- HBuilderX Android：全部页面及 UTS 逻辑编译通过（含统一记账页）。
- HBuilderX iOS simulator 目标：全部页面编译通过，无页面 CSS 错误；尚未做模拟器或真机运行验收。
- 浏览器点击流程：记账键盘 → 保存 → 列表显示 → 刷新恢复、预算更新、心愿存入、账户跳转、登录方式切换。
- 截图检查：390px 移动视口；图片与字体均使用本地资源。

验证脚本为 `scripts/verify-pages.cjs` 和 `scripts/smoke-flows.cjs`，依赖 Playwright + 已安装的 Chrome，默认连接 `http://localhost:5173`。设计转换脚本使用 `postcss`、`tailwindcss`、`sharp` 与 Playwright，执行顺序是 `prepare-design.cjs` → `prepare-assets.py` → `generate-pages.cjs`。中间数据 `scripts/design-data/` 不纳入 Git。
