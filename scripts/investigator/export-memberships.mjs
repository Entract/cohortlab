#!/usr/bin/env node

import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, rename, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { createGzip } from "node:zlib";
import {
  DEFAULT_STUDY,
  DEFAULT_SUBSTUDY_ID,
  InvestigatorClient,
  compactToArchiveRnum,
  deriveMemberships,
  readJsonIfPresent,
  sha256File,
  validateHierarchy,
  writeJsonAtomic,
} from "./lib.mjs";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, "../..");

function usage() {
  return `Usage: node scripts/investigator/export-memberships.mjs [options]

Options:
  --hierarchy <path>    Source hierarchy JSON
  --output-dir <path>   Published metadata directory
  --cache-dir <path>    Resumable page cache (must remain outside Git)
  --probe-node <id>     Validate one direct node request, then exit
  --delay-ms <number>   Minimum delay between requests (default: 750)
  --jitter-ms <number>  Additional random delay (default: 250)
  --max-retries <n>     Retry count for session/transient failures (default: 5)
  --help                Show this message
`;
}

function parseNonNegativeInteger(name, value) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`${name} must be a non-negative integer`);
  }
  return parsed;
}

function parseArguments(argv) {
  const options = {
    hierarchy: join(repositoryRoot, "data/metadata/nlsy79/investigator/hierarchy.json"),
    outputDir: join(repositoryRoot, "data/metadata/nlsy79/investigator"),
    cacheDir: join(repositoryRoot, "data/cache/investigator-memberships"),
    delayMs: 750,
    jitterMs: 250,
    maxRetries: 5,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help") return { ...options, help: true };
    if (!argument.startsWith("--")) throw new Error(`Unexpected argument: ${argument}`);
    const [rawName, inlineValue] = argument.split("=", 2);
    const name = rawName.slice(2);
    const value = inlineValue ?? argv[++index];
    if (value === undefined || value.startsWith("--")) throw new Error(`Missing value for --${name}`);

    if (name === "hierarchy") options.hierarchy = resolve(value);
    else if (name === "output-dir") options.outputDir = resolve(value);
    else if (name === "cache-dir") options.cacheDir = resolve(value);
    else if (name === "probe-node") options.probeNode = value;
    else if (name === "delay-ms") options.delayMs = parseNonNegativeInteger(name, value);
    else if (name === "jitter-ms") options.jitterMs = parseNonNegativeInteger(name, value);
    else if (name === "max-retries") options.maxRetries = parseNonNegativeInteger(name, value);
    else throw new Error(`Unknown option: --${name}`);
  }

  return options;
}

function checkpointPath(cacheDir, nodeId) {
  return join(cacheDir, "leaves", `${nodeId}.json`);
}

function flattenCheckpointPages(checkpoint) {
  return checkpoint.pages.flatMap((page) => page.rnums);
}

async function recoverDirectMembership({ client, node, cacheDir, hierarchySha256 }) {
  const path = checkpointPath(cacheDir, node.id);
  let checkpoint = await readJsonIfPresent(path);
  const reusable = checkpoint?.schemaVersion === 1 &&
    checkpoint.nodeId === node.id &&
    checkpoint.expectedCount === node.expectedCount &&
    checkpoint.hierarchySha256 === hierarchySha256 &&
    Array.isArray(checkpoint.pages);

  if (!reusable) {
    checkpoint = {
      schemaVersion: 1,
      nodeId: node.id,
      label: node.label,
      expectedCount: node.expectedCount,
      hierarchySha256,
      reportedCount: null,
      pages: [],
      complete: false,
      startedAt: new Date().toISOString(),
    };
  }

  const cachedRnums = new Set(flattenCheckpointPages(checkpoint));
  if (checkpoint.complete &&
      checkpoint.reportedCount === node.expectedCount &&
      cachedRnums.size === node.expectedCount) {
    return { rnums: [...cachedRnums].sort(), source: "cache", pageCount: checkpoint.pages.length };
  }

  const reportedCount = await client.countForNode(node.id);
  checkpoint.reportedCount = reportedCount;
  checkpoint.lastCheckedAt = new Date().toISOString();
  await writeJsonAtomic(path, checkpoint);
  if (reportedCount !== node.expectedCount) {
    throw new Error(
      `Node ${node.id} count mismatch before retrieval: label=${node.expectedCount}, Investigator=${reportedCount}`,
    );
  }

  const rnums = new Set(flattenCheckpointPages(checkpoint));
  while (rnums.size < reportedCount) {
    const pageNumber = checkpoint.pages.length + 1;
    const pageRnums = await client.pageForNode(node.id, pageNumber);
    if (pageRnums.length === 0) {
      throw new Error(`Node ${node.id} page ${pageNumber} was empty at ${rnums.size}/${reportedCount}`);
    }
    const previousSize = rnums.size;
    for (const rnum of pageRnums) rnums.add(rnum);
    if (rnums.size === previousSize) {
      throw new Error(`Node ${node.id} page ${pageNumber} repeated earlier results`);
    }
    if (rnums.size > reportedCount) {
      throw new Error(`Node ${node.id} returned more unique RNUMs than its reported count`);
    }

    checkpoint.pages.push({
      page: pageNumber,
      rnums: [...new Set(pageRnums)].sort(),
      retrievedAt: new Date().toISOString(),
    });
    await writeJsonAtomic(path, checkpoint);
  }

  checkpoint.complete = true;
  checkpoint.completedAt = new Date().toISOString();
  await writeJsonAtomic(path, checkpoint);
  return { rnums: [...rnums].sort(), source: "network", pageCount: checkpoint.pages.length };
}

async function writeCompressedMemberships(path, hierarchy, memberships) {
  await mkdir(dirname(path), { recursive: true });
  const temporaryPath = `${path}.${process.pid}.tmp`;
  const gzip = createGzip({ level: 9, mtime: 0 });
  const destination = createWriteStream(temporaryPath, { flags: "wx" });
  const completion = pipeline(gzip, destination);
  const uncompressedHash = createHash("sha256");
  let uncompressedBytes = 0;
  let edgeCount = 0;

  for (const node of hierarchy.nodes) {
    const provenance = hierarchy.children.get(node.id).length === 0
      ? "investigator-direct"
      : "investigator-descendant-union";
    const rnums = [...memberships.get(node.id)].sort();
    for (const rnum of rnums) {
      const line = `${JSON.stringify({
        nodeId: node.id,
        rnum,
        archiveRnum: compactToArchiveRnum(rnum),
        membershipProvenance: provenance,
      })}\n`;
      uncompressedHash.update(line);
      uncompressedBytes += Buffer.byteLength(line);
      edgeCount += 1;
      if (!gzip.write(line)) await new Promise((resolveDrain) => gzip.once("drain", resolveDrain));
    }
  }
  gzip.end();
  await completion;
  await rename(temporaryPath, path);

  return {
    edgeCount,
    uncompressedBytes,
    uncompressedSha256: uncompressedHash.digest("hex"),
    compressedBytes: (await stat(path)).size,
    compressedSha256: await sha256File(path),
  };
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usage());
    return;
  }

  const hierarchyBytes = await readFile(options.hierarchy);
  const hierarchySha256 = createHash("sha256").update(hierarchyBytes).digest("hex");
  const hierarchy = validateHierarchy(JSON.parse(hierarchyBytes.toString("utf8")));
  console.log(
    `Validated hierarchy: ${hierarchy.nodes.length} nodes, ${hierarchy.roots.length} roots, ` +
    `${hierarchy.leaves.length} leaves, maximum depth ${hierarchy.maxDepth}`,
  );

  const client = new InvestigatorClient({
    delayMs: options.delayMs,
    jitterMs: options.jitterMs,
    maxRetries: options.maxRetries,
  });

  if (options.probeNode) {
    const node = hierarchy.byId.get(options.probeNode);
    if (!node) throw new Error(`Unknown hierarchy node: ${options.probeNode}`);
    const recovered = await recoverDirectMembership({
      client,
      node,
      cacheDir: options.cacheDir,
      hierarchySha256,
    });
    console.log(JSON.stringify({
      nodeId: node.id,
      label: node.label,
      expectedCount: node.expectedCount,
      recoveredCount: recovered.rnums.length,
      pageCount: recovered.pageCount,
      source: recovered.source,
      firstRnum: recovered.rnums[0],
      lastRnum: recovered.rnums.at(-1),
    }, null, 2));
    return;
  }

  const leafMemberships = new Map();
  for (let index = 0; index < hierarchy.leaves.length; index += 1) {
    const node = hierarchy.leaves[index];
    const recovered = await recoverDirectMembership({
      client,
      node,
      cacheDir: options.cacheDir,
      hierarchySha256,
    });
    leafMemberships.set(node.id, recovered.rnums);
    console.log(
      `[${String(index + 1).padStart(3)}/${hierarchy.leaves.length}] ${node.id} ` +
      `${recovered.rnums.length} RNUMs (${recovered.source}, ${recovered.pageCount} page(s))`,
    );
  }

  const { memberships, validations } = deriveMemberships(hierarchy, leafMemberships);
  const failed = validations.filter((validation) => validation.status !== "passed");
  const validationReport = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    hierarchySha256,
    passed: failed.length === 0,
    summary: {
      nodeCount: validations.length,
      passedCount: validations.length - failed.length,
      failedCount: failed.length,
      leafCount: hierarchy.leaves.length,
      internalNodeCount: hierarchy.nodes.length - hierarchy.leaves.length,
    },
    nodes: validations.sort((left, right) => left.nodeId.localeCompare(right.nodeId)),
  };
  await writeJsonAtomic(join(options.outputDir, "validation-report.json"), validationReport);
  if (failed.length > 0) {
    throw new Error(
      `Membership validation failed for ${failed.length} node(s): ` +
      failed.slice(0, 10).map((item) => `${item.nodeId} ${item.recoveredCount}/${item.expectedCount}`).join(", "),
    );
  }

  const membershipPath = join(options.outputDir, "memberships.ndjson.gz");
  const artifact = await writeCompressedMemberships(membershipPath, hierarchy, memberships);
  const artifactDetails = artifact;
  const uniqueRnums = new Set([...leafMemberships.values()].flat());
  const directLeafEdgeCount = [...leafMemberships.values()].reduce((sum, values) => sum + values.length, 0);
  const manifest = {
    schemaVersion: 1,
    dataset: DEFAULT_STUDY,
    release: "1979-2022",
    substudyId: DEFAULT_SUBSTUDY_ID,
    generatedAt: new Date().toISOString(),
    provenance: {
      hierarchy: "source-provided-public-investigator",
      leafMemberships: "investigator-direct-public-request",
      internalMemberships: "source-derived-union-of-descendant-leaves",
      inferredHierarchyUsed: false,
    },
    sourceRequest: client.sourceDescription,
    hierarchy: {
      file: "hierarchy.json",
      sha256: hierarchySha256,
      nodeCount: hierarchy.nodes.length,
      rootCount: hierarchy.roots.length,
      leafCount: hierarchy.leaves.length,
      maximumDepth: hierarchy.maxDepth,
      missingParentCount: 0,
    },
    memberships: {
      file: "memberships.ndjson.gz",
      format: "gzip-compressed NDJSON",
      compactRnumIsSourceKey: true,
      archiveRnumRule: "insert a decimal point before the final two digits",
      uniqueRnumCount: uniqueRnums.size,
      directLeafEdgeCount,
      allNodeEdgeCount: artifactDetails.edgeCount,
      uncompressedBytes: artifactDetails.uncompressedBytes,
      uncompressedSha256: artifactDetails.uncompressedSha256,
      compressedBytes: artifactDetails.compressedBytes,
      compressedSha256: artifactDetails.compressedSha256,
    },
    validation: {
      file: "validation-report.json",
      passed: true,
      validatedNodeCount: validations.length,
    },
  };
  await writeJsonAtomic(join(options.outputDir, "manifest.json"), manifest);
  console.log(
    `Published ${artifactDetails.edgeCount} node-RNUM edges for ${uniqueRnums.size} unique RNUMs; ` +
    `all ${validations.length} hierarchy counts passed.`,
  );
}

main().catch(async (error) => {
  console.error(error?.stack ?? error);
  process.exitCode = 1;
});
