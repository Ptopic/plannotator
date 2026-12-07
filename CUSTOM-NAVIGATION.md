# Petar's custom review keyboard navigation

Based on upstream **v0.29.22** (merged into `petar/custom`; first built on v0.27.12, commit 8328c72c0a).
The custom keys sit on top of upstream's own navigation; upstream's keys are unchanged.

| Key | Does | Upstream equivalent kept |
| --- | --- | --- |
| Alt+Down / Alt+Up | Next / previous change block (adjacent added/deleted lines, not a whole hunk), **wrapping** at either end. Single-file and All files views, full-file context included. | `N` / `Shift+N` (same walk, no wrap); `Alt+F5` / `Shift+Alt+F5` (crosses files) |
| ↑ / ↓ buttons + "N changes" / "Change i of n" | Bar above the diff (single file) and above All files; same as Alt+Up / Alt+Down. | none |
| Alt+Right / Alt+Left | Open next / previous file in file-tree order (folders first, `getVisualFileOrder`), wrapping; skips viewed files while "hide viewed" is on; respects the file filter. In All files it starts from the visible file. | none (`]` / `[` scroll All files, `J` / `K` move in the tree) |
| Alt+F (Option+F) | Alias for `V` (toggle viewed), incl. auto-collapse in All files. Matched by physical `KeyF`, since Option+F types `ƒ`. | `V` |

Text inputs, menus, listboxes, dialogs and edit sessions keep their keys. The file tree ignores modified arrows.
All keys are listed in Settings → Shortcuts (scope `review-custom-navigation`, sections File Navigation / File Actions).

**Windows:** upstream binds Alt+Left / Alt+Right to Go back / Go forward there, so the custom file keys are not bound on Windows (`platformBindings.windows: []`). macOS (Back = Ctrl+-) and Linux (Ctrl+Alt+-) have no clash.

## Where it lives

- `packages/ui/shortcuts/code-review/customNavigation.shortcuts.ts`: the shortcut scope (registered in `packages/review-editor/shortcuts.ts` → `reviewSettingsShortcutRegistry`). Kept out of `reviewEditorShortcuts` so the Inbox's review keys don't claim these keys.
- `packages/review-editor/utils/customNavigation.ts` (+ `.test.ts`): Alt+arrow / Alt+F matching, wrap, tree-order file stepping, change counting.
- `packages/review-editor/components/ChangeNavigation.tsx`: the count + ↑/↓ bar.
- `packages/review-editor/components/DiffViewer.tsx` and `AllFilesCodeView.tsx`: upstream's `jumpChange` takes a `wrap` flag; Alt+Up/Down and the bar call it. `AllFilesCodeView` shows the bar only with `showChangeNavigation` (set by `dock/panels/ReviewAllFilesDiffPanel.tsx`), so guides/Inbox/VS Code embeds are unchanged. Alt+F handled in its keydown next to `v`.
- `packages/review-editor/App.tsx`: Alt+Left/Right (`useReviewCustomNavigationShortcuts`, gated by `canHandleExplorerKey`) and Alt+F in the single-file `v` handler.
- `packages/review-editor/components/FileTree.tsx`: ignores Alt/Ctrl/Meta arrows.
- `packages/ui/shortcuts.explorer.test.ts`: the explorer clash test now compares bindings per OS.

## In the Inbox (PR / stack review pages, guided reviews)

The same keys work on a review in the Inbox (`#prs&stack=…&layer=…`), through `packages/inbox/guide/ReviewKeys.tsx`
(the Inbox's copy of the review app's keys, capture phase, `preventDefault`ed so the Inbox's own keys stand down):

- Alt+Down / Alt+Up: upstream's N / Shift+N walk (`reviewWalk.ts` `changeTarget`), wrapping via `edgeChange`.
- Alt+Right / Alt+Left: next / previous file shell in page order, which is the rail's tree order (`pulls/reviewFiles.ts`), wrapping (`wrapFileStep`). Files hidden from the page are skipped; the Inbox review has no "hide viewed" option.
- Alt+F (physical KeyF): clicks the active file's Viewed, like V; only where the review has Viewed ticks.
- Active only while a review is on screen and has the keys (`reviewKeysLive`: not in Details, a menu, a dialog, under a repository file); never while typing. Unlike the single keys, they still work with Single-key shortcuts off.
- Listed in the `?` shortcut map's Code review group (Alt+F on V's row).
- No change bar in the Inbox: the PR page draws one card per file, with no shared diff header.
- The Inbox binds no Alt+arrow or Alt+F keys of its own, so there is no clash. Tests: `DOM_TESTS=1 bun test --isolate packages/inbox/guide/reviewKeys.test.tsx`.

## Build (Bun 1.3.14)

    bun install --frozen-lockfile
    bun test packages/review-editor/utils/customNavigation.test.ts packages/review-editor/utils/changeNavigation.test.ts packages/ui/shortcuts.test.ts packages/ui/shortcuts.explorer.test.ts
    DOM_TESTS=1 bun test --isolate packages/review-editor/components/DiffViewer.changeNavigation.test.tsx packages/review-editor/components/AllFilesCodeView.changeNavigation.test.tsx
    bun run typecheck
    bun run build:viewer-pin
    bun run build:review
    bun run build:hook
    VERSION=$(jq -r .version package.json)
    bun build apps/hook/server/index.ts --compile --no-compile-autoload-dotenv --no-compile-autoload-bunfig \
      --no-compile-autoload-tsconfig --no-compile-autoload-package-json --target=bun-linux-x64-baseline \
      --define "__CLI_VERSION__=\"$VERSION\"" --define __PLANNOTATOR_RELEASE__=true --outfile plannotator-linux-x64

(The compile line mirrors `.github/workflows/release.yml`; use `--target=bun-darwin-arm64` for a Mac binary.)

## Deployment history (v0.27.12 era)

petarvps: `/home/petar/plannotator`, code service image `local/plannotator:0.27.12-navigation-5`; documents service stayed on the original 0.27.12. Rollback images navigation-1..4 and `compose.before-*.yaml` files are kept there. Never replace review data to upgrade binaries.
