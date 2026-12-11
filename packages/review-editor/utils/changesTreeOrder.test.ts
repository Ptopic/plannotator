import { describe, expect, test } from 'bun:test';
import type { SinceBaseSections } from '@plannotator/shared/types';
import type { DiffFile } from '../types';
import { changesTreeFileOrder } from './changesTreeOrder';

const file = (path: string): DiffFile => ({ path, patch: '', additions: 1, deletions: 0, status: 'modified' });
const paths = (files: DiffFile[], order: number[]) => order.map((index) => files[index]!.path);
const NONE = new Set<string>();

// Fork (CUSTOM-NAVIGATION.md): the order Alt+→ / Alt+← walk is the Changes tree's, groups included.
describe('changesTreeFileOrder', () => {
  const files = [file('README.md'), file('src/utils/math.ts'), file('docs/guide.md'), file('src/components/forms/Input.tsx'), file('src/components/Button.tsx')];

  test('kind grouping: every Code file before the Docs, each group folders first', () => {
    expect(paths(files, changesTreeFileOrder(files, { groupBy: 'kind', stagedFiles: NONE }))).toEqual([
      'src/components/forms/Input.tsx',
      'src/components/Button.tsx',
      'src/utils/math.ts',
      'docs/guide.md',
      'README.md',
    ]);
  });

  test('no grouping: one folder tree, folders first', () => {
    expect(paths(files, changesTreeFileOrder(files, { groupBy: 'none', stagedFiles: NONE }))).toEqual([
      'docs/guide.md',
      'src/components/forms/Input.tsx',
      'src/components/Button.tsx',
      'src/utils/math.ts',
      'README.md',
    ]);
  });

  test('git status grouping follows the status groups, and only with since-base sections', () => {
    const sections: SinceBaseSections = {
      base: 'origin/main',
      mergeBase: 'abc',
      files: { 'README.md': { group: 'changes', staged: false }, 'src/utils/math.ts': { group: 'changes', staged: true } },
    };
    const staged = new Set(['src/utils/math.ts']);
    const grouped = paths(files, changesTreeFileOrder(files, { groupBy: 'status', sinceBaseSections: sections, stagedFiles: staged }));
    // Committed files, then Staged (math.ts), then Unstaged (README.md).
    expect(grouped.indexOf('src/utils/math.ts')).toBeLessThan(grouped.indexOf('README.md'));
    expect(grouped.indexOf('docs/guide.md')).toBeLessThan(grouped.indexOf('src/utils/math.ts'));
    expect(paths(files, changesTreeFileOrder(files, { groupBy: 'status', sinceBaseSections: null, stagedFiles: staged }))).toEqual(
      paths(files, changesTreeFileOrder(files, { groupBy: 'none', stagedFiles: staged })),
    );
  });

  test('a filter leaves out the files it hides', () => {
    const visible = new Set(['README.md', 'src/utils/math.ts']);
    expect(paths(files, changesTreeFileOrder(files, { groupBy: 'kind', stagedFiles: NONE, visiblePaths: visible }))).toEqual(['src/utils/math.ts', 'README.md']);
  });
});
