import type { CodebookRecord, RnumRecord, SdfRecord, ValueLabel } from '@cohortlab/catalogue';
import { archiveToCompactRnum, compactToArchiveRnum, isArchiveRnum, isCompactRnum } from './rnum';

export async function* parseRnumLines(lines: AsyncIterable<string>): AsyncGenerator<RnumRecord> {
  let position = 0;
  const seen = new Set<string>();
  for await (const rawLine of lines) {
    const compactRnum = rawLine.trim().toUpperCase();
    if (!compactRnum) continue;
    if (!isCompactRnum(compactRnum)) {
      throw new Error(`Unexpected content in the NLSY79 reference-number list: ${rawLine}`);
    }
    if (seen.has(compactRnum)) throw new Error(`Duplicate NLSY79 RNUM: ${compactRnum}`);
    seen.add(compactRnum);
    yield { compactRnum, rnum: compactToArchiveRnum(compactRnum), position };
    position += 1;
  }
  if (position === 0) throw new Error('The NLSY79 reference-number list was empty.');
}

export async function* parseSdfLines(lines: AsyncIterable<string>): AsyncGenerator<SdfRecord> {
  let yearStart = -1;
  let descriptionStart = -1;
  let questionNameStart = -1;
  let headerFound = false;
  let count = 0;

  for await (const line of lines) {
    if (!headerFound) {
      if (line.includes('Number') && line.includes('Year') && line.includes('Variable Description') && line.includes('Question Name')) {
        yearStart = line.indexOf('Year');
        descriptionStart = line.indexOf('Variable Description');
        questionNameStart = line.indexOf('Question Name');
        if (yearStart < 1 || descriptionStart <= yearStart || questionNameStart <= descriptionStart) {
          throw new Error('The NLSY79 SDF header did not contain the expected fixed-width columns.');
        }
        headerFound = true;
      }
      continue;
    }

    const rnum = line.slice(0, yearStart).trim().toUpperCase();
    if (!rnum || /^-+$/.test(rnum)) continue;
    if (!isArchiveRnum(rnum)) throw new Error(`Invalid RNUM in the NLSY79 SDF: ${rnum}`);
    yield {
      rnum,
      year: line.slice(yearStart, descriptionStart).trim(),
      description: line.slice(descriptionStart, questionNameStart).trim(),
      questionName: line.slice(questionNameStart).trim(),
    };
    count += 1;
  }

  if (!headerFound) throw new Error('The NLSY79 SDF header was not found.');
  if (count === 0) throw new Error('The NLSY79 SDF contained no variable records.');
}

const codebookHeaderPattern = /^([A-Z]\d{5}\.\d{2})\s+\[([^\]]+)\]\s+Survey Year:\s*(\S.*)$/;
const separatorPattern = /^-{20,}\s*$/;
const valueLabelPattern = /^\s*([\d,]+)\s+(-?\d+(?:\.\d+)?(?:\s+TO\s+-?\d+(?:\.\d+)?)?)\s*:?\s+(.+?)\s*$/;

function variableType(lines: string[]): CodebookRecord['variableType'] {
  const line = lines.find((candidate) => /\b(PRIMARY|SECONDARY|TERTIARY) VARIABLE\b/.test(candidate));
  if (line?.includes('PRIMARY')) return 'primary';
  if (line?.includes('SECONDARY')) return 'secondary';
  if (line?.includes('TERTIARY')) return 'tertiary';
  return 'unknown';
}

function collectLabelledText(lines: string[], label: string): string {
  const index = lines.findIndex((line) => line.trimStart().startsWith(label));
  if (index < 0) return '';
  const values: string[] = [lines[index]?.trim().slice(label.length).trim() ?? ''];
  for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
    const candidate = lines[cursor]?.trim() ?? '';
    if (!candidate) break;
    if (/^[A-Z][A-Z ]+:/.test(candidate) || valueLabelPattern.test(candidate)) break;
    values.push(candidate);
  }
  return values.filter(Boolean).join(' ');
}

function parseValueLabels(lines: string[]): ValueLabel[] {
  const labels: ValueLabel[] = [];
  for (const line of lines) {
    const match = valueLabelPattern.exec(line);
    if (!match) continue;
    labels.push({
      count: Number((match[1] ?? '0').replaceAll(',', '')),
      value: match[2] ?? '',
      label: match[3] ?? '',
    });
  }
  return labels;
}

function parseCodebookBlock(lines: string[]): CodebookRecord | null {
  const headerIndex = lines.findIndex((line) => codebookHeaderPattern.test(line));
  if (headerIndex < 0) return null;
  const header = codebookHeaderPattern.exec(lines[headerIndex] ?? '');
  if (!header) return null;

  const rnum = header[1]?.toUpperCase() ?? '';
  if (!isArchiveRnum(rnum)) throw new Error(`Invalid RNUM in the NLSY79 CDB: ${rnum}`);
  const typeIndex = lines.findIndex((line) => /\b(PRIMARY|SECONDARY|TERTIARY) VARIABLE\b/.test(line));
  let title = '';
  let titleIndex = -1;
  for (let cursor = Math.max(headerIndex, typeIndex) + 1; cursor < lines.length; cursor += 1) {
    const candidate = lines[cursor]?.trim() ?? '';
    if (candidate) {
      title = candidate;
      titleIndex = cursor;
      break;
    }
  }

  const originalIndex = lines.findIndex((line) => line.trimStart().startsWith('ORIGINAL QUESTION NAME:'));
  const universeIndex = lines.findIndex((line) => line.trimStart().startsWith('UNIVERSE:'));
  const questionStart = originalIndex >= 0 ? originalIndex + 1 : titleIndex + 1;
  const questionEnd = universeIndex >= 0 ? universeIndex : lines.length;
  const questionText = lines
    .slice(questionStart, questionEnd)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('COMMENT:'))
    .join(' ');

  return {
    rnum,
    year: header[3]?.trim() ?? '',
    variableType: variableType(lines),
    title,
    originalQuestionName: collectLabelledText(lines, 'ORIGINAL QUESTION NAME:'),
    questionText,
    universeText: collectLabelledText(lines, 'UNIVERSE:'),
    valueLabels: parseValueLabels(lines),
    codebookText: lines.join('\n').trim(),
  };
}

export async function* parseCodebookLines(lines: AsyncIterable<string>): AsyncGenerator<CodebookRecord> {
  let block: string[] = [];
  let count = 0;

  const emit = (): CodebookRecord | null => {
    const record = parseCodebookBlock(block);
    block = [];
    return record;
  };

  for await (const line of lines) {
    if (separatorPattern.test(line)) {
      const record = emit();
      if (record) {
        count += 1;
        yield record;
      }
      continue;
    }
    block.push(line);
  }

  const finalRecord = emit();
  if (finalRecord) {
    count += 1;
    yield finalRecord;
  }
  if (count === 0) throw new Error('The NLSY79 CDB contained no variable records.');
}

export function assertMatchingRnumForms(compactRnum: string, archiveRnum: string): void {
  if (archiveToCompactRnum(archiveRnum) !== compactRnum) {
    throw new Error(`Mismatched NLSY79 RNUM forms: ${compactRnum} and ${archiveRnum}`);
  }
}
