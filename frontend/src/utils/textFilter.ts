import type { IgnoreModeId } from '../types/index';

export function shouldIgnoreLine(lineIndex: number, modeId: IgnoreModeId): boolean {
  const lineNumber = lineIndex + 1;
  if (modeId === 'odd') return lineNumber % 2 === 1;
  if (modeId === 'even') return lineNumber % 2 === 0;
  return false;
}

export function getFilteredText(text: string, modeId: IgnoreModeId): string {
  if (modeId === 'none') return text;
  return text
    .split(/\r?\n/)
    .filter((_, index) => !shouldIgnoreLine(index, modeId))
    .join('\n');
}
