import { describe, expect, it } from 'vitest';
import {
  archiveToCompactRnum,
  compactToArchiveRnum,
  parseCodebookLines,
  parseRnumLines,
  parseSdfLines,
  validateArchiveEntries,
} from '@cohortlab/nlsy79';

async function* lines(value: string): AsyncGenerator<string> {
  for (const line of value.replaceAll('\r', '').split('\n')) yield line;
}

async function collect<T>(records: AsyncIterable<T>): Promise<T[]> {
  const result: T[] = [];
  for await (const record of records) result.push(record);
  return result;
}

describe('NLSY79 metadata parsers', () => {
  it('normalises compact and archive RNUM forms', () => {
    expect(compactToArchiveRnum('R0774600')).toBe('R07746.00');
    expect(archiveToCompactRnum('R07746.00')).toBe('R0774600');
  });

  it('parses an ordered RNUM list and rejects duplicates', async () => {
    await expect(collect(parseRnumLines(lines('A0003000\nR0774600\n')))).resolves.toEqual([
      { compactRnum: 'A0003000', rnum: 'A00030.00', position: 0 },
      { compactRnum: 'R0774600', rnum: 'R07746.00', position: 1 },
    ]);
    await expect(collect(parseRnumLines(lines('R0774600\nR0774600')))).rejects.toThrow(
      'Duplicate NLSY79 RNUM',
    );
  });

  it('parses the fixed-width SDF columns', async () => {
    const header = `${'Number'.padEnd(11)}${'Year'.padEnd(8)}${'Variable Description'.padEnd(60)}Question Name`;
    const row = `${'R07746.00'.padEnd(11)}${'1982'.padEnd(8)}${'CONTRACEPTION METHOD - PILL'.padEnd(60)}Q9-65~000001`;
    await expect(collect(parseSdfLines(lines(`Reference\n${header}\n${'-'.repeat(100)}\n${row}`)))).resolves.toEqual([
      {
        rnum: 'R07746.00',
        year: '1982',
        description: 'CONTRACEPTION METHOD - PILL',
        questionName: 'Q9-65~000001',
      },
    ]);
  });

  it('parses question, universe, value labels and provenance fields from CDB blocks', async () => {
    const codebook = `R07746.00    [Q9-65~000001]                 Survey Year: 1982
  PRIMARY VARIABLE

             CONTRACEPTION METHOD - PILL

ORIGINAL QUESTION NAME: S11D4021

SEE R(7744.) CURRENTLY USING PILL

UNIVERSE: R is female; is not currently pregnant

    3619       3 PILL
  -------
    3619

Refusal(-1)           59
--------------------------------------------------------------------------------`;
    const records = await collect(parseCodebookLines(lines(codebook)));
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      rnum: 'R07746.00',
      year: '1982',
      variableType: 'primary',
      title: 'CONTRACEPTION METHOD - PILL',
      originalQuestionName: 'S11D4021',
      questionText: 'SEE R(7744.) CURRENTLY USING PILL',
      universeText: 'R is female; is not currently pregnant',
      valueLabels: [{ count: 3619, value: '3', label: 'PILL' }],
    });
  });
});

describe('ZIP manifest safety policy', () => {
  const safeEntries = [
    { name: 'nlsy79_all_1979-2022.NLSY79', compressedSize: 100, uncompressedSize: 200, compressionMethod: 8, crc32: '00000001' },
    { name: 'nlsy79_all_1979-2022.sdf', compressedSize: 100, uncompressedSize: 300, compressionMethod: 8, crc32: '00000002' },
  ];

  it('accepts bounded ordinary entries', () => {
    expect(() => validateArchiveEntries(safeEntries)).not.toThrow();
  });

  it('rejects traversal, encryption, unsupported compression and zip-bomb ratios', () => {
    expect(() => validateArchiveEntries([{ ...safeEntries[0]!, name: '../escape.sdf' }])).toThrow('Unsafe ZIP entry');
    expect(() => validateArchiveEntries([{ ...safeEntries[0]!, encrypted: true }])).toThrow('Encrypted ZIP');
    expect(() => validateArchiveEntries([{ ...safeEntries[0]!, compressionMethod: 99 }])).toThrow('Unsupported ZIP');
    expect(() => validateArchiveEntries([{ ...safeEntries[0]!, compressedSize: 1, uncompressedSize: 101 }])).toThrow('expansion limit');
  });
});
