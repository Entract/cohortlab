export type CatalogueSourceState = 'registered' | 'ingesting' | 'ready' | 'failed';
export type IngestionJobStatus = 'pending' | 'running' | 'complete' | 'failed';

export interface ArchiveManifestEntry {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
  compressionMethod: number;
  crc32: string;
}

export interface ArchiveManifest {
  entryCount: number;
  compressedSize: number;
  uncompressedSize: number;
  entries: ArchiveManifestEntry[];
  requiredEntries: {
    rnum: string;
    sdf: string;
    cdb: string;
    respondentData: string;
  };
  optionalEntries: string[];
}

export interface CatalogueSource {
  id: string;
  dataset: 'NLSY79';
  release: string;
  archivePath: string;
  filename: string;
  sizeBytes: number;
  sha256: string;
  manifest: ArchiveManifest;
  adapterVersion: string;
  registeredAt: string;
  state: CatalogueSourceState;
  validation: CatalogueValidationReport | null;
}

export interface IngestionJob {
  id: string;
  sourceId: string;
  status: IngestionJobStatus;
  stage: string;
  processedItems: number;
  totalItems: number;
  error: { message: string; stack?: string } | null;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface CatalogueStatus {
  source: CatalogueSource | null;
  job: IngestionJob | null;
}

export interface RnumRecord {
  rnum: string;
  compactRnum: string;
  position: number;
}

export interface SdfRecord {
  rnum: string;
  year: string;
  description: string;
  questionName: string;
}

export interface ValueLabel {
  count: number;
  value: string;
  label: string;
}

export interface CodebookRecord {
  rnum: string;
  year: string;
  variableType: 'primary' | 'secondary' | 'tertiary' | 'unknown';
  title: string;
  originalQuestionName: string;
  questionText: string;
  universeText: string;
  valueLabels: ValueLabel[];
  codebookText: string;
}

export interface HierarchyNodeRecord {
  nodeId: string;
  parentId: string | null;
  title: string;
  expectedCount: number;
  nodeType: 'root' | 'internal' | 'leaf';
  depth: number;
  provenance: 'source';
  membershipProvenance: 'investigator-direct' | 'investigator-descendant-union';
}

export interface HierarchyMembershipRecord {
  nodeId: string;
  rnum: string;
  provenance: 'investigator-direct' | 'investigator-descendant-union';
}

export interface ImportResult {
  processed: number;
  unmatched: number;
}

export interface CatalogueValidationCheck {
  id: string;
  passed: boolean;
  actual: number | string | boolean;
  expected: string;
  severity: 'error' | 'warning';
}

export interface CatalogueValidationReport {
  passed: boolean;
  generatedAt: string;
  checks: CatalogueValidationCheck[];
  metrics: {
    variableCount: number;
    sdfCount: number;
    codebookCount: number;
    hierarchyNodeCount: number;
    hierarchyRootCount: number;
    maximumHierarchyDepth: number;
    hierarchyMembershipCount: number;
    uniqueHierarchyRnumCount: number;
  };
}

export interface IngestionProgress {
  jobId: string;
  stage: string;
  processed: number;
  total: number;
}

export interface CatalogueHierarchyNode {
  nodeId: string;
  parentId: string | null;
  title: string;
  expectedCount: number;
  nodeType: 'root' | 'internal' | 'leaf';
  depth: number;
  provenance: 'source';
  membershipProvenance: 'investigator-direct' | 'investigator-descendant-union';
  path: string[];
}

export interface CatalogueVariableSummary {
  rnum: string;
  year: string;
  description: string;
  questionName: string;
  variableType: 'primary' | 'secondary' | 'tertiary' | 'unknown';
  universeExcerpt: string;
}

export interface CatalogueVariableDetail extends CatalogueVariableSummary {
  originalQuestionName: string;
  questionText: string;
  universeText: string;
  valueLabels: ValueLabel[];
  valueLabelsTruncated: boolean;
  codebookExcerpt: string;
  codebookExcerptTruncated: boolean;
  sourceLocation: string;
  hierarchy: CatalogueHierarchyNode[];
}

export interface CatalogueSearchGroup {
  node: CatalogueHierarchyNode;
  matchReason: 'hierarchy-title' | 'variable-metadata' | 'exact-rnum';
  variables: CatalogueVariableSummary[];
}

export interface CatalogueSearchResult {
  query: string;
  groups: CatalogueSearchGroup[];
  ungroupedVariables: CatalogueVariableSummary[];
  returnedVariableCount: number;
  truncated: boolean;
}

export interface CatalogueNodeVariablesResult {
  node: CatalogueHierarchyNode;
  variables: CatalogueVariableSummary[];
  offset: number;
  limit: number;
  total: number;
}
