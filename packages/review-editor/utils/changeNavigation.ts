export interface ChangeTarget {
  filePath: string;
  lineNumber: number;
  side: 'additions' | 'deletions';
}

/** Consecutive additions/deletions form one change, even within a larger hunk. */
export function getChangeTargets(files: readonly { path: string; patch: string }[]): ChangeTarget[] {
  const targets: ChangeTarget[] = [];
  for (const file of files) {
    let oldLine = 0;
    let newLine = 0;
    let inHunk = false;
    let inChange = false;
    for (const line of file.patch.split('\n')) {
      const header = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
      if (header) {
        oldLine = Number(header[1]);
        newLine = Number(header[2]);
        inHunk = true;
        inChange = false;
      } else if (inHunk && (line[0] === '+' || line[0] === '-')) {
        if (!inChange) targets.push({
          filePath: file.path,
          lineNumber: line[0] === '+' ? newLine : oldLine,
          side: line[0] === '+' ? 'additions' : 'deletions',
        });
        inChange = true;
        if (line[0] === '+') newLine++;
        else oldLine++;
      } else if (inHunk && line[0] === ' ') {
        oldLine++;
        newLine++;
        inChange = false;
      } else if (line[0] !== '\\') {
        inHunk = false;
        inChange = false;
      }
    }
  }
  return targets;
}

export function stepChange(index: number, count: number, direction: 1 | -1): number {
  if (!count) return -1;
  if (index < 0) return direction === 1 ? 0 : count - 1;
  return (index + direction + count) % count;
}
