import { describe, expect, test } from 'bun:test';
import { getChangeTargets, stepChange } from './changeNavigation';

describe('change navigation', () => {
  test('separates changes within one hunk, grouping replacement lines', () => {
    expect(getChangeTargets([{ path: 'a.ts', patch: '@@ -10,4 +10,4 @@\n context\n-old\n+new\n context\n+added\n' }])).toEqual([
      { filePath: 'a.ts', lineNumber: 11, side: 'deletions' },
      { filePath: 'a.ts', lineNumber: 13, side: 'additions' },
    ]);
  });
  test('handles added/deleted files, separate hunks and no-newline markers', () => {
    expect(getChangeTargets([
      { path: 'added', patch: '--- /dev/null\n+++ b/added\n@@ -0,0 +1 @@\n+hello\n\\ No newline at end of file' },
      { path: 'deleted', patch: '@@ -1 +0,0 @@\n-bye\n@@ -20 +19,0 @@\n-last' },
      { path: 'binary', patch: 'Binary files differ' },
    ])).toEqual([
      { filePath: 'added', lineNumber: 1, side: 'additions' },
      { filePath: 'deleted', lineNumber: 1, side: 'deletions' },
      { filePath: 'deleted', lineNumber: 20, side: 'deletions' },
    ]);
  });
  test('wraps both directions and handles empty and initial selection', () => {
    expect(stepChange(-1, 3, 1)).toBe(0);
    expect(stepChange(-1, 3, -1)).toBe(2);
    expect(stepChange(2, 3, 1)).toBe(0);
    expect(stepChange(0, 3, -1)).toBe(2);
    expect(stepChange(-1, 0, 1)).toBe(-1);
  });
});
