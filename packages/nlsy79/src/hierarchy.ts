import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import type { HierarchyMembershipRecord, HierarchyNodeRecord } from '@cohortlab/catalogue';
import { isArchiveRnum } from './rnum';

type RawNode = { id: string; parent: string; label: string };
type MembershipEdge = {
  nodeId: string;
  archiveRnum: string;
  membershipProvenance: HierarchyMembershipRecord['provenance'];
};

type InvestigatorManifest = {
  hierarchy: { sha256: string; nodeCount: number; rootCount: number; leafCount: number; maximumDepth: number };
  memberships: { compressedSha256: string; allNodeEdgeCount: number; uniqueRnumCount: number };
  validation: { passed: boolean; validatedNodeCount: number };
};

export interface InvestigatorHierarchyInput {
  nodes: HierarchyNodeRecord[];
  membershipCount: number;
  uniqueRnumCount: number;
  memberships(): AsyncGenerator<HierarchyMembershipRecord>;
}

function sha256(content: Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

function parseLabel(label: string): { title: string; expectedCount: number } {
  const match = /^(.*?)\((\d+) variables?\)\s*$/.exec(label);
  if (!match?.[1] || !match[2]) throw new Error(`Invalid Investigator hierarchy label: ${label}`);
  return { title: match[1].trim(), expectedCount: Number(match[2]) };
}

export async function loadInvestigatorHierarchy(
  directory: string,
): Promise<InvestigatorHierarchyInput> {
  const hierarchyPath = join(directory, 'hierarchy.json');
  const membershipsPath = join(directory, 'memberships.ndjson.gz');
  const manifestPath = join(directory, 'manifest.json');
  const validationPath = join(directory, 'validation-report.json');
  const [hierarchyBuffer, membershipBuffer, manifestBuffer, validationBuffer] = await Promise.all([
    readFile(hierarchyPath),
    readFile(membershipsPath),
    readFile(manifestPath),
    readFile(validationPath),
  ]);
  const manifest = JSON.parse(manifestBuffer.toString('utf8')) as InvestigatorManifest;
  const validation = JSON.parse(validationBuffer.toString('utf8')) as {
    passed: boolean;
    summary: { nodeCount: number; failedCount: number };
  };
  if (!manifest.validation.passed || !validation.passed || validation.summary.failedCount !== 0) {
    throw new Error('The Investigator hierarchy validation report did not pass.');
  }
  if (sha256(hierarchyBuffer) !== manifest.hierarchy.sha256) {
    throw new Error('The Investigator hierarchy hash does not match its manifest.');
  }
  if (sha256(membershipBuffer) !== manifest.memberships.compressedSha256) {
    throw new Error('The Investigator membership hash does not match its manifest.');
  }

  const rawNodes = JSON.parse(hierarchyBuffer.toString('utf8')) as RawNode[];
  if (rawNodes.length !== manifest.hierarchy.nodeCount || rawNodes.length !== 768) {
    throw new Error(`Unexpected Investigator hierarchy node count: ${rawNodes.length}`);
  }
  const byId = new Map(rawNodes.map((node) => [node.id, node]));
  const children = new Map<string, string[]>();
  for (const node of rawNodes) {
    if (node.parent !== '#' && !byId.has(node.parent)) {
      throw new Error(`Investigator hierarchy node ${node.id} has missing parent ${node.parent}.`);
    }
    if (node.parent !== '#') {
      const siblings = children.get(node.parent) ?? [];
      siblings.push(node.id);
      children.set(node.parent, siblings);
    }
  }
  const depthOf = (node: RawNode): number => {
    let depth = 0;
    let cursor = node;
    const seen = new Set<string>();
    while (cursor.parent !== '#') {
      if (seen.has(cursor.id)) throw new Error(`Cycle in Investigator hierarchy at node ${cursor.id}.`);
      seen.add(cursor.id);
      const parent = byId.get(cursor.parent);
      if (!parent) throw new Error(`Missing Investigator parent ${cursor.parent}.`);
      cursor = parent;
      depth += 1;
    }
    return depth;
  };

  const nodes: HierarchyNodeRecord[] = rawNodes.map((node) => {
    const parsed = parseLabel(node.label);
    const isRoot = node.parent === '#';
    const isLeaf = !children.has(node.id);
    return {
      nodeId: node.id,
      parentId: isRoot ? null : node.parent,
      title: parsed.title,
      expectedCount: parsed.expectedCount,
      nodeType: isRoot ? 'root' : isLeaf ? 'leaf' : 'internal',
      depth: depthOf(node),
      provenance: 'source',
      membershipProvenance: isLeaf ? 'investigator-direct' : 'investigator-descendant-union',
    };
  });
  const roots = nodes.filter((node) => node.nodeType === 'root').length;
  const leaves = nodes.filter((node) => node.nodeType === 'leaf').length;
  const maximumDepth = Math.max(...nodes.map((node) => node.depth));
  if (roots !== 12 || leaves !== 571 || maximumDepth !== 5) {
    throw new Error(`Unexpected Investigator topology: ${roots} roots, ${leaves} leaves, depth ${maximumDepth}.`);
  }

  const expectedCounts = new Map(nodes.map((node) => [node.nodeId, node.expectedCount]));
  const expectedProvenance = new Map(nodes.map((node) => [node.nodeId, node.membershipProvenance]));
  async function* memberships(): AsyncGenerator<HierarchyMembershipRecord> {
    const counts = new Map<string, number>();
    const uniqueRnums = new Set<string>();
    let count = 0;
    const input = createReadStream(membershipsPath).pipe(createGunzip());
    const lines = createInterface({ input, crlfDelay: Infinity });
    for await (const line of lines) {
      if (!line.trim()) continue;
      const edge = JSON.parse(line) as MembershipEdge;
      if (!expectedCounts.has(edge.nodeId)) throw new Error(`Unknown Investigator node ${edge.nodeId}.`);
      if (!isArchiveRnum(edge.archiveRnum)) throw new Error(`Invalid Investigator RNUM ${edge.archiveRnum}.`);
      if (edge.membershipProvenance !== expectedProvenance.get(edge.nodeId)) {
        throw new Error(`Unexpected membership provenance for Investigator node ${edge.nodeId}.`);
      }
      counts.set(edge.nodeId, (counts.get(edge.nodeId) ?? 0) + 1);
      uniqueRnums.add(edge.archiveRnum);
      count += 1;
      yield {
        nodeId: edge.nodeId,
        rnum: edge.archiveRnum,
        provenance: edge.membershipProvenance,
      };
    }
    if (count !== manifest.memberships.allNodeEdgeCount) {
      throw new Error(`Expected ${manifest.memberships.allNodeEdgeCount} hierarchy edges; read ${count}.`);
    }
    if (uniqueRnums.size !== manifest.memberships.uniqueRnumCount) {
      throw new Error(`Expected ${manifest.memberships.uniqueRnumCount} unique hierarchy RNUMs; read ${uniqueRnums.size}.`);
    }
    for (const [nodeId, expected] of expectedCounts) {
      const actual = counts.get(nodeId) ?? 0;
      if (actual !== expected) {
        throw new Error(`Investigator node ${nodeId} expected ${expected} memberships; read ${actual}.`);
      }
    }
  }

  return {
    nodes,
    membershipCount: manifest.memberships.allNodeEdgeCount,
    uniqueRnumCount: manifest.memberships.uniqueRnumCount,
    memberships,
  };
}
