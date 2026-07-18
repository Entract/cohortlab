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
}
