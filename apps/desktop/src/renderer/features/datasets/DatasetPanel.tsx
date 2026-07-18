import type { DatasetStatus } from '@cohortlab/contracts';
import type { JSX } from 'react';

interface DatasetPanelProps {
  status: DatasetStatus | null;
  isBusy: boolean;
  onAttach(): void;
}

function stateLabel(status: DatasetStatus | null): string {
  if (!status?.source) return 'Not attached';
  if (status.source.state === 'ready') return 'Metadata ready';
  if (status.source.state === 'ingesting') return 'Ingestion running';
  if (status.source.state === 'failed') return 'Ingestion failed';
  return 'Registered';
}

export function DatasetPanel({ status, isBusy, onAttach }: DatasetPanelProps): JSX.Element {
  const source = status?.source;
  const job = status?.job;
  return (
    <section className="inspector-section dataset-panel">
      <div className="dataset-panel-heading">
        <h3>Dataset</h3>
        <span className={`source-state source-state-${source?.state ?? 'absent'}`}>
          {stateLabel(status)}
        </span>
      </div>
      <dl className="facts-list">
        <div><dt>Cohort</dt><dd>NLSY79</dd></div>
        <div><dt>Release</dt><dd>{source?.release ?? '—'}</dd></div>
        <div><dt>Archive</dt><dd title={source?.filename}>{source?.filename ?? 'Not selected'}</dd></div>
        <div><dt>Catalogue</dt><dd>{source?.state === 'ready' ? 'Validated' : 'Unavailable'}</dd></div>
      </dl>
      {job?.status === 'running' || isBusy ? (
        <div className="ingestion-progress" role="status">
          <span className="activity-indicator" aria-hidden="true" />
          <div>
            <strong>Indexing metadata</strong>
            <p>{job?.stage ?? 'Inspecting archive'} · {job?.processedItems.toLocaleString() ?? '0'} processed</p>
          </div>
        </div>
      ) : null}
      {job?.status === 'failed' && job.error ? (
        <p className="dataset-error" role="alert">{job.error.message}</p>
      ) : null}
      <button className="attach-dataset-button" type="button" onClick={onAttach} disabled={isBusy}>
        {source?.state === 'ready' ? 'Verify another archive' : 'Attach NLSY79 archive'}
      </button>
      <p className="dataset-boundary-note">
        Registration reads ZIP metadata, SDF, CDB, RNUMs, and the official hierarchy. It does not read respondent rows.
      </p>
    </section>
  );
}
