# Metronome AGENTS.md

- 規格、不變量與 Non-goals 維護於 `docs/FEATURES.md`；修改功能前先查閱，完成後同步更新。
- 建置與靜態檢查：`pnpm check && pnpm build`

## 專案專屬約定

- **shadcn/ui 底層為 `@base-ui/react`（非 Radix）**：勿使用 `asChild`、`onInteractOutside` 等 Radix API，請比照 `src/components/ui/` 既有寫法。

## UI 視覺驗收

- 優先以 **`390×844` 直向手機視口** 檢查：
  - 主畫面維持單屏 `h-dvh`，無垂直或水平捲動溢出。
  - 頂部列標題置中、三格狀態列對齊不破版。
  - `BottomSheet` 與浮動音量面板可正常開關（含 light-dismiss 與 Esc）。
