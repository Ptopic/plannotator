/**
 * The Changes tree's files in the order it draws them (FileTree): the git-status groups (since-base sections), else
 * the kind groups when the change holds more than one kind, else the plain folder tree. Fork (CUSTOM-NAVIGATION.md):
 * Alt+← / Alt+→ step through this order, so they never skip a group the tree shows in between.
 */
import type { SinceBaseSections } from '@plannotator/shared/types';
import type { DiffFile } from '../types';
import { buildFileTree, getVisualFileOrder, type FileTreeNode } from './buildFileTree';
import { buildFileKindBlocks } from './fileKindTree';
import { buildFileStatusBlocks } from './fileStatusTree';

export type ChangesTreeGroupBy = 'none' | 'kind' | 'status';

export interface ChangesTreeOrderOptions {
  groupBy: ChangesTreeGroupBy;
  sinceBaseSections?: SinceBaseSections | null;
  stagedFiles: ReadonlySet<string>;
  generatedFiles?: ReadonlySet<string>;
  visiblePaths?: ReadonlySet<string>;
}

/** The nodes the Changes tree draws, its groups laid end to end in group order. */
export function changesTreeNodes(files: readonly DiffFile[], options: ChangesTreeOrderOptions): FileTreeNode[] {
  const { groupBy, sinceBaseSections, stagedFiles, generatedFiles, visiblePaths } = options;
  if (groupBy === 'status' && sinceBaseSections) {
    return buildFileStatusBlocks(files, sinceBaseSections, stagedFiles, visiblePaths).flatMap((block) => block.tree);
  }
  const kindBlocks = groupBy === 'kind' ? buildFileKindBlocks(files, generatedFiles, visiblePaths) : null;
  return kindBlocks ? kindBlocks.flatMap((block) => block.tree) : buildFileTree(files, visiblePaths);
}

/** File indexes in the order the Changes tree draws them. */
export function changesTreeFileOrder(files: readonly DiffFile[], options: ChangesTreeOrderOptions): number[] {
  return getVisualFileOrder(changesTreeNodes(files, options));
}
