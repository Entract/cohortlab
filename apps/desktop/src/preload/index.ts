import { contextBridge, ipcRenderer } from "electron";
import {
  ipcChannels,
  type AppendUserMessageInput,
  type CatalogueChildrenInput,
  type CatalogueHierarchyNode,
  type CatalogueNodeVariablesInput,
  type CatalogueNodeVariablesResult,
  type CatalogueSearchInput,
  type CatalogueSearchResult,
  type CatalogueVariableDetail,
  type CatalogueVariableInput,
  type CohortLabApi,
  type ConversationMessage,
  type CreateProjectInput,
  type ChooseDatasetResult,
  type DatasetStatus,
  type IpcResponse,
  type Project,
  type ProjectInput,
} from "@cohortlab/contracts";

function invoke<T>(channel: string, input: unknown): Promise<IpcResponse<T>> {
  return ipcRenderer.invoke(channel, input) as Promise<IpcResponse<T>>;
}

const api: CohortLabApi = {
  projects: {
    list: () => invoke<Project[]>(ipcChannels.projectsList, {}),
    create: (input: CreateProjectInput) => invoke<Project>(ipcChannels.projectsCreate, input),
    open: (input: ProjectInput) => invoke<Project>(ipcChannels.projectsOpen, input),
  },
  conversation: {
    list: (input: ProjectInput) =>
      invoke<ConversationMessage[]>(ipcChannels.conversationList, input),
    append: (input: AppendUserMessageInput) =>
      invoke<ConversationMessage>(ipcChannels.conversationAppend, input),
  },
  datasets: {
    status: () => invoke<DatasetStatus>(ipcChannels.datasetsStatus, {}),
    chooseAndIngest: () =>
      invoke<ChooseDatasetResult>(ipcChannels.datasetsChooseAndIngest, {}),
  },
  catalogue: {
    roots: () => invoke<CatalogueHierarchyNode[]>(ipcChannels.catalogueRoots, {}),
    children: (input: CatalogueChildrenInput) =>
      invoke<CatalogueHierarchyNode[]>(ipcChannels.catalogueChildren, input),
    nodeVariables: (input: CatalogueNodeVariablesInput) =>
      invoke<CatalogueNodeVariablesResult>(ipcChannels.catalogueNodeVariables, input),
    search: (input: CatalogueSearchInput) =>
      invoke<CatalogueSearchResult>(ipcChannels.catalogueSearch, input),
    variable: (input: CatalogueVariableInput) =>
      invoke<CatalogueVariableDetail>(ipcChannels.catalogueVariable, input),
  },
};

contextBridge.exposeInMainWorld("cohortLab", api);
