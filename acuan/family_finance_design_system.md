---
name: "Family Finance"
description: "Design system for Family Finance Tracker inspired by modern clean fintech aesthetics with deep pine green accents, soft organic surfaces, and clear financial clarity."
---

## Overview

Family Finance Tracker is designed to provide family financial managers with clarity, trust, and effortless tracking of daily cash flow. The aesthetic combines clean modern fintech simplicity with the sophisticated organic warmth seen in modern banking apps: deep pine forest greens, crisp high-contrast metrics, pill badges, and soft tactile elevation. The interface is optimized for rapid daily logging and clear daily expense trends.

## Colors

The color palette centers on a deep, reassuring pine green primary (`#12372A`) paired with fresh emerald mint (`#4E9F3D` / `#2D6A4F`) for positive cash flows and accents, balanced by warm neutral surfaces (`#F8F9F8` to `#FFFFFF`) and crisp dark slate text (`#1A251E`).

- **Primary:** Deep pine green symbolizing financial foundation and stability.
- **Secondary / Accent:** Mint emerald for positive cash flow, growth badges, and subtle highlights.
- **Danger / Expense:** Coral crimson for expenses and budget alerts.

```yaml
colors:
  accent: "#2D6A4F"
  success: "#2E7D32"
  danger: "#D32F2F"
  warning: "#ED6C02"
  "neutral-bg": "#F6F8F6"
  light:
    primary: "#12372A"
    on-primary: "#FFFFFF"
    surface: "#F6F8F6"
    on-surface: "#1A201C"
  dark:
    primary: "#74C69D"
    on-primary: "#081C15"
    surface: "#0D1B14"
    on-surface: "#E8F0EC"
```

## Typography

The typography hierarchy uses **Wix Madefor Display** for bold, clean numbers, headlines, and card totals, alongside **Instrument Sans** for highly legible functional body copy, form fields, and transaction lists. Material Symbols Outlined is used for intuitive financial iconography.

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
  headline-sm:
    fontFamily: "Wix Madefor Display"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
```

## Layout & Spacing

Layout adheres to an 8px spacing grid tailored for both fluid mobile interfaces (with safe area insets and bottom action bar) and responsive card layouts.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 20px
```

## Elevation & Depth

Surfaces employ subtle ambient shadows with low opacity and slight green-slate tinting, alongside delicate 1px low-contrast borders (`#E5EAE7`) to delineate cards and metric groups without visual clutter. The primary balance card features deep forest green elevation with internal glow.

## Shapes

Shapes emphasize welcoming, organic rounded corners: pills for filter tags and quick action buttons (`rounded-full`), generous `20px` to `24px` radius for primary cards, and `12px` to `16px` for modal sheets and transaction item badges.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Micro-interactions feel snappy and physical. Tapping quick actions (Tambah Transaksi, Filter) triggers smooth scale presses, modal sheets slide up smoothly, and tab toggles animate with subtle pill shifts.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-in
```

## Voice & Content Strategy

The app speaks in clear, supportive Indonesian financial phrasing: "Pemasukan", "Pengeluaran", "Sisa Saldo", "Transaksi Terbaru", and "Ekspor Laporan". Currency is formatted reliably as standard Indonesian Rupiah (contoh: `Rp 12.450.000` atau `Rp 85.000`). Action buttons are direct and concise: "Tambah Transaksi", "Simpan", "Unduh Excel", "Filter".

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html`: `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html`: `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html`: `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html`: `modal-standard`, `modal-alert`, `modal-drawer`
