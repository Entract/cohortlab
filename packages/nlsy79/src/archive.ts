import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { basename } from 'node:path';
import { createInterface } from 'node:readline';
import yauzl, { type Entry, type ZipFile } from 'yauzl';
import type { ArchiveManifest, ArchiveManifestEntry } from '@cohortlab/catalogue';

const MAX_ENTRY_COUNT = 100;
const MAX_ENTRY_SIZE = 8 * 1024 * 1024 * 1024;
const MAX_TOTAL_SIZE = 20 * 1024 * 1024 * 1024;
const MAX_COMPRESSION_RATIO = 100;
const allowedCompressionMethods = new Set([0, 8]);
const metadataExtensions = new Set(['.nlsy79', '.sdf', '.cdb']);

export interface InspectedNlsy79Archive {
  archivePath: string;
  filename: string;
  release: string;
  sizeBytes: number;
  modifiedAtMs: number;
  manifest: ArchiveManifest;
}

export interface RawArchiveEntry extends ArchiveManifestEntry {
  encrypted?: boolean;
  symbolicLink?: boolean;
}

function openZip(archivePath: string): Promise<ZipFile> {
  return new Promise((resolve, reject) => {
    yauzl.open(
      archivePath,
      {
        autoClose: true,
        lazyEntries: true,
        decodeStrings: true,
        validateEntrySizes: true,
        strictFileNames: true,
      },
      (error, zipfile) => {
        if (error) reject(error);
        else if (!zipfile) reject(new Error('The ZIP archive could not be opened.'));
        else resolve(zipfile);
      },
    );
  });
}

function isUnsafeName(name: string): boolean {
  const normalised = name.replaceAll('\\', '/');
  return normalised.startsWith('/')
    || /^[A-Za-z]:\//.test(normalised)
    || normalised.split('/').some((segment) => segment === '..' || segment === '');
}

export function validateArchiveEntries(entries: RawArchiveEntry[]): void {
  if (entries.length === 0) throw new Error('The ZIP archive was empty.');
  if (entries.length > MAX_ENTRY_COUNT) {
    throw new Error(`The ZIP archive has ${entries.length} entries; the maximum is ${MAX_ENTRY_COUNT}.`);
  }

  const names = new Set<string>();
  let compressedTotal = 0;
  let uncompressedTotal = 0;
  for (const entry of entries) {
    if (isUnsafeName(entry.name)) throw new Error(`Unsafe ZIP entry path: ${entry.name}`);
    const comparableName = entry.name.toLowerCase();
    if (names.has(comparableName)) throw new Error(`Duplicate ZIP entry path: ${entry.name}`);
    names.add(comparableName);
    if (entry.encrypted) throw new Error(`Encrypted ZIP entries are not supported: ${entry.name}`);
    if (entry.symbolicLink) throw new Error(`Symbolic-link ZIP entries are not supported: ${entry.name}`);
    if (!allowedCompressionMethods.has(entry.compressionMethod)) {
      throw new Error(`Unsupported ZIP compression method ${entry.compressionMethod}: ${entry.name}`);
    }
    if (entry.uncompressedSize > MAX_ENTRY_SIZE) {
      throw new Error(`ZIP entry exceeds the 8 GiB safety limit: ${entry.name}`);
    }
    if (entry.compressedSize === 0 && entry.uncompressedSize > 0) {
      throw new Error(`ZIP entry has an implausible compressed size: ${entry.name}`);
    }
    const ratio = entry.compressedSize === 0 ? 0 : entry.uncompressedSize / entry.compressedSize;
    if (ratio > MAX_COMPRESSION_RATIO) {
      throw new Error(`ZIP entry exceeds the ${MAX_COMPRESSION_RATIO}:1 expansion limit: ${entry.name}`);
    }
    compressedTotal += entry.compressedSize;
    uncompressedTotal += entry.uncompressedSize;
  }
  if (uncompressedTotal > MAX_TOTAL_SIZE) throw new Error('The ZIP archive exceeds the 20 GiB expansion limit.');
  if (compressedTotal > 0 && uncompressedTotal / compressedTotal > MAX_COMPRESSION_RATIO) {
    throw new Error(`The ZIP archive exceeds the ${MAX_COMPRESSION_RATIO}:1 aggregate expansion limit.`);
  }
}

function isSymbolicLink(entry: Entry): boolean {
  const unixMode = (entry.externalFileAttributes >>> 16) & 0xffff;
  return (unixMode & 0o170000) === 0o120000;
}

async function listEntries(archivePath: string): Promise<RawArchiveEntry[]> {
  const zipfile = await openZip(archivePath);
  return new Promise((resolve, reject) => {
    const entries: RawArchiveEntry[] = [];
    zipfile.on('error', reject);
    zipfile.on('entry', (entry: Entry) => {
      entries.push({
        name: entry.fileName,
        compressedSize: entry.compressedSize,
        uncompressedSize: entry.uncompressedSize,
        compressionMethod: entry.compressionMethod,
        crc32: entry.crc32.toString(16).padStart(8, '0'),
        encrypted: (entry.generalPurposeBitFlag & 0x1) !== 0,
        symbolicLink: isSymbolicLink(entry),
      });
      zipfile.readEntry();
    });
    zipfile.on('end', () => resolve(entries));
    zipfile.readEntry();
  });
}

function oneEntry(entries: ArchiveManifestEntry[], extension: string): ArchiveManifestEntry {
  const matches = entries.filter((entry) => entry.name.toLowerCase().endsWith(extension));
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one ${extension} entry in the NLSY79 archive; found ${matches.length}.`);
  }
  return matches[0] as ArchiveManifestEntry;
}

export async function inspectNlsy79Archive(inputPath: string): Promise<InspectedNlsy79Archive> {
  const archivePath = await realpath(inputPath);
  const file = await stat(archivePath);
  if (!file.isFile()) throw new Error('The selected NLSY79 source is not a file.');
  const rawEntries = await listEntries(archivePath);
  validateArchiveEntries(rawEntries);
  const entries = rawEntries.map((entry) => ({
    name: entry.name,
    compressedSize: entry.compressedSize,
    uncompressedSize: entry.uncompressedSize,
    compressionMethod: entry.compressionMethod,
    crc32: entry.crc32,
  }));

  const rnum = oneEntry(entries, '.nlsy79');
  const sdf = oneEntry(entries, '.sdf');
  const cdb = oneEntry(entries, '.cdb');
  const csvEntries = entries.filter((entry) => entry.name.toLowerCase().endsWith('.csv'));
  const datEntries = entries.filter((entry) => entry.name.toLowerCase().endsWith('.dat'));
  const respondentCandidates = [...csvEntries, ...datEntries];
  if (respondentCandidates.length === 0) {
    throw new Error('The NLSY79 archive has no CSV or DAT respondent-data entry.');
  }
  const respondentData = csvEntries[0] ?? datEntries[0];
  if (!respondentData) throw new Error('The NLSY79 respondent-data entry could not be resolved.');

  const releaseMatch = /nlsy79_all_(\d{4}-\d{4})/i.exec(rnum.name);
  if (!releaseMatch?.[1]) throw new Error('The archive entries do not identify an NLSY79 release.');
  const release = releaseMatch[1];
  const requiredNames = new Set([rnum.name, sdf.name, cdb.name, respondentData.name]);
  const manifest: ArchiveManifest = {
    entryCount: entries.length,
    compressedSize: entries.reduce((sum, entry) => sum + entry.compressedSize, 0),
    uncompressedSize: entries.reduce((sum, entry) => sum + entry.uncompressedSize, 0),
    entries,
    requiredEntries: {
      rnum: rnum.name,
      sdf: sdf.name,
      cdb: cdb.name,
      respondentData: respondentData.name,
    },
    optionalEntries: entries.filter((entry) => !requiredNames.has(entry.name)).map((entry) => entry.name),
  };
  return {
    archivePath,
    filename: basename(archivePath),
    release,
    sizeBytes: file.size,
    modifiedAtMs: file.mtimeMs,
    manifest,
  };
}

export async function hashArchive(
  archivePath: string,
  onBytes?: (processedBytes: number) => void,
): Promise<string> {
  const hash = createHash('sha256');
  let processed = 0;
  for await (const chunk of createReadStream(archivePath)) {
    hash.update(chunk as Buffer);
    processed += (chunk as Buffer).length;
    onBytes?.(processed);
  }
  return hash.digest('hex');
}

function openEntryStream(archivePath: string, entryName: string): Promise<{ zipfile: ZipFile; stream: NodeJS.ReadableStream }> {
  return openZip(archivePath).then((zipfile) => new Promise((resolve, reject) => {
    const fail = (error: Error): void => {
      zipfile.close();
      reject(error);
    };
    zipfile.on('error', fail);
    zipfile.on('entry', (entry: Entry) => {
      if (entry.fileName !== entryName) {
        zipfile.readEntry();
        return;
      }
      zipfile.openReadStream(entry, (error, stream) => {
        if (error) fail(error);
        else if (!stream) fail(new Error(`ZIP entry could not be opened: ${entryName}`));
        else resolve({ zipfile, stream });
      });
    });
    zipfile.on('end', () => fail(new Error(`ZIP entry was not found: ${entryName}`)));
    zipfile.readEntry();
  }));
}

export async function* readMetadataEntryLines(
  archivePath: string,
  entryName: string,
): AsyncGenerator<string> {
  const extension = entryName.slice(entryName.lastIndexOf('.')).toLowerCase();
  if (!metadataExtensions.has(extension)) {
    throw new Error(`Respondent-data entries cannot be opened by the metadata reader: ${entryName}`);
  }
  const { zipfile, stream } = await openEntryStream(archivePath, entryName);
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  try {
    for await (const line of lines) yield line;
  } finally {
    lines.close();
    zipfile.close();
  }
}
