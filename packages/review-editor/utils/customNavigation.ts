/**
 * Petar's fork (CUSTOM-NAVIGATION.md): helpers for the Alt/Option review keys
 * in `@plannotator/ui/shortcuts/code-review/customNavigation.shortcuts.ts`.
 * Upstream's change walk (`changeNavigation.ts`, N / Shift+N) does the
 * scrolling; these only add the Alt keys, change wrapping and file stepping.
 */
import { isTypingOrigin } from './changeNavigation';

const OVERLAY_OWNERS = '[role="dialog"], [role="menu"], [role="listbox"], [role="textbox"], [data-history-owner="edit-session"]';

function eventOrigin(event: KeyboardEvent): HTMLElement | null {
  return (event.composedPath?.()[0] ?? event.target) as HTMLElement | null;
}

/** True when a menu, dialog, listbox or edit session holds the key (they keep their own arrows). */
export function isOverlayOrigin(event: KeyboardEvent): boolean {
  const origin = eventOrigin(event);
  if (origin && typeof origin.closest === 'function' && origin.closest(OVERLAY_OWNERS)) return true;
  const active = (typeof document !== 'undefined' ? document.activeElement : null) as HTMLElement | null;
  return !!active && typeof active.closest === 'function' && !!active.closest(OVERLAY_OWNERS);
}

/** Alt+↓ next, Alt+↑ previous; never with Mod/Ctrl/Shift, while typing or once another handler took the key. */
export function customChangeJumpDirection(event: KeyboardEvent): 'next' | 'prev' | null {
  if (event.defaultPrevented || event.isComposing) return null;
  if (!event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return null;
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return null;
  if (isTypingOrigin(event) || isOverlayOrigin(event)) return null;
  return event.key === 'ArrowDown' ? 'next' : 'prev';
}

/**
 * Alt+F / Option+F: the alias for V. Matched by the physical key too, since
 * Option+F types `ƒ` on macOS.
 */
export function isViewedAliasKey(event: KeyboardEvent): boolean {
  if (!event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return false;
  return event.code === 'KeyF' || event.key.toLowerCase() === 'f';
}

/** The change a wrapped jump lands on: the first going forward, the last going back. */
export function wrapChangeIndex(count: number, direction: 'next' | 'prev'): number | null {
  if (count <= 0) return null;
  return direction === 'next' ? 0 : count - 1;
}

/**
 * The file index Alt+← / Alt+→ opens: the next (or previous) entry of `order`
 * (file-tree order) after `current`, skipping indexes `skip` rejects. No wrap:
 * null past the last (or before the first) file that qualifies, so the key does
 * nothing there. `current` outside `order` starts from the matching end.
 */
export function stepFileIndex(
  order: readonly number[],
  current: number,
  direction: 1 | -1,
  skip: (index: number) => boolean = () => false,
): number | null {
  let position = order.indexOf(current);
  if (position < 0) position = direction === 1 ? -1 : order.length;
  for (position += direction; position >= 0 && position < order.length; position += direction) {
    const index = order[position]!;
    if (!skip(index)) return index;
  }
  return null;
}

/** Counts change blocks (runs of adjacent `+` / `-` lines) in unified patches, for the toolbar label. */
export function countPatchChanges(patches: readonly string[]): number {
  let count = 0;
  for (const patch of patches) {
    let inHunk = false;
    let inChange = false;
    for (const line of patch.split('\n')) {
      if (line.startsWith('@@')) {
        inHunk = true;
        inChange = false;
      } else if (inHunk && (line[0] === '+' || line[0] === '-')) {
        if (!inChange) count++;
        inChange = true;
      } else if (inHunk && line[0] === ' ') {
        inChange = false;
      } else if (line[0] !== '\\') {
        inHunk = false;
        inChange = false;
      }
    }
  }
  return count;
}
