import type {
  CohortLabApi,
  ConversationMessage,
  DatasetStatus,
  Project,
} from '@cohortlab/contracts';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, JSX } from 'react';
import { DatasetPanel } from '../features/datasets/DatasetPanel';
import { CatalogueWorkspace } from '../features/catalogue/CatalogueWorkspace';

interface AppProps {
  api: CohortLabApi;
}

const formatDate = (value: string): string =>
  new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));

export function App({ api }: AppProps): JSX.Element {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [datasetStatus, setDatasetStatus] = useState<DatasetStatus | null>(null);
  const [isIngesting, setIsIngesting] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<'conversation' | 'catalogue'>('conversation');

  const activeProject = useMemo(
    () => projects.find((project) => project.id === activeProjectId) ?? null,
    [activeProjectId, projects],
  );

  const readMessages = useCallback(async (projectId: string): Promise<void> => {
    const result = await api.conversation.list({ projectId });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setMessages(result.data);
  }, [api]);

  const selectProject = async (projectId: string): Promise<void> => {
    setError(null);
    const result = await api.projects.open({ projectId });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setActiveProjectId(result.data.id);
    await readMessages(result.data.id);
  };

  useEffect(() => {
    let cancelled = false;

    const initialise = async (): Promise<void> => {
      const result = await api.projects.list();
      if (cancelled) return;
      if (!result.ok) {
        setError(result.error.message);
        return;
      }

      setProjects(result.data);
      const firstProject = result.data[0];
      if (firstProject) {
        setActiveProjectId(firstProject.id);
        await readMessages(firstProject.id);
      }
    };

    void initialise();
    return () => {
      cancelled = true;
    };
  }, [api, readMessages]);

  useEffect(() => {
    let cancelled = false;
    void api.datasets.status().then((result) => {
      if (cancelled) return;
      if (result.ok) setDatasetStatus(result.data);
      else setError(result.error.message);
    });
    return () => {
      cancelled = true;
    };
  }, [api]);

  const createProject = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const name = newProjectName.trim();
    if (!name) return;

    setError(null);
    const result = await api.projects.create({ title: name, description: '' });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }

    setProjects((current) => [result.data, ...current]);
    setActiveProjectId(result.data.id);
    setNewProjectName('');
    setIsCreatingProject(false);
    await readMessages(result.data.id);
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const content = draft.trim();
    if (!activeProjectId || !content || isSending) return;

    setIsSending(true);
    setError(null);
    const result = await api.conversation.append({
      projectId: activeProjectId,
      content,
    });

    if (!result.ok) {
      setError(result.error.message);
      setIsSending(false);
      return;
    }

    setMessages((current) => [...current, result.data]);
    setDraft('');
    setIsSending(false);
  };

  const attachDataset = async (): Promise<void> => {
    if (isIngesting) return;
    setIsIngesting(true);
    setError(null);
    const result = await api.datasets.chooseAndIngest();
    if (!result.ok) setError(result.error.message);
    else setDatasetStatus(result.data.status);
    setIsIngesting(false);
  };

  return (
    <main className="workspace-shell">
      <aside className="project-rail" aria-label="Project navigation">
        <header className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">CL</span>
          <div>
            <p className="eyebrow">NLSY79 research workspace</p>
            <h1>CohortLab</h1>
          </div>
        </header>

        <nav className="workspace-switcher" aria-label="Workspace sections">
          <button
            type="button"
            className={workspaceMode === 'conversation' ? 'active' : ''}
            onClick={() => setWorkspaceMode('conversation')}
          >
            <span>01</span> Conversation
          </button>
          <button
            type="button"
            className={workspaceMode === 'catalogue' ? 'active' : ''}
            onClick={() => setWorkspaceMode('catalogue')}
          >
            <span>02</span> Catalogue
          </button>
        </nav>

        <section className="rail-section">
          <div className="section-heading-row">
            <h2>Projects</h2>
            <button
              className="icon-button"
              type="button"
              aria-label="Create a project"
              onClick={() => setIsCreatingProject((current) => !current)}
            >
              +
            </button>
          </div>

          {isCreatingProject ? (
            <form className="new-project-form" onSubmit={(event) => void createProject(event)}>
              <label htmlFor="new-project-name">Project name</label>
              <input
                id="new-project-name"
                value={newProjectName}
                onChange={(event) => setNewProjectName(event.target.value)}
                placeholder="e.g. Fertility intentions"
                autoFocus
              />
              <div className="form-actions">
                <button type="submit">Create</button>
                <button type="button" className="text-button" onClick={() => setIsCreatingProject(false)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : null}

          <nav className="project-list" aria-label="Research projects">
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                className={project.id === activeProjectId ? 'project-card active' : 'project-card'}
                onClick={() => void selectProject(project.id)}
              >
                <span className="project-name">{project.title}</span>
                <span className="project-date">Updated {formatDate(project.updatedAt)}</span>
              </button>
            ))}
          </nav>
        </section>

        <section className="runtime-card" aria-label="Runtime status">
          <div className="status-line">
            <span className="status-dot" aria-hidden="true" />
            <strong>Local workspace</strong>
          </div>
          <p>Projects and messages are stored on this device.</p>
        </section>
      </aside>

      {workspaceMode === 'conversation' ? (
        <>
      <section className="conversation-pane" aria-label="Project conversation">
        <header className="conversation-header">
          <div>
            <p className="eyebrow">Persistent project conversation</p>
            <h2>{activeProject?.title ?? 'Opening workspace…'}</h2>
          </div>
          <span className="dataset-pill">
            NLSY79 · {datasetStatus?.source?.state === 'ready' ? 'metadata ready' : 'metadata not attached'}
          </span>
        </header>

        {error ? <div className="error-banner" role="alert">{error}</div> : null}

        <div className="message-list" aria-live="polite">
          {messages.map((message) => (
            <article key={message.id} className={`message message-${message.role}`}>
              <header>
                <span>{message.role === 'assistant' ? 'CohortLab' : 'You'}</span>
                <time dateTime={message.createdAt}>{formatDate(message.createdAt)}</time>
              </header>
              <p>{message.content}</p>
            </article>
          ))}
        </div>

        <form className="composer" onSubmit={(event) => void sendMessage(event)}>
          <label htmlFor="project-message">Discuss a question, hypothesis, or next step</label>
          <div className="composer-row">
            <textarea
              id="project-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="What would you like to investigate in NLSY79?"
              rows={3}
              disabled={!activeProjectId || isSending}
            />
            <button type="submit" disabled={!activeProjectId || !draft.trim() || isSending}>
              {isSending ? 'Saving…' : 'Save message'}
            </button>
          </div>
          <p>Messages are saved now. AI research orchestration is introduced in a later task.</p>
        </form>
      </section>

      <aside className="research-inspector" aria-label="Research inspector">
        <header>
          <p className="eyebrow">Research inspector</p>
          <h2>Current state</h2>
        </header>

        <section className="inspector-section">
          <h3>Project brief</h3>
          <p>{activeProject?.description || 'No project brief has been recorded yet.'}</p>
        </section>

        <DatasetPanel
          status={datasetStatus}
          isBusy={isIngesting}
          onAttach={() => void attachDataset()}
        />

        <section className="inspector-section next-step-card">
          <span className="step-number">{datasetStatus?.source?.state === 'ready' ? 'Ready' : 'Next'}</span>
          <h3>{datasetStatus?.source?.state === 'ready' ? 'Browse the hierarchy' : 'Build the catalogue'}</h3>
          <p>{datasetStatus?.source?.state === 'ready'
            ? 'Metadata is validated. The next slice exposes hierarchy browse and variable retrieval.'
            : 'Select the official archive to validate and index its metadata without reading respondent rows.'}</p>
        </section>

        <section className="inspector-section boundary-note">
          <h3>Data boundary</h3>
          <p>The assistant will work from metadata and approved narrow extracts, never the complete respondent matrix.</p>
        </section>
      </aside>
        </>
      ) : (
        <CatalogueWorkspace
          api={api}
          ready={datasetStatus?.source?.state === 'ready'}
          isIngesting={isIngesting}
          onAttach={() => void attachDataset()}
        />
      )}
    </main>
  );
}
