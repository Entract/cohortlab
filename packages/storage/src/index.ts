import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  AppendUserMessageInput,
  ConversationMessage,
  CreateProjectInput,
  MessageRole,
  Project,
} from "@cohortlab/contracts";

type ProjectRow = {
  id: string;
  title: string;
  description: string;
  pinned: number;
  created_at: string;
  updated_at: string;
};

type MessageRow = {
  id: string;
  project_id: string;
  role: MessageRole;
  content: string;
  status: ConversationMessage["status"];
  created_at: string;
};

const migrations = [
  {
    version: 1,
    sql: `
      CREATE TABLE projects (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      ) STRICT;

      CREATE TABLE conversation_messages (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
        content TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('complete', 'streaming', 'failed')),
        created_at TEXT NOT NULL
      ) STRICT;

      CREATE INDEX conversation_messages_project_created
        ON conversation_messages(project_id, created_at, id);
    `,
  },
] as const;

function toProject(row: ProjectRow): Project {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    pinned: row.pinned === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toMessage(row: MessageRow): ConversationMessage {
  return {
    id: row.id,
    projectId: row.project_id,
    role: row.role,
    content: row.content,
    status: row.status,
    createdAt: row.created_at,
  };
}

export class CohortLabStore {
  readonly #database: DatabaseSync;

  constructor(databasePath: string) {
    if (databasePath !== ":memory:") mkdirSync(dirname(databasePath), { recursive: true });
    this.#database = new DatabaseSync(databasePath, { timeout: 5_000 });
    this.#database.exec("PRAGMA foreign_keys = ON");
    if (databasePath !== ":memory:") {
      this.#database.exec("PRAGMA journal_mode = WAL");
      this.#database.exec("PRAGMA synchronous = NORMAL");
    }
    this.#migrate();
  }

  #migrate(): void {
    this.#database.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL
      ) STRICT;
    `);
    const current = this.#database
      .prepare("SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations")
      .get() as { version: number };

    for (const migration of migrations) {
      if (migration.version <= current.version) continue;
      this.#database.exec("BEGIN IMMEDIATE");
      try {
        this.#database.exec(migration.sql);
        this.#database
          .prepare("INSERT INTO schema_migrations(version, applied_at) VALUES (?, ?)")
          .run(migration.version, new Date().toISOString());
        this.#database.exec("COMMIT");
      } catch (error) {
        this.#database.exec("ROLLBACK");
        throw error;
      }
    }
  }

  ensureDefaultProject(): Project {
    const existing = this.listProjects()[0];
    if (existing) return existing;
    return this.createProject({
      title: "NLSY79 research notebook",
      description: "A persistent workspace for questions, mappings, protocols and evidence.",
    });
  }

  listProjects(): Project[] {
    const rows = this.#database
      .prepare(`
        SELECT id, title, description, pinned, created_at, updated_at
        FROM projects
        ORDER BY pinned DESC, updated_at DESC, id ASC
      `)
      .all() as ProjectRow[];
    return rows.map(toProject);
  }

  createProject(input: CreateProjectInput): Project {
    const id = `project_${randomUUID()}`;
    const timestamp = new Date().toISOString();
    const project: Project = {
      id,
      title: input.title.trim(),
      description: (input.description ?? "").trim(),
      pinned: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.#database.exec("BEGIN IMMEDIATE");
    try {
      this.#database
        .prepare(`
          INSERT INTO projects(id, title, description, pinned, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `)
        .run(project.id, project.title, project.description, 0, project.createdAt, project.updatedAt);
      this.#insertMessage({
        projectId: project.id,
        role: "assistant",
        content:
          "This project keeps your research conversation and its structured evidence together. Start with a question or hypothesis; catalogue retrieval will be connected at the next checkpoint.",
        timestamp,
      });
      this.#database.exec("COMMIT");
    } catch (error) {
      this.#database.exec("ROLLBACK");
      throw error;
    }
    return project;
  }

  getProject(projectId: string): Project | undefined {
    const row = this.#database
      .prepare(`
        SELECT id, title, description, pinned, created_at, updated_at
        FROM projects WHERE id = ?
      `)
      .get(projectId) as ProjectRow | undefined;
    return row ? toProject(row) : undefined;
  }

  listMessages(projectId: string): ConversationMessage[] {
    const rows = this.#database
      .prepare(`
        SELECT id, project_id, role, content, status, created_at
        FROM conversation_messages
        WHERE project_id = ?
        ORDER BY created_at ASC, rowid ASC
      `)
      .all(projectId) as MessageRow[];
    return rows.map(toMessage);
  }

  appendUserMessage(input: AppendUserMessageInput): ConversationMessage {
    if (!this.getProject(input.projectId)) throw new Error(`Project not found: ${input.projectId}`);
    const timestamp = new Date().toISOString();
    const message = this.#insertMessage({
      projectId: input.projectId,
      role: "user",
      content: input.content.trim(),
      timestamp,
    });
    this.#database
      .prepare("UPDATE projects SET updated_at = ? WHERE id = ?")
      .run(timestamp, input.projectId);
    return message;
  }

  #insertMessage(input: {
    projectId: string;
    role: MessageRole;
    content: string;
    timestamp: string;
  }): ConversationMessage {
    const message: ConversationMessage = {
      id: `message_${randomUUID()}`,
      projectId: input.projectId,
      role: input.role,
      content: input.content,
      status: "complete",
      createdAt: input.timestamp,
    };
    this.#database
      .prepare(`
        INSERT INTO conversation_messages(id, project_id, role, content, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        message.id,
        message.projectId,
        message.role,
        message.content,
        message.status,
        message.createdAt,
      );
    return message;
  }

  close(): void {
    this.#database.close();
  }
}
