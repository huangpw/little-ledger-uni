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

微信开发者工具保存后会完整刷新模拟器，以规避 uni-app x 脚本热重载时的组件实例错误。如果已有本地配置覆盖了项目设置，请在「详情 → 本地设置」关闭「热重载」。切换后若出现模块加载错误，清除编译缓存再重新编译。

主页面：

- 首页 → 账单 / 统计 / 我的 / 记一笔。
- 我的 → 账户、分类、预算、数据导出、心愿、主题、提醒、隐私、关于。
- 心愿 → 商品详情、添加心愿、存入、转出。
- 个人资料 → 邮箱、密码相关界面；登录、注册、找回密码可独立打开。
- 成就 → 徽章、解锁弹层、海报。

业务样式尺寸使用偶数 `rpx`。页面内容外间距与卡片间距为 **24rpx**，顶部和底部安全区按设备尺寸计算。

完整路由对应见 [页面清单](docs/design/PAGES.md)。`_23`、`_24` 原稿是 200×200 插画资源，不是独立页面。

## 实现结构

- `pages/` 保留首页、账单、统计和「我的」四个主包入口。
- `pkg/` 下的 10 个业务分包承载其余 28 个页面，微信按需加载，各模块共用公共组件与账本状态。
- `pages.json` 注册主包和分包页面，`services/routes.uts` 维护应用内的跳转路径。
- `components/page-shell.uvue`：Cool UI 页面容器。
- `components/nav-bar.uvue`：统一顶部标题栏，默认 72rpx 内容高度，自动适配状态栏和占位。
- `pkg/record/index.uvue`：统一记账入口；`type=expense/income/transfer` 指定初始页签。
- `pkg/record/components/`：支出、收入、转账内容组件，页签切换保留各自草稿。
- `pkg/wish/components/wish-panel.uvue`：心愿清单和心愿卡片页共用的界面。
- `components/bill-list.uvue`：响应式账单列表与筛选。
- `services/ledger.uts`：本地账本、账户、心愿和持久化。
- `services/screen.uts`：页面行为、导航、预算、金额输入及操作校验。
- `static/design/`：本地设计图片、重绘 Logo、转换后的图表和两张插画。
- `static/fonts/`：Material Symbols 与 Plus Jakarta Sans 数字字体。
- `styles/fonts-weixin.css` 内嵌微信小程序使用的数字字体与图标字形。微信打包时通过 `manifest.json` 排除 `static/fonts/` 中的原始字体。新增图标后，运行 `python3 scripts/prepare-weixin-fonts.py` 重新生成（需安装 FontTools）。
- `docs/design/`：原始设计规范、HTML、页面清单与验证结果。

页面使用原生 `view / text / image / input / textarea`，没有嵌入 HTML 或 WebView。原始 HTML 仅作为样式与结构的转换依据保存在文档中。

## 数据和服务范围

「AI识图记账」入口位于「记一笔」的保存按钮下方，以及「我的 → 账本管理」。选择小票或账单截图后可以预览图片、核对字段并保存收支。`pkg/ai-record/recognize.uts` 中的 `receiptRecognitionUrl` 配置识别服务地址。服务接收名为 `file` 的 multipart 图片字段，可返回 `amount`、`kind`（`expense` 或 `income`）、`category`、`account`、`date`（`YYYY-MM-DD`）和 `note`。服务地址为空时，页面支持手工录入。

「AI识物添加」可从心愿清单搜索框旁的 AI 图标进入。`services/image-recognition.uts` 中的 `productRecognitionUrl` 用于配置商品识别服务。服务接收名为 `file` 的 multipart 图片字段，返回商品名称 `name`、人民币价格 `price` 和可选备注 `note`。服务地址为空时也可以手工填写并保存心愿。

已实现本机新增收支、账户内转账记录、按类型筛选、账单详情与删除、预算调整、心愿存入与转出记录、添加账户与心愿、设置表单保存及 CSV 导出。使用 `little-ledger.data.v1` 保存数据。清除应用数据会删除这些本地数据。

初始页面使用设计稿示例。原稿的月份汇总、近期账单笔数、部分账户余额彼此并不完全对应；月份汇总保留设计给出的期初累计额，新增或删除记录会继续更新汇总。此数据适合界面演示。

以下是待接入的外部能力，按钮会提示实际状态：短信和邮箱验证、登录注册接口、真实支付或银行资金划转、生物识别、系统通知计划、商品链接解析、应用商店更新与评分、原生海报保存、Excel `.xlsx` 导出。当前心愿存取只更新本地账本。隐私服务页可查阅服务条款和隐私政策。

## 验证

- HBuilderX Web 覆盖 32 个页面，账单详情以账单页内的弹窗呈现。
- HBuilderX Android：全部页面及 UTS 逻辑编译通过（含统一记账页）。
- HBuilderX iOS simulator 目标：全部页面编译通过，无页面 CSS 错误；尚未做模拟器或真机运行验收。
- 浏览器点击流程：记账键盘 → 保存 → 列表显示 → 刷新恢复、预算更新、心愿存入、账户跳转、登录方式切换。
- 截图检查：390px 移动视口；图片与字体均使用本地资源。

运行 `node scripts/verify-class-refs.cjs` 检查业务页面和组件的类名及偶数 `rpx` 尺寸。浏览器验证脚本依赖 Playwright 和 Chrome，默认连接 `http://localhost:5173`。

设计转换顺序为 `prepare-design.cjs` → `prepare-assets.py` → `generate-pages.cjs`。页面与组件草稿输出到 `scripts/design-data/generated/`，可从中选取需要的设计更新合入业务代码。中间数据 `scripts/design-data/` 不纳入 Git。
