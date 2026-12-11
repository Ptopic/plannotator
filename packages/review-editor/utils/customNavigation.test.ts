import { describe, expect, test } from 'bun:test';
import { countPatchChanges, customChangeJumpDirection, isViewedAliasKey, stepFileIndex, wrapChangeIndex } from './customNavigation';

const key = (init: Partial<KeyboardEvent>) => ({
  altKey: false, metaKey: false, ctrlKey: false, shiftKey: false, isComposing: false, defaultPrevented: false,
  key: '', code: '', composedPath: () => [], target: null, ...init,
}) as unknown as KeyboardEvent;

describe('custom navigation', () => {
  test('counts change blocks, not hunks, grouping replacement lines', () => {
    expect(countPatchChanges(['@@ -10,4 +10,4 @@\n context\n-old\n+new\n context\n+added\n'])).toBe(2);
    expect(countPatchChanges([
      '--- /dev/null\n+++ b/added\n@@ -0,0 +1 @@\n+hello\n\\ No newline at end of file',
      '@@ -1 +0,0 @@\n-bye\n@@ -20 +19,0 @@\n-last',
      'Binary files differ',
    ])).toBe(3);
  });

  test('wraps change jumps at either end', () => {
    expect(wrapChangeIndex(3, 'next')).toBe(0);
    expect(wrapChangeIndex(3, 'prev')).toBe(2);
    expect(wrapChangeIndex(0, 'next')).toBeNull();
  });

  test('Alt+Up / Alt+Down only, never with other modifiers or once taken', () => {
    expect(customChangeJumpDirection(key({ altKey: true, key: 'ArrowDown' }))).toBe('next');
    expect(customChangeJumpDirection(key({ altKey: true, key: 'ArrowUp' }))).toBe('prev');
    expect(customChangeJumpDirection(key({ key: 'ArrowDown' }))).toBeNull();
    expect(customChangeJumpDirection(key({ altKey: true, shiftKey: true, key: 'ArrowDown' }))).toBeNull();
    expect(customChangeJumpDirection(key({ altKey: true, metaKey: true, key: 'ArrowDown' }))).toBeNull();
    expect(customChangeJumpDirection(key({ altKey: true, key: 'ArrowDown', defaultPrevented: true }))).toBeNull();
  });

  test('Alt+F matches by physical key (macOS Option+F types ƒ)', () => {
    expect(isViewedAliasKey(key({ altKey: true, key: 'ƒ', code: 'KeyF' }))).toBe(true);
    expect(isViewedAliasKey(key({ altKey: true, key: 'f', code: 'KeyF' }))).toBe(true);
    expect(isViewedAliasKey(key({ key: 'f', code: 'KeyF' }))).toBe(false);
    expect(isViewedAliasKey(key({ altKey: true, key: 'F5', code: 'F5' }))).toBe(false);
    expect(isViewedAliasKey(key({ altKey: true, metaKey: true, key: 'f', code: 'KeyF' }))).toBe(false);
  });

  test('steps files in tree order, skipping, without wrapping', () => {
    const order = [2, 0, 1];
    expect(stepFileIndex(order, 2, 1)).toBe(0);
    expect(stepFileIndex(order, 0, -1)).toBe(2);
    // At either end there is nowhere to go: the key does nothing.
    expect(stepFileIndex(order, 1, 1)).toBeNull();
    expect(stepFileIndex(order, 2, -1)).toBeNull();
    expect(stepFileIndex(order, 2, 1, (index) => index === 0)).toBe(1);
    // The current file itself may be skipped (just marked viewed): position is kept.
    expect(stepFileIndex(order, 0, 1, (index) => index === 0)).toBe(1);
    // Every file after the current one is skipped: nothing, rather than wrapping to an earlier one.
    expect(stepFileIndex(order, 2, 1, (index) => index !== 2)).toBeNull();
    expect(stepFileIndex(order, 1, -1, (index) => index !== 1)).toBeNull();
    // A current file outside the order starts from the matching end.
    expect(stepFileIndex(order, 9, 1)).toBe(2);
    expect(stepFileIndex(order, 9, -1)).toBe(1);
    expect(stepFileIndex(order, 0, 1, () => true)).toBeNull();
    expect(stepFileIndex([], 0, 1)).toBeNull();
  });
});
