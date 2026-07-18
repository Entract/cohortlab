import { contextBridge, ipcRenderer } from "electron";
import {
  ipcChannels,
  type AppendUserMessageInput,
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
};

contextBridge.exposeInMainWorld("cohortLab", api);
