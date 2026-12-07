import React from 'react';
import { altKey } from '@plannotator/ui/utils/platform';

/**
 * Petar's fork (CUSTOM-NAVIGATION.md): the change count and ↑ / ↓ buttons above
 * a diff. The buttons do what Alt+↑ / Alt+↓ do (upstream's change walk, wrapping).
 */
export function ChangeNavigation({ count, current, enabled, onStep }: {
  /** Change blocks in view. */
  count: number;
  /** The change the last jump landed on (0-based), or null before any jump. */
  current: number | null;
  enabled: boolean;
  onStep: (direction: 'next' | 'prev') => void;
}) {
  const label = count === 0
    ? 'No changes'
    : current == null ? `${count} ${count === 1 ? 'change' : 'changes'}` : `Change ${current + 1} of ${count}`;
  const disabled = !enabled || count === 0;
  return (
    <div
      className="flex shrink-0 items-center justify-end gap-1 border-b border-border bg-background px-3 py-0.5 text-xs"
      role="group"
      aria-label="Change navigation"
      data-custom-change-navigation
    >
      <span className="mr-1 text-muted-foreground tabular-nums" aria-live="polite">{label}</span>
      <button
        type="button"
        className="rounded px-2 py-0.5 hover:bg-muted disabled:opacity-40"
        disabled={disabled}
        title={`Previous change (${altKey}↑)`}
        aria-label="Previous change"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onStep('prev')}
      >↑</button>
      <button
        type="button"
        className="rounded px-2 py-0.5 hover:bg-muted disabled:opacity-40"
        disabled={disabled}
        title={`Next change (${altKey}↓)`}
        aria-label="Next change"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onStep('next')}
      >↓</button>
    </div>
  );
}
