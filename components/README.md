# Ledger 公共组件

## tab-bar

底部五项导航：所有项使用相同高度、图标容器与文字样式，避免中间按钮上浮被父容器裁切。组件放在 `page-shell` 外，与其并列，底部自动保留安全区。

```vue
<template>
  <page-shell><!-- 页面内容 --></page-shell>
  <tab-bar active="home" />
</template>
<script setup lang="uts">
import PageShell from '@/components/page-shell.uvue';
import TabBar from '@/components/tab-bar.uvue';
</script>
```

`active` 支持 `home`、`ledger`、`record`、`statistics`、`profile`。组件内部复用 `openScreen` 处理跳转，当前项重复点击不会重新加载。页面内容底部需预留导航高度（124rpx 加底部安全区）；四个主页面已有底部留白。

## 记账内容组件

`pkg/record/index.uvue` 提供标题栏和支出、收入、转账页签。各表单组件位于 `pkg/record/components/`，负责系统金额输入和保存。

- `expense-form.uvue`：支出。
- `income-form.uvue`：收入。
- `transfer-form.uvue`：账户转账。

通过 `v-show` 切换，保留每个页签的金额、分类、账户和备注草稿，不增加页面栈。初始页签通过 `/pkg/record/index?type=expense`（或 `income`、`transfer`）指定。

三个表单共用 `amount-input` 和 `save-btn`。收入与转账共用 `amount-card` 和 `detail-row`。

## 心愿与表单组件

- `pkg/wish/components/wish-panel.uvue` 提供心愿清单和心愿卡片两个路由共用的内容。通过 `screen` 指定路由对应的本地存储键。
- `wish-progress` 用于金库总进度和各心愿卡片的进度。
- `app-check` 和 `app-switch` 通过 `v-model` 接收并更新表单状态。

## nav-bar

统一顶部标题栏。`height` 默认 **72rpx**，不包含顶部状态栏安全区。微信小程序会为胶囊保留所需高度。默认固定在顶部并生成等高占位，页面不需要额外设置 `padding-top`。

```vue
<nav-bar
  title="首页"
  show-search
  avatar="/static/design/asset-c443370500d6.jpg"
  @search="openSearch"
/>

<nav-bar title="我的账户" show-back :show-logo="false" />

<nav-bar title="我的" show-search show-settings @search="openSearch" @settings="openSettings" />
```

- `title`：标题；`height`：内容高度，单位 rpx。
- `fixed`、`placeholder`、`safe-area-top`：默认均为 `true`。
- `show-logo`：默认 `true`；`show-back`、`show-search`、`show-settings`：默认 `false`。
- `avatar`：头像地址，点击进入「个人资料」，在个人资料页仅展示头像。`back-icon`：返回图标字符。
- `auto-back`：默认 `true`，点击返回自动退回；自定义返回行为时设置 `:auto-back="false"` 并监听 `back`。
- 事件：`back`、`search`、`settings`、`avatar`。
- 插槽：`left` 替代返回与 Logo 区域，默认插槽替代标题，`right` 替代右侧操作。右侧使用 `nav-action` 统一点击区域和间距，支持图标、图片和文字。

## 页面间距

页面内容区的四周外间距为`24rpx`；并列或纵向相邻卡片之间同样为 `24rpx`。顶部标题栏、底部导航和安全区由各自组件管理。卡片内部的表单、图标、文字间距维持原有布局。

`spacing-policy.json` 保存设计稿的间距规则及对应的业务类名。转换脚本用设计节点生成草稿，`verify-spacing.cjs` 用业务类名验证 Web 端的 24rpx 间距。

记账金额使用 `input type="digit"` 调用系统输入法。完成键收起键盘，表单底部的保存按钮提交记录，金额支持两位小数。
