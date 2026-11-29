# Ledger 公共组件

## ledger-tabbar

底部五项导航：所有项使用相同高度、图标容器与文字样式，避免中间按钮上浮被父容器裁切。组件放在 `ledger-shell` 外，与其并列，底部自动保留安全区。

```vue
<template>
  <ledger-shell><!-- 页面内容 --></ledger-shell>
  <ledger-tabbar active="home" />
</template>
<script setup lang="uts">
import LedgerShell from '@/components/ledger-shell.uvue';
import LedgerTabbar from '@/components/ledger-tabbar.uvue';
</script>
```

`active` 支持 `home`、`ledger`、`record`、`statistics`、`profile`。组件内部复用 `openScreen` 处理跳转，当前项重复点击不会重新加载。页面内容底部需预留导航高度（64px 加底部安全区）；四个主页面已有底部留白。

## 记账内容组件

`pages/record/index.uvue` 统一提供标题栏和支出、收入、转账页签，以下组件仅负责各自的表单、系统金额输入框和保存逻辑：

- `ledger-record-expense.uvue`：支出。
- `ledger-record-income.uvue`：收入。
- `ledger-record-transfer.uvue`：账户转账。

通过 `v-show` 切换，保留每个页签的金额、分类、账户和备注草稿，不增加页面栈。初始页签通过 `/pages/record/index?type=expense`（或 `income`、`transfer`）指定。

## ledger-navbar

统一顶部标题栏。`height` 默认 **44px**，不包含顶部状态栏安全区。默认固定在顶部并生成等高占位，页面不需要额外设置 `padding-top`。

```vue
<ledger-navbar
  title="首页"
  show-search
  avatar="/static/design/asset-c443370500d6.jpg"
  @search="openSearch"
/>

<ledger-navbar title="我的账户" show-back :show-logo="false" />

<ledger-navbar title="自定义标题" :height="48">
  <template #right><!-- 右侧操作 --></template>
</ledger-navbar>
```

- `title`：标题；`height`：内容高度，单位 px。
- `fixed`、`placeholder`、`safe-area-top`：默认均为 `true`。
- `show-logo`：默认 `true`；`show-back`、`show-search`：默认 `false`。
- `avatar`：头像地址；`back-icon`：返回图标字符。
- `auto-back`：默认 `true`，点击返回自动退回；自定义返回行为时设置 `:auto-back="false"` 并监听 `back`。
- 事件：`back`、`search`、`avatar`。
- 插槽：`left` 替代返回与 Logo 区域，默认插槽替代标题，`right` 替代右侧操作。

## 页面间距

页面内容区的四周外间距为固定 `12px`；并列或纵向相邻卡片之间同样为 `12px`。顶部标题栏、底部导航和安全区由各自组件管理。卡片内部的表单、图标、文字间距维持原有布局。

`spacing-policy.json` 声明页面内容容器及卡片组，`spacing.cjs` 统一应用 12px。设计重新生成时会自动应用此规则，记账内容组件也使用同一规则。

记账金额使用 `input type="digit"` 调用系统输入法，自定义键盘卡片已注释保留。输入法完成键收起键盘，使用表单底部的保存按钮提交；金额校验保留两位小数。
