# Petar VPS custom change navigation

Based on upstream v0.27.12. Custom code-review build adds Alt+Down / Alt+Up and toolbar buttons with change count. A change is one adjacent block of added/deleted lines, not a whole context hunk. Both single-file and all-files views support full-file context; navigation wraps. Text inputs retain their keys. Git status and tree navigation ignore modified arrows.

Build (Bun 1.3.14):

    bun install --frozen-lockfile
    bun test packages/review-editor/utils/changeNavigation.test.ts packages/ui/shortcuts.test.ts
    bun run build:review
    bun run build:hook
    bun build apps/hook/server/index.ts --compile --target=bun-linux-x64 --outfile plannotator-custom

20 focused tests pass. Production UI builds pass. Broad review-editor tsc reports existing errors outside this change (including Pierre SelectedLineRange compatibility and App annotation types); no claim of a clean whole-project typecheck.

Browser QA: synthetic 1000-line file with replacements at lines 10, 500, 990. Full-file split view, buttons and Alt arrows tested in single-file and all-files panels, previous/next wrapping verified. A late file-load can reposition the view; navigate after the file has loaded.

Deployment: /home/petar/plannotator on petarvps; code service image local/plannotator:0.27.12-navigation-4. Documents service stays on original0.27.12. Persistence/auth/tunnel unchanged. Original binary retained at bin/plannotator-0.27.12-original and original compose at compose.before-navigation.yaml. Rollback code image to local/plannotator:0.27.12 and recreate only code service. Never replace review data to upgrade binaries.

File navigation update: Alt+Left / Alt+Right open the previous / next file and wrap at either end. In All files, navigation starts from the visible file and opens the destination in the single-file panel. Inputs and active dialogs/composers retain keyboard control. Shortcuts are listed in Settings. Verified against the deployed backend review in-browser: next, previous, and wrap in both directions. 20 focused tests and review/hook/compiled Linux builds pass. Previous image navigation-1 remains available; compose.before-file-navigation.yaml records its configuration.

Viewed shortcut update: Alt+F (Option+F on macOS) aliases V in single-file and all-files views, including existing auto-collapse behavior. Uses physical KeyF for macOS Option-generated characters; ignores typing targets and overlays. Verified mark/unmark in both live surfaces, restoring the original viewed state. 20 focused tests and all production builds passed. Rollback image navigation-2; compose.before-viewed-shortcut.yaml.

Tree-order correction: Alt+Left/Right reuse buildFileTree + getVisualFileOrder, matching the navigator folder-first traversal instead of raw git diff order. Wraps and skips viewed files when hidden, keeping position even after the active file is marked viewed. User primarily uses Tree view. Live QA verified all-articles/actions.ts → article/__tests__/archivePrompt.e2e.test.ts → article/[slug]/page.tsx and reverse. 36 focused tests and production builds passed. Rollback image navigation-3; compose.before-tree-navigation.yaml.
