---
name: Zen Ledger
colors:
  surface: '#f8f9fb'
  surface-dim: '#d9dadc'
  surface-bright: '#f8f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#edeef0'
  surface-container-high: '#e7e8ea'
  surface-container-highest: '#e1e2e4'
  on-surface: '#191c1e'
  on-surface-variant: '#3d4a41'
  inverse-surface: '#2e3132'
  inverse-on-surface: '#f0f1f3'
  outline: '#6d7a70'
  outline-variant: '#bccabf'
  surface-tint: '#006d44'
  primary: '#006a42'
  on-primary: '#ffffff'
  primary-container: '#008655'
  on-primary-container: '#f6fff6'
  inverse-primary: '#62dd9e'
  secondary: '#54615c'
  on-secondary: '#ffffff'
  secondary-container: '#d8e6df'
  on-secondary-container: '#5a6762'
  tertiary: '#a82f34'
  on-tertiary: '#ffffff'
  tertiary-container: '#ca484a'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#80fab9'
  primary-fixed-dim: '#62dd9e'
  on-primary-fixed: '#002111'
  on-primary-fixed-variant: '#005232'
  secondary-fixed: '#d8e6df'
  secondary-fixed-dim: '#bccac3'
  on-secondary-fixed: '#121e1a'
  on-secondary-fixed-variant: '#3d4945'
  tertiary-fixed: '#ffdad8'
  tertiary-fixed-dim: '#ffb3b0'
  on-tertiary-fixed: '#410006'
  on-tertiary-fixed-variant: '#8b1921'
  background: '#f8f9fb'
  on-background: '#191c1e'
  surface-variant: '#e1e2e4'
typography:
  display-hero:
    fontFamily: Plus Jakarta Sans
    fontSize: 34px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  display-hero-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Noto Sans
    fontSize: 17px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Noto Sans
    fontSize: 15px
    fontWeight: '500'
    lineHeight: 22px
  body-md:
    fontFamily: Noto Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Noto Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  currency-num:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 20px
  keypad-num:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '500'
    lineHeight: 28px
  label-sm:
    fontFamily: Noto Sans
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 0.75rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

This design system embodies a modern, lightweight personal fintech aesthetic tailored for everyday expense tracking. The brand atmosphere conveys clarity, effortless control, and financial peace of mind. By prioritizing calm breathing room over dense financial clutter, the interface transforms daily budgeting from a chore into an intuitive micro-habit.

The visual style blends soft minimalism with utilitarian speed. Generous whitespace, crisp surfaces, and tactile micro-interactions allow key figures to be understood in fractions of a second. High visual contrast in numbers balances with whisper-quiet UI scaffolds, eliminating cognitive fatigue during frequent daily entries.

## Colors

The palette establishes clear semantic meaning across bookkeeping states while keeping the canvas airy and quiet:

- **Primary Green (`#16A36A`)**: Serves as the anchor brand color, primary action color (such as the quick-add "记一笔" trigger), positive balance indicators, and income figures.
- **Secondary Light Green (`#E8F6EF`)**: Used for selected tag chips, highlighted card surfaces, active tab backgrounds, and low-pressure container fills.
- **Tertiary Expense Red (`#F06464`)**: Dedicated exclusively to financial outflows, expense badges, and alert thresholds. Calibrated to avoid harsh alarms while remaining unmistakable against white card surfaces.
- **Scaffold Background (`#F7F8FA`)**: Soft cool off-white that creates crisp separation against pure white cards without heavy borders.
- **Surface Pure White (`#FFFFFF`)**: Distinct elevated card surfaces holding metrics, lists, and keypad components.
- **Text & Borders**: High-contrast `#222222` for primary labels and balance headers; muted `#999999` for timestamps, metadata, and payment channel tags; whisper-thin `#EEEEEE` for structural dividers.

## Typography

Typography balances clean Chinese characters with legible, monospace-aligned tabular numerals for currencies. 

- **Numerical Hierarchy**: All monetary figures, account balances, and keypad values must enforce tabular figure styling (`font-variant-numeric: tabular-nums`) to preserve optical alignment in ledger rows.
- **Chinese Rendering**: Handled via Noto Sans alongside system defaults (`PingFang SC`, `system-ui`) to guarantee crisp legibility at small sizes (11px–14px).
- **Metric Emphasis**: Balance figures take visual priority using heavy weights (600/700) with slight negative tracking, drawing the eye directly to net health before itemized details.

## Layout & Spacing

The layout is built around mobile-first utility, optimized primarily for standard mobile viewports (~390px width):

- **Safe Zones & Margins**: A constant outer horizontal canvas margin of `1rem` (16px) establishes clear visual alignment, preventing visual crowding on edge-to-edge mobile screens.
- **Card Clumping**: Independent ledger days and analytic widgets reside within distinct, self-contained cards separated by `0.75rem` vertical spacing.
- **Internal Density**: Components utilize `0.75rem` to `1rem` internal padding to ensure touch targets remain comfortable (minimum 44x44pt) without sacrificing vertical screen efficiency.
- **Reflow Behavior**: On wider viewports (tablets or foldable unfolded screens), layout shifts to a centered 480px maximum-width containment column to preserve one-handed operational ergonomics.

## Elevation & Depth

Visual separation relies on light tonal layering complemented by subtle ambient diffusion:

- **Surface Level 0 (Canvas)**: Background tone `#F7F8FA`.
- **Surface Level 1 (Cards & Keypad Scaffold)**: Solid `#FFFFFF` surfaces layered with an ultra-light ambient drop shadow: `0 2px 8px rgba(0, 0, 0, 0.03)`. A crisp hairline perimeter border (`1px solid #EEEEEE`) ensures definition against the background under varying screen brightness levels.
- **Surface Level 2 (Floating Action & Modals)**: Bottom floating navigation bar and numeric recording sheets use `0 8px 24px rgba(0, 0, 0, 0.08)`, paired with a delicate top edge border to indicate layered separation.
- **Center Action Button ("记一笔")**: Elevated with a tinted brand shadow `0 4px 14px rgba(22, 163, 106, 0.35)` to naturally pull the thumb downward for fast transaction logging.

## Shapes

The design uses a refined rounded shape language (Level 2) that feels friendly, modern, and pocket-friendly:

- **Standard Cards**: 14px to 16px corner radius (`rounded-lg`), softening the interface while maintaining clean geometric rhythm in stacked feeds.
- **Category Badges & Avatar Rings**: Circular (`rounded-full`) or 12px squircle containers to cleanly enclose iconography.
- **Pill Elements**: Filter tabs, date pickers, and transaction type toggles (支出 / 收入 / 扁平转账) use full pill radiuses (`rounded-full`) for effortless touch affordance.
- **Keypad Buttons**: Subtly rounded 8px rectangular keys to maximize finger contact area while maintaining tactile key distinction.

## Components

### Bottom Navigation Bar & Action Button
- Fixed bottom dock featuring 4 primary tabs: **首页 (Home)**, **账单 (Ledger)**, **统计 (Analytics)**, **我的 (Profile)**.
- Center elevated button **"记一笔"**: Raised, circular or squircle container filled with `#16A36A`, featuring a bold white plus icon (`#FFFFFF`). Provides immediate tactile feedback (scale down to 0.94 on tap).

### Financial Summary Cards
- Header widget featuring a 3-column or stacked layout: **本月结余 (Net Balance)** in prominent 28px/34px typography, flanked by **收入 (Income)** in `#16A36A` and **支出 (Expense)** in `#F06464`.
- Subtle `#E8F6EF` background tint for the hero summary container or clean pure white with soft divider lines.

### Transaction List Rows
- Horizontal layout: Left-aligned 40px rounded category avatar badge (e.g., dining, groceries, transport) with soft muted background; middle column with transaction title (`#222222`, 15px) and timestamp / payment account (`#999999`, 12px); right-aligned tabular currency figure (`-¥38.50` in `#222222` or `#F06464`, `+¥12,000.00` in `#16A36A`).
- Rows separated by hairline `#EEEEEE` dividers inset to align with the text block.

### Category Grid & Quick Chips
- 4 to 5 column grid of circular icon items. Inactive states feature neutral gray icons on `#F7F8FA`; active state triggers a `#E8F6EF` background ring with `#16A36A` icon fill and title label.

### Custom Tactile Numeric Keypad
- Integrated bottom sheet keypad for high-speed single-hand input.
- Clear layout containing digits 0–9, decimal point, backspace/delete, date shortcut, and a full-height right-hand primary confirmation button ("完成" / "再记一笔").
- Active press state switches key background to `#F0F1F3`.

### Interactive Charts
- **Spending Trend Line**: Clean single-line path in `#16A36A` with soft gradient fill underneath (`rgba(22, 163, 106, 0.12)` down to transparent), dot indicators on peak dates.
- **Category Donut Breakdown**: Minimal multi-colored segmented ring using muted pastels anchored by `#16A36A` and `#F06464`, displaying central spending total.
- **Ranking Progress Bars**: Slim 6px rounded horizontal progress tracks showing top spending categories with percentage metrics.