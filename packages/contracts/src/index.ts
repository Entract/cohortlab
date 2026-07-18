import { z } from "zod";

export const projectSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(120),
  description: z.string().max(500),
  pinned: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Project = z.infer<typeof projectSchema>;

export const messageRoleSchema = z.enum(["user", "assistant", "system"]);
export type MessageRole = z.infer<typeof messageRoleSchema>;

export const conversationMessageSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  role: messageRoleSchema,
  content: z.string().min(1).max(20_000),
  status: z.enum(["complete", "streaming", "failed"]),
  createdAt: z.string().datetime(),
});

export type ConversationMessage = z.infer<typeof conversationMessageSchema>;

export const emptyInputSchema = z.object({}).strict();
export const createProjectInputSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).default(""),
});
export const projectInputSchema = z.object({ projectId: z.string().min(1) });
export const appendUserMessageInputSchema = z.object({
  projectId: z.string().min(1),
  content: z.string().trim().min(1).max(20_000),
});

export type CreateProjectInput = z.input<typeof createProjectInputSchema>;
export type ProjectInput = z.infer<typeof projectInputSchema>;
export type AppendUserMessageInput = z.infer<typeof appendUserMessageInputSchema>;

export const archiveManifestEntrySchema = z.object({
  name: z.string().min(1),
  compressedSize: z.number().int().nonnegative(),
  uncompressedSize: z.number().int().nonnegative(),
  compressionMethod: z.number().int().nonnegative(),
  crc32: z.string().regex(/^[0-9a-f]{8}$/),
});

export const archiveManifestSchema = z.object({
  entryCount: z.number().int().positive(),
  compressedSize: z.number().int().nonnegative(),
  uncompressedSize: z.number().int().nonnegative(),
  entries: archiveManifestEntrySchema.array(),
  requiredEntries: z.object({
    rnum: z.string().min(1),
    sdf: z.string().min(1),
    cdb: z.string().min(1),
    respondentData: z.string().min(1),
  }),
  optionalEntries: z.string().array(),
});

export const catalogueSourceSchema = z.object({
  id: z.string().min(1),
  dataset: z.literal("NLSY79"),
  release: z.string().min(1),
  archivePath: z.string().min(1),
  filename: z.string().min(1),
  sizeBytes: z.number().int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  manifest: archiveManifestSchema,
  adapterVersion: z.string().min(1),
  registeredAt: z.string().datetime(),
  state: z.enum(["registered", "ingesting", "ready", "failed"]),
  validation: z.unknown().nullable(),
});

export const ingestionJobSchema = z.object({
  id: z.string().min(1),
  sourceId: z.string().min(1),
  status: z.enum(["pending", "running", "complete", "failed"]),
  stage: z.string().min(1),
  processedItems: z.number().int().nonnegative(),
  totalItems: z.number().int().nonnegative(),
  error: z.object({ message: z.string(), stack: z.string().optional() }).nullable(),
  startedAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  completedAt: z.string().datetime().nullable(),
});

export const datasetStatusSchema = z.object({
  source: catalogueSourceSchema.nullable(),
  job: ingestionJobSchema.nullable(),
});

export const chooseDatasetResultSchema = z.object({
  cancelled: z.boolean(),
  status: datasetStatusSchema,
  reused: z.boolean(),
});

export type CatalogueSource = z.infer<typeof catalogueSourceSchema>;
export type IngestionJob = z.infer<typeof ingestionJobSchema>;
export type DatasetStatus = z.infer<typeof datasetStatusSchema>;
export type ChooseDatasetResult = z.infer<typeof chooseDatasetResultSchema>;

export const catalogueProvenanceSchema = z.enum(["source", "curated", "inferred"]);
export const catalogueHierarchyNodeSchema = z.object({
  nodeId: z.string().min(1),
  parentId: z.string().min(1).nullable(),
  title: z.string().min(1),
  expectedCount: z.number().int().nonnegative(),
  nodeType: z.enum(["root", "internal", "leaf"]),
  depth: z.number().int().nonnegative(),
  provenance: z.literal("source"),
  membershipProvenance: z.enum(["investigator-direct", "investigator-descendant-union"]),
  path: z.string().min(1).array(),
});

export const catalogueVariableSummarySchema = z.object({
  rnum: z.string().regex(/^[A-Z]\d{5}\.\d{2}$/),
  year: z.string(),
  description: z.string(),
  questionName: z.string(),
  variableType: z.enum(["primary", "secondary", "tertiary", "unknown"]),
  universeExcerpt: z.string(),
});

export const catalogueValueLabelSchema = z.object({
  count: z.number().int().nonnegative(),
  value: z.string(),
  label: z.string(),
});

export const catalogueVariableDetailSchema = catalogueVariableSummarySchema.extend({
  originalQuestionName: z.string(),
  questionText: z.string(),
  universeText: z.string(),
  valueLabels: catalogueValueLabelSchema.array().max(200),
  valueLabelsTruncated: z.boolean(),
  codebookExcerpt: z.string().max(12_000),
  codebookExcerptTruncated: z.boolean(),
  sourceLocation: z.string(),
  hierarchy: catalogueHierarchyNodeSchema.array().max(20),
});

export const catalogueSearchGroupSchema = z.object({
  node: catalogueHierarchyNodeSchema,
  matchReason: z.enum(["hierarchy-title", "variable-metadata", "exact-rnum"]),
  variables: catalogueVariableSummarySchema.array().max(8),
});

export const catalogueSearchResultSchema = z.object({
  query: z.string(),
  groups: catalogueSearchGroupSchema.array().max(8),
  ungroupedVariables: catalogueVariableSummarySchema.array().max(50),
  returnedVariableCount: z.number().int().nonnegative(),
  truncated: z.boolean(),
});

export const catalogueNodeVariablesResultSchema = z.object({
  node: catalogueHierarchyNodeSchema,
  variables: catalogueVariableSummarySchema.array().max(100),
  offset: z.number().int().nonnegative(),
  limit: z.number().int().min(1).max(100),
  total: z.number().int().nonnegative(),
});

export const catalogueChildrenInputSchema = z.object({ nodeId: z.string().min(1) }).strict();
export const catalogueNodeVariablesInputSchema = z.object({
  nodeId: z.string().min(1),
  offset: z.number().int().nonnegative().default(0),
  limit: z.number().int().min(1).max(100).default(50),
}).strict();
export const catalogueSearchInputSchema = z.object({
  query: z.string().trim().min(1).max(300),
  limit: z.number().int().min(1).max(50).default(24),
  yearFrom: z.number().int().min(1979).max(2022).optional(),
  yearTo: z.number().int().min(1979).max(2022).optional(),
}).strict().refine(
  ({ yearFrom, yearTo }) => yearFrom === undefined || yearTo === undefined || yearFrom <= yearTo,
  { message: 'yearFrom must be less than or equal to yearTo' },
);
export const catalogueVariableInputSchema = z.object({
  rnum: z.string().trim().toUpperCase().regex(/^[A-Z]\d{5}\.\d{2}$/),
}).strict();

export type CatalogueHierarchyNode = z.infer<typeof catalogueHierarchyNodeSchema>;
export type CatalogueVariableSummary = z.infer<typeof catalogueVariableSummarySchema>;
export type CatalogueVariableDetail = z.infer<typeof catalogueVariableDetailSchema>;
export type CatalogueSearchResult = z.infer<typeof catalogueSearchResultSchema>;
export type CatalogueNodeVariablesResult = z.infer<typeof catalogueNodeVariablesResultSchema>;
export type CatalogueChildrenInput = z.infer<typeof catalogueChildrenInputSchema>;
export type CatalogueNodeVariablesInput = z.input<typeof catalogueNodeVariablesInputSchema>;
export type CatalogueSearchInput = z.input<typeof catalogueSearchInputSchema>;
export type CatalogueVariableInput = z.infer<typeof catalogueVariableInputSchema>;

export const ipcErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  details: z.unknown().optional(),
});

export type IpcError = z.infer<typeof ipcErrorSchema>;

export type IpcResponse<T> =
  | { ok: true; traceId: string; data: T }
  | { ok: false; traceId: string; error: IpcError };

export const ipcChannels = {
  projectsList: "projects.list",
  projectsCreate: "projects.create",
  projectsOpen: "projects.open",
  conversationList: "conversation.list",
  conversationAppend: "conversation.append",
  datasetsStatus: "datasets.status",
  datasetsChooseAndIngest: "datasets.choose-and-ingest",
  catalogueRoots: "catalogue.roots",
  catalogueChildren: "catalogue.children",
  catalogueNodeVariables: "catalogue.node-variables",
  catalogueSearch: "catalogue.search",
  catalogueVariable: "catalogue.variable",
} as const;

export interface CohortLabApi {
  projects: {
    list(): Promise<IpcResponse<Project[]>>;
    create(input: CreateProjectInput): Promise<IpcResponse<Project>>;
    open(input: ProjectInput): Promise<IpcResponse<Project>>;
  };
  conversation: {
    list(input: ProjectInput): Promise<IpcResponse<ConversationMessage[]>>;
    append(input: AppendUserMessageInput): Promise<IpcResponse<ConversationMessage>>;
  };
  datasets: {
    status(): Promise<IpcResponse<DatasetStatus>>;
    chooseAndIngest(): Promise<IpcResponse<ChooseDatasetResult>>;
  };
  catalogue: {
    roots(): Promise<IpcResponse<CatalogueHierarchyNode[]>>;
    children(input: CatalogueChildrenInput): Promise<IpcResponse<CatalogueHierarchyNode[]>>;
    nodeVariables(input: CatalogueNodeVariablesInput): Promise<IpcResponse<CatalogueNodeVariablesResult>>;
    search(input: CatalogueSearchInput): Promise<IpcResponse<CatalogueSearchResult>>;
    variable(input: CatalogueVariableInput): Promise<IpcResponse<CatalogueVariableDetail>>;
  };
}
