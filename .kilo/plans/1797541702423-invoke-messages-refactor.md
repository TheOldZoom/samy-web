# Refactor Invoke Messages to Match Welcome/Leave Builder

## Goal
Make the invoke messages editor use the same simpler UI as the welcome & leave embed builder:
- Select dropdown for message format (Text, Embed) - **remove CV2**
- Collapsible "More embed fields" section
- Remove template selector
- Remove Components V2 kind
- Remove script preview/copy section
- Keep Discord preview panel

## Changes

### 1. Update `src/lib/builder-script.ts`
- Remove "Components V2" template from `templates` array
- Remove `cv2Examples` export if unused

### 2. Update `src/components/dashboard-invoke-messages.tsx`
- Replace `InvokeBuilder` with simpler `VisualFields` approach (like `dashboard-messages.tsx`)
- Use `Select` for format: "Text" | "Embed" only
- Use `Collapsible` for advanced embed fields (author, footer, images, color)
- Remove:
  - Template selector
  - Tabs (Visual/Script)
  - Script preview/copy section
  - CV2 editor
  - Message kinds ToggleGroup
- Keep:
  - Discord preview panel
  - Real-time validation
  - Send test DM button (invoke-specific)

### 3. Simplify `InvokeMessageForm`
- Single fieldset with format selector + visual fields
- Channel selector removed (not needed for invoke)
- Test DM button stays

## Validation
- Build passes (`npm run build`)
- Invoke messages page works for all message types (DM + command responses)
- Preview shows correct Discord rendering
- Test DM sends correctly