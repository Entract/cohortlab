import type {
  CatalogueHierarchyNode,
  CatalogueNodeVariablesResult,
  CatalogueSearchResult,
  CatalogueVariableDetail,
  CatalogueVariableSummary,
  CohortLabApi,
} from '@cohortlab/contracts';
import { useEffect, useState } from 'react';
import type { FormEvent, JSX } from 'react';

interface CatalogueWorkspaceProps {
  api: CohortLabApi;
  ready: boolean;
  isIngesting: boolean;
  onAttach(): void;
}

interface TreeBranchProps {
  nodes: CatalogueHierarchyNode[];
  childrenByParent: Map<string, CatalogueHierarchyNode[]>;
  expanded: Set<string>;
  selectedNodeId: string | null;
  onToggle(node: CatalogueHierarchyNode): void;
  onSelect(node: CatalogueHierarchyNode): void;
}

function provenanceLabel(node: CatalogueHierarchyNode): string {
  return node.membershipProvenance === 'investigator-direct'
    ? 'Source · direct'
    : 'Source · descendant union';
}

function TreeBranches(props: TreeBranchProps): JSX.Element {
  return (
    <ul className="hierarchy-tree-list">
      {props.nodes.map((node) => {
        const isExpanded = props.expanded.has(node.nodeId);
        const children = props.childrenByParent.get(node.nodeId) ?? [];
        return (
          <li key={node.nodeId}>
            <div className={node.nodeId === props.selectedNodeId ? 'tree-row selected' : 'tree-row'}>
              {node.nodeType === 'leaf' ? (
                <span className="tree-spacer" aria-hidden="true" />
              ) : (
                <button
                  type="button"
                  className="tree-toggle"
                  aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${node.title}`}
                  aria-expanded={isExpanded}
                  onClick={() => props.onToggle(node)}
                >
                  {isExpanded ? '−' : '+'}
                </button>
              )}
              <button type="button" className="tree-node-button" onClick={() => props.onSelect(node)}>
                <span>{node.title}</span>
                <small>{node.expectedCount.toLocaleString()}</small>
              </button>
            </div>
            {isExpanded && children.length > 0 ? (
              <TreeBranches {...props} nodes={children} />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function VariableCard({
  variable,
  selected,
  onSelect,
}: {
  variable: CatalogueVariableSummary;
  selected: boolean;
  onSelect(): void;
}): JSX.Element {
  return (
    <button
      type="button"
      className={selected ? 'variable-result-card selected' : 'variable-result-card'}
      onClick={onSelect}
    >
      <span className="variable-rnum">{variable.rnum}</span>
      <strong>{variable.description || variable.questionName || 'Untitled variable'}</strong>
      <span className="variable-meta">{variable.year || 'No year'} · {variable.variableType}</span>
      {variable.universeExcerpt ? <p>{variable.universeExcerpt}</p> : null}
    </button>
  );
}

function VariableInspector({ variable }: { variable: CatalogueVariableDetail | null }): JSX.Element {
  if (!variable) {
    return (
      <aside className="catalogue-documentation empty" aria-label="Variable documentation">
        <p className="eyebrow">Documentation inspector</p>
        <h2>Select a variable</h2>
        <p>Review exact wording, universe, codes, and source hierarchy membership here.</p>
      </aside>
    );
  }

  return (
    <aside className="catalogue-documentation" aria-label="Variable documentation">
      <header>
        <p className="eyebrow">Exact source variable</p>
        <span className="variable-rnum large">{variable.rnum}</span>
        <h2>{variable.description || variable.questionName}</h2>
        <p className="documentation-meta">{variable.year || 'No year'} · {variable.variableType} variable</p>
      </header>

      <section>
        <h3>Question name</h3>
        <p>{variable.questionName || variable.originalQuestionName || 'Not recorded'}</p>
      </section>
      <section>
        <h3>Question text</h3>
        <p>{variable.questionText || 'No separate question text is recorded.'}</p>
      </section>
      <section className="universe-section">
        <h3>Universe / skip logic</h3>
        <p>{variable.universeText || 'No explicit universe text is recorded.'}</p>
      </section>
      <section>
        <h3>Answer codes</h3>
        {variable.valueLabels.length > 0 ? (
          <div className="value-label-table">
            {variable.valueLabels.map((label, index) => (
              <div key={`${label.value}-${label.label}-${index}`}>
                <code>{label.value}</code><span>{label.label}</span><small>n={label.count.toLocaleString()}</small>
              </div>
            ))}
            {variable.valueLabelsTruncated ? <p>Additional codes are omitted from this bounded view.</p> : null}
          </div>
        ) : <p>No labelled answer codes were parsed.</p>}
      </section>
      <section>
        <h3>Official hierarchy</h3>
        {variable.hierarchy.length > 0 ? variable.hierarchy.map((node) => (
          <div className="hierarchy-path-card" key={node.nodeId}>
            <p>{node.path.join(' / ')}</p>
            <span className="provenance-badge">{provenanceLabel(node)}</span>
          </div>
        )) : <p>No official leaf membership is recorded.</p>}
      </section>
      <section>
        <h3>Source excerpt</h3>
        <pre className="codebook-excerpt">{variable.codebookExcerpt}</pre>
        {variable.codebookExcerptTruncated ? <p>The excerpt is capped at 12,000 characters.</p> : null}
      </section>
    </aside>
  );
}

export function CatalogueWorkspace({
  api,
  ready,
  isIngesting,
  onAttach,
}: CatalogueWorkspaceProps): JSX.Element {
  const [roots, setRoots] = useState<CatalogueHierarchyNode[]>([]);
  const [childrenByParent, setChildrenByParent] = useState(new Map<string, CatalogueHierarchyNode[]>());
  const [expanded, setExpanded] = useState(new Set<string>());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [nodeVariables, setNodeVariables] = useState<CatalogueNodeVariablesResult | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [searchResult, setSearchResult] = useState<CatalogueSearchResult | null>(null);
  const [selectedVariable, setSelectedVariable] = useState<CatalogueVariableDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void api.catalogue.roots().then((result) => {
      if (cancelled) return;
      if (result.ok) setRoots(result.data);
      else setError(result.error.message);
    });
    return () => {
      cancelled = true;
    };
  }, [api, ready]);

  const toggleNode = async (node: CatalogueHierarchyNode): Promise<void> => {
    const isOpen = expanded.has(node.nodeId);
    if (isOpen) {
      setExpanded((current) => {
        const next = new Set(current);
        next.delete(node.nodeId);
        return next;
      });
      return;
    }
    if (!childrenByParent.has(node.nodeId)) {
      const result = await api.catalogue.children({ nodeId: node.nodeId });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setChildrenByParent((current) => new Map(current).set(node.nodeId, result.data));
    }
    setExpanded((current) => new Set(current).add(node.nodeId));
  };

  const browseNode = async (node: CatalogueHierarchyNode, offset = 0): Promise<void> => {
    setSelectedNodeId(node.nodeId);
    setSearchResult(null);
    setIsLoading(true);
    setError(null);
    const result = await api.catalogue.nodeVariables({ nodeId: node.nodeId, offset, limit: 40 });
    if (result.ok) setNodeVariables(result.data);
    else setError(result.error.message);
    setIsLoading(false);
  };

  const search = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!searchQuery.trim()) return;
    setIsLoading(true);
    setError(null);
    const result = await api.catalogue.search({
      query: searchQuery,
      limit: 24,
      ...(yearFrom ? { yearFrom: Number(yearFrom) } : {}),
      ...(yearTo ? { yearTo: Number(yearTo) } : {}),
    });
    if (result.ok) {
      setSearchResult(result.data);
      setNodeVariables(null);
      setSelectedNodeId(null);
    } else setError(result.error.message);
    setIsLoading(false);
  };

  const openVariable = async (rnum: string): Promise<void> => {
    setError(null);
    const result = await api.catalogue.variable({ rnum });
    if (result.ok) setSelectedVariable(result.data);
    else setError(result.error.message);
  };

  if (!ready) {
    return (
      <section className="catalogue-workspace catalogue-empty-state">
        <p className="eyebrow">Structured NLSY79 catalogue</p>
        <h2>Attach the official archive to browse metadata</h2>
        <p>The clean import indexes RNUMs, SDF, CDB, and the recovered Investigator tree. Respondent rows remain unopened.</p>
        <button type="button" onClick={onAttach} disabled={isIngesting}>
          {isIngesting ? 'Indexing metadata…' : 'Attach NLSY79 archive'}
        </button>
      </section>
    );
  }

  const visibleVariables = nodeVariables?.variables ?? [];
  return (
    <section className="catalogue-workspace" aria-label="NLSY79 catalogue">
      <aside className="catalogue-hierarchy" aria-label="Official Investigator hierarchy">
        <header>
          <p className="eyebrow">Official Investigator hierarchy</p>
          <h2>Browse NLSY79</h2>
          <p>768 source nodes · 12 roots · no inferred replacement</p>
        </header>
        <TreeBranches
          nodes={roots}
          childrenByParent={childrenByParent}
          expanded={expanded}
          selectedNodeId={selectedNodeId}
          onToggle={(node) => void toggleNode(node)}
          onSelect={(node) => void browseNode(node)}
        />
      </aside>

      <section className="catalogue-results">
        <header className="catalogue-results-header">
          <div>
            <p className="eyebrow">Metadata retrieval</p>
            <h2>{searchResult ? `Results for “${searchResult.query}”` : nodeVariables?.node.title ?? 'Search or choose a category'}</h2>
          </div>
          <form className="catalogue-search" onSubmit={(event) => void search(event)}>
            <label htmlFor="catalogue-query">Search documentation, universe, question name, or RNUM</label>
            <div>
              <input
                id="catalogue-query"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="e.g. birth control, expected children, R07746.00"
              />
              <select aria-label="From survey year" value={yearFrom} onChange={(event) => setYearFrom(event.target.value)}>
                <option value="">From year</option>
                {Array.from({ length: 44 }, (_, index) => 1979 + index).map((year) => (
                  <option value={year} key={year}>{year}</option>
                ))}
              </select>
              <select aria-label="To survey year" value={yearTo} onChange={(event) => setYearTo(event.target.value)}>
                <option value="">To year</option>
                {Array.from({ length: 44 }, (_, index) => 1979 + index).map((year) => (
                  <option value={year} key={year}>{year}</option>
                ))}
              </select>
              <button type="submit" disabled={isLoading || !searchQuery.trim()}>Search</button>
            </div>
          </form>
        </header>

        {error ? <div className="error-banner" role="alert">{error}</div> : null}
        {isLoading ? <p className="catalogue-loading" role="status">Retrieving bounded metadata…</p> : null}

        <div className="catalogue-results-scroll">
          {searchResult ? (
            <>
              <p className="result-summary">
                {searchResult.returnedVariableCount} exact variables shown in source categories
                {searchResult.truncated ? ' · additional matches omitted' : ''}
              </p>
              {searchResult.groups.map((group) => (
                <section className="search-family-group" key={group.node.nodeId}>
                  <header>
                    <div>
                      <span className="provenance-badge">{provenanceLabel(group.node)}</span>
                      <h3>{group.node.title}</h3>
                      <p>{group.node.path.join(' / ')}</p>
                    </div>
                    <button type="button" onClick={() => void browseNode(group.node)}>Browse {group.node.expectedCount.toLocaleString()}</button>
                  </header>
                  <div className="variable-result-grid">
                    {group.variables.map((variable) => (
                      <VariableCard
                        key={variable.rnum}
                        variable={variable}
                        selected={selectedVariable?.rnum === variable.rnum}
                        onSelect={() => void openVariable(variable.rnum)}
                      />
                    ))}
                  </div>
                </section>
              ))}
              {searchResult.ungroupedVariables.length > 0 ? (
                <section className="search-family-group ungrouped-results">
                  <header>
                    <div>
                      <span className="provenance-badge neutral">Source metadata</span>
                      <h3>Outside recovered leaf membership</h3>
                      <p>These exact archive variables remain searchable; CohortLab does not invent a hierarchy assignment.</p>
                    </div>
                  </header>
                  <div className="variable-result-grid">
                    {searchResult.ungroupedVariables.map((variable) => (
                      <VariableCard
                        key={variable.rnum}
                        variable={variable}
                        selected={selectedVariable?.rnum === variable.rnum}
                        onSelect={() => void openVariable(variable.rnum)}
                      />
                    ))}
                  </div>
                </section>
              ) : null}
              {searchResult.groups.length === 0 && searchResult.ungroupedVariables.length === 0 ? (
                <div className="no-results"><h3>No metadata matched</h3><p>Try a broader concept, exact RNUM, or hierarchy browse.</p></div>
              ) : null}
            </>
          ) : nodeVariables ? (
            <>
              <div className="node-result-context">
                <span className="provenance-badge">{provenanceLabel(nodeVariables.node)}</span>
                <p>{nodeVariables.node.path.join(' / ')}</p>
                <strong>{nodeVariables.total.toLocaleString()} variables</strong>
              </div>
              <div className="variable-result-grid">
                {visibleVariables.map((variable) => (
                  <VariableCard
                    key={variable.rnum}
                    variable={variable}
                    selected={selectedVariable?.rnum === variable.rnum}
                    onSelect={() => void openVariable(variable.rnum)}
                  />
                ))}
              </div>
              <div className="pagination-controls">
                <button
                  type="button"
                  disabled={nodeVariables.offset === 0}
                  onClick={() => void browseNode(nodeVariables.node, Math.max(0, nodeVariables.offset - nodeVariables.limit))}
                >Previous</button>
                <span>{nodeVariables.offset + 1}–{Math.min(nodeVariables.offset + nodeVariables.limit, nodeVariables.total)} of {nodeVariables.total.toLocaleString()}</span>
                <button
                  type="button"
                  disabled={nodeVariables.offset + nodeVariables.limit >= nodeVariables.total}
                  onClick={() => void browseNode(nodeVariables.node, nodeVariables.offset + nodeVariables.limit)}
                >Next</button>
              </div>
            </>
          ) : (
            <div className="catalogue-intro">
              <span className="intro-index">01</span>
              <h3>Start with structure, then inspect exact variables</h3>
              <p>Browse the recovered Investigator tree or search across titles, question text, universes, and answer-code documentation. Every result retains its source provenance.</p>
            </div>
          )}
        </div>
      </section>

      <VariableInspector variable={selectedVariable} />
    </section>
  );
}
