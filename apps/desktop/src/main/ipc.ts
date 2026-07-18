import { randomUUID } from "node:crypto";
import { ipcMain } from "electron";
import { ZodError, type ZodType } from "zod";
import {
  appendUserMessageInputSchema,
  catalogueChildrenInputSchema,
  catalogueHierarchyNodeSchema,
  catalogueNodeVariablesInputSchema,
  catalogueNodeVariablesResultSchema,
  catalogueSearchInputSchema,
  catalogueSearchResultSchema,
  catalogueVariableDetailSchema,
  catalogueVariableInputSchema,
  conversationMessageSchema,
  chooseDatasetResultSchema,
  createProjectInputSchema,
  emptyInputSchema,
  datasetStatusSchema,
  ipcChannels,
  projectInputSchema,
  projectSchema,
  type IpcResponse,
} from "@cohortlab/contracts";
import type { CohortLabStore } from "@cohortlab/storage";
import type { DatasetService } from "./datasets/service";
import type { CatalogueService } from "./catalogue/service";

function toError(error: unknown): { code: string; message: string; details?: unknown } {
  if (error instanceof ZodError) {
    return {
      code: "INVALID_REQUEST",
      message: "The request did not match the expected schema.",
      details: error.issues,
    };
  }
  if (error instanceof Error && error.message.startsWith("Project not found:")) {
    return { code: "NOT_FOUND", message: error.message };
  }
  if (error instanceof Error && error.message === "The NLSY79 metadata catalogue is not ready.") {
    return { code: "CATALOGUE_NOT_READY", message: error.message };
  }
  if (
    error instanceof Error
    && (error.message.startsWith("Variable not found:") || error.message.startsWith("Hierarchy node not found:"))
  ) {
    return { code: "NOT_FOUND", message: error.message };
  }
  return {
    code: "INTERNAL_ERROR",
    message: error instanceof Error ? error.message : "An unknown local error occurred.",
  };
}

function registerHandler<TInput, TOutput>(options: {
  channel: string;
  input: ZodType<TInput>;
  output: ZodType<TOutput>;
  execute(input: TInput): TOutput | Promise<TOutput>;
}): void {
  ipcMain.handle(options.channel, async (_event, rawInput: unknown): Promise<IpcResponse<TOutput>> => {
    const traceId = `trace_${randomUUID()}`;
    try {
      const input = options.input.parse(rawInput ?? {});
      const data = options.output.parse(await options.execute(input));
      return { ok: true, traceId, data };
    } catch (error) {
      return { ok: false, traceId, error: toError(error) };
    }
  });
}

export function registerDatasetIpcHandlers(service: DatasetService): void {
  registerHandler({
    channel: ipcChannels.datasetsStatus,
    input: emptyInputSchema,
    output: datasetStatusSchema,
    execute: () => service.status(),
  });
  registerHandler({
    channel: ipcChannels.datasetsChooseAndIngest,
    input: emptyInputSchema,
    output: chooseDatasetResultSchema,
    execute: () => service.chooseAndIngest(),
  });
}

export function registerCatalogueIpcHandlers(service: CatalogueService): void {
  registerHandler({
    channel: ipcChannels.catalogueRoots,
    input: emptyInputSchema,
    output: catalogueHierarchyNodeSchema.array(),
    execute: () => service.roots(),
  });
  registerHandler({
    channel: ipcChannels.catalogueChildren,
    input: catalogueChildrenInputSchema,
    output: catalogueHierarchyNodeSchema.array(),
    execute: ({ nodeId }) => service.children(nodeId),
  });
  registerHandler({
    channel: ipcChannels.catalogueNodeVariables,
    input: catalogueNodeVariablesInputSchema,
    output: catalogueNodeVariablesResultSchema,
    execute: ({ nodeId, offset, limit }) => service.nodeVariables(nodeId, offset, limit),
  });
  registerHandler({
    channel: ipcChannels.catalogueSearch,
    input: catalogueSearchInputSchema,
    output: catalogueSearchResultSchema,
    execute: ({ query, limit, yearFrom, yearTo }) => service.search(query, limit, yearFrom, yearTo),
  });
  registerHandler({
    channel: ipcChannels.catalogueVariable,
    input: catalogueVariableInputSchema,
    output: catalogueVariableDetailSchema,
    execute: ({ rnum }) => service.variable(rnum),
  });
}

export function registerIpcHandlers(store: CohortLabStore): void {
  registerHandler({
    channel: ipcChannels.projectsList,
    input: emptyInputSchema,
    output: projectSchema.array(),
    execute: () => store.listProjects(),
  });
  registerHandler({
    channel: ipcChannels.projectsCreate,
    input: createProjectInputSchema,
    output: projectSchema,
    execute: (input) => store.createProject(input),
  });
  registerHandler({
    channel: ipcChannels.projectsOpen,
    input: projectInputSchema,
    output: projectSchema,
    execute: ({ projectId }) => {
      const project = store.getProject(projectId);
      if (!project) throw new Error(`Project not found: ${projectId}`);
      return project;
    },
  });
  registerHandler({
    channel: ipcChannels.conversationList,
    input: projectInputSchema,
    output: conversationMessageSchema.array(),
    execute: ({ projectId }) => store.listMessages(projectId),
  });
  registerHandler({
    channel: ipcChannels.conversationAppend,
    input: appendUserMessageInputSchema,
    output: conversationMessageSchema,
    execute: (input) => store.appendUserMessage(input),
  });
}

export function removeIpcHandlers(): void {
  for (const channel of Object.values(ipcChannels)) ipcMain.removeHandler(channel);
}
