# 页面与原稿对应关系

33 个 HTML 页面均已转换为原生 `.uvue`；`_23` 和 `_24` 是 200×200 插画，作为本地图片资源使用。

| 原稿 | 页面 | 路由 |
| --- | --- | --- |
| _1 | 首页 | /pages/index/index |
| _2 | 账单详情 | /pages/ledger/detail |
| _3 | 新增收支分类 | /pages/category/edit |
| _4 | 隐私服务 | /pages/settings/privacy |
| _5 | 预算管理 | /pages/budget/index |
| _6 | 数据导出 | /pages/settings/export |
| _7 | 关于我们 | /pages/settings/about |
| _8 | 账单明细 | /pages/ledger/index |
| _9 | 绑定备用邮箱 | /pages/profile/email |
| _10 | 统计 | /pages/statistics/index |
| _11 | 我的账户 | /pages/account/index |
| _12 | 主题设置 | /pages/settings/theme |
| _13 | 收支分类 | /pages/category/index |
| _14 | 记账提醒 | /pages/settings/reminder |
| _15 | 成就徽章 | /pages/achievement/index |
| _16 | 解锁成就 | /pages/achievement/unlocked |
| _17 | 收入记账 | /pages/record/index?type=income |
| _18 | 账户转账 | /pages/record/index?type=transfer |
| _19 | 新增账户 | /pages/account/edit |
| _20 | 我的 | /pages/profile/index |
| _21 | 支出记账 | /pages/record/index?type=expense |
| _22 | 个人资料 | /pages/profile/edit |
| _25 | 成就海报 | /pages/achievement/poster |
| _26 | 搜索账单 | /pages/ledger/search |
| _27 | 心愿清单 | /pages/wish/list |
| _28 | 存入心愿金库 | /pages/wish/deposit |
| _29 | 添加心愿商品 | /pages/wish/edit |
| _30 | 心愿卡片 | /pages/wish/gallery |
| _31 | 心愿商品详情 | /pages/wish/detail |
| _32 | 金库转出 | /pages/wish/withdraw |
| _33 | 登录 | /pages/auth/login |
| _34 | 注册用户 | /pages/auth/register |
| _35 | 找回密码 | /pages/auth/reset |

## 原稿资源说明

两个原始 Logo 网址返回 HTML 而非图片，已使用本地矢量重绘 Logo 替代。其余商品、头像与插画均使用设计资源；图表由原始 SVG 转换为本地 PNG。

支出、收入、转账共享 `pages/record/index`，由 `type` 指定初始页签；内容分别位于 `components/ledger-record-*.uvue`。
