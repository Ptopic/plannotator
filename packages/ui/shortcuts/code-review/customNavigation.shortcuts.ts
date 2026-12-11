import { defineShortcutScope } from '../core';
import { createShortcutScopeHook } from '../runtime';

/**
 * Petar's fork (CUSTOM-NAVIGATION.md): Alt/Option keys layered on upstream's
 * review navigation. Kept in a scope of its own so the Inbox's review keys
 * (which read `reviewEditorShortcuts`) do not claim them.
 *
 * - Alt+↑ / Alt+↓ step through change blocks like upstream's N / Shift+N, but wrap.
 * - Alt+← / Alt+→ open the previous / next file in file-tree order; no wrap.
 *   On Windows upstream's Go back / Go forward own Alt+← / Alt+→, so these are
 *   not bound there.
 * - Alt+F (Option+F, matched by the physical F key) is an alias for V.
 */
export const reviewCustomNavigationShortcuts = defineShortcutScope({
  id: 'review-custom-navigation',
  title: 'Custom Navigation',
  shortcuts: {
    nextChange: {
      description: 'Next change (wraps)',
      bindings: ['Alt+ArrowDown'],
      section: 'File Navigation',
      hint: 'Like N, but past the last change it wraps to the first. Also the ↓ button above the diff.',
      preventDefault: true,
      displayOrder: 70,
    },
    previousChange: {
      description: 'Previous change (wraps)',
      bindings: ['Alt+ArrowUp'],
      section: 'File Navigation',
      hint: 'Like Shift+N, but before the first change it wraps to the last. Also the ↑ button above the diff.',
      preventDefault: true,
      displayOrder: 80,
    },
    nextFile: {
      description: 'Open next file',
      bindings: ['Alt+ArrowRight'],
      platformBindings: { windows: [] },
      section: 'File Navigation',
      hint: 'File-tree order, files only; stops at the last file (no wrap). Skips viewed files while they are hidden. In All files it starts from the visible file.',
      preventDefault: true,
      displayOrder: 90,
    },
    previousFile: {
      description: 'Open previous file',
      bindings: ['Alt+ArrowLeft'],
      platformBindings: { windows: [] },
      section: 'File Navigation',
      hint: 'File-tree order, files only; stops at the first file (no wrap).',
      preventDefault: true,
      displayOrder: 100,
    },
    toggleViewed: {
      description: 'Toggle file viewed (alias for V)',
      bindings: ['Alt+F'],
      section: 'File Actions',
      hint: 'Option+F on macOS. Same as V, including the auto-collapse in All files.',
      displayOrder: 15,
    },
  },
});

export const useReviewCustomNavigationShortcuts = createShortcutScopeHook(reviewCustomNavigationShortcuts);
