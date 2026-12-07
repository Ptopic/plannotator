import React, { useState } from 'react';
import { reviewChangeNavigationShortcuts, useShortcutScope } from '@plannotator/ui/shortcuts';
import { stepChange, type ChangeTarget } from '../utils/changeNavigation';

export function ChangeNavigation({ targets, enabled, onNavigate }: {
  targets: ChangeTarget[];
  enabled: boolean;
  onNavigate: (target: ChangeTarget) => void;
}) {
  const [selection, setSelection] = useState<{ targets: ChangeTarget[]; index: number } | null>(null);
  const index = selection?.targets === targets ? selection.index : -1;
  const navigate = (direction: 1 | -1) => {
    const next = stepChange(index, targets.length, direction);
    if (next < 0) return;
    setSelection({ targets, index: next });
    onNavigate(targets[next]);
  };
  const when = (event: KeyboardEvent) => {
    if (!enabled || !targets.length || event.defaultPrevented) return false;
    const element = (event.composedPath()[0] ?? event.target) as HTMLElement | null;
    return !element?.closest?.('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"], [role="listbox"], [role="textbox"], [data-history-owner="edit-session"]');
  };
  useShortcutScope({
    scope: reviewChangeNavigationShortcuts,
    handlers: {
      nextChange: { when, handle: () => navigate(1) },
      previousChange: { when, handle: () => navigate(-1) },
    },
  });
  return (
    <div className="flex shrink-0 items-center justify-end gap-2 border-b border-border bg-background px-3 py-1 text-xs" role="group" aria-label="Change navigation">
      <span className="text-muted-foreground" aria-live="polite">{targets.length ? (index < 0 ? `${targets.length} changes` : `Change ${index + 1} of ${targets.length}`) : 'No changes'}</span>
      <button type="button" className="rounded px-2 py-1 hover:bg-muted disabled:opacity-40" disabled={!enabled || !targets.length} title="Previous change (Alt+↑)" aria-label="Previous change" onClick={() => navigate(-1)}>↑</button>
      <button type="button" className="rounded px-2 py-1 hover:bg-muted disabled:opacity-40" disabled={!enabled || !targets.length} title="Next change (Alt+↓)" aria-label="Next change" onClick={() => navigate(1)}>↓</button>
    </div>
  );
}
