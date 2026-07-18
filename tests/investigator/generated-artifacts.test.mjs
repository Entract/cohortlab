import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createInterface } from "node:readline";
import test from "node:test";
import { createGunzip } from "node:zlib";
import {
  compactToArchiveRnum,
  sha256File,
  validateHierarchy,
} from "../../scripts/investigator/lib.mjs";

const metadataDirectory = new URL("../../data/metadata/nlsy79/investigator/", import.meta.url);
const hierarchyPath = new URL("hierarchy.json", metadataDirectory);
const membershipPath = new URL("memberships.ndjson.gz", metadataDirectory);
const manifestPath = new URL("manifest.json", metadataDirectory);
const validationPath = new URL("validation-report.json", metadataDirectory);

test("committed membership artifact is complete, deterministic, and respondent-free", async () => {
  const hierarchy = validateHierarchy(JSON.parse(await readFile(hierarchyPath, "utf8")));
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const validation = JSON.parse(await readFile(validationPath, "utf8"));
  const nodeOrder = new Map(hierarchy.nodes.map((node, index) => [node.id, index]));
  const nodeCounts = new Map();
  const uniqueRnums = new Set();
  const uncompressedHash = createHash("sha256");
  let uncompressedBytes = 0;
  let edgeCount = 0;
  let previousNodeOrder = -1;
  let previousRnum = "";

  const lines = createInterface({
    input: createReadStream(membershipPath).pipe(createGunzip()),
    crlfDelay: Infinity,
  });
  for await (const line of lines) {
    if (!line) continue;
    const completeLine = `${line}\n`;
    uncompressedHash.update(completeLine);
    uncompressedBytes += Buffer.byteLength(completeLine);
    edgeCount += 1;

    const record = JSON.parse(line);
    assert.deepEqual(Object.keys(record), [
      "nodeId",
      "rnum",
      "archiveRnum",
      "membershipProvenance",
    ]);
    assert.equal(record.archiveRnum, compactToArchiveRnum(record.rnum));
    const currentNodeOrder = nodeOrder.get(record.nodeId);
    assert.notEqual(currentNodeOrder, undefined, `unknown hierarchy node ${record.nodeId}`);
    if (currentNodeOrder === previousNodeOrder) {
      assert.ok(record.rnum > previousRnum, `duplicate or unsorted edge ${record.nodeId}/${record.rnum}`);
    } else {
      assert.ok(currentNodeOrder > previousNodeOrder, `out-of-order hierarchy node ${record.nodeId}`);
      previousNodeOrder = currentNodeOrder;
    }
    previousRnum = record.rnum;

    const expectedProvenance = hierarchy.children.get(record.nodeId).length === 0
      ? "investigator-direct"
      : "investigator-descendant-union";
    assert.equal(record.membershipProvenance, expectedProvenance);
    nodeCounts.set(record.nodeId, (nodeCounts.get(record.nodeId) ?? 0) + 1);
    uniqueRnums.add(record.rnum);
  }

  const expectedEdgeCount = hierarchy.nodes.reduce((sum, node) => sum + node.expectedCount, 0);
  const expectedLeafEdgeCount = hierarchy.leaves.reduce((sum, node) => sum + node.expectedCount, 0);
  assert.equal(edgeCount, expectedEdgeCount);
  assert.equal(edgeCount, manifest.memberships.allNodeEdgeCount);
  assert.equal(expectedLeafEdgeCount, manifest.memberships.directLeafEdgeCount);
  assert.equal(uniqueRnums.size, manifest.memberships.uniqueRnumCount);
  assert.equal(uncompressedBytes, manifest.memberships.uncompressedBytes);
  assert.equal(uncompressedHash.digest("hex"), manifest.memberships.uncompressedSha256);
  assert.equal((await stat(membershipPath)).size, manifest.memberships.compressedBytes);
  assert.equal(await sha256File(membershipPath), manifest.memberships.compressedSha256);

  for (const node of hierarchy.nodes) {
    assert.equal(nodeCounts.get(node.id), node.expectedCount, `membership count for node ${node.id}`);
  }
  assert.equal(validation.passed, true);
  assert.equal(validation.nodes.length, hierarchy.nodes.length);
  assert.equal(validation.nodes.every((node) => node.status === "passed"), true);
  assert.equal(manifest.provenance.inferredHierarchyUsed, false);
  assert.equal(manifest.sourceRequest.variableLevelPreference, "all");
});
