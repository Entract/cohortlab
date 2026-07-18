import type {
  CatalogueHierarchyNode,
  CatalogueNodeVariablesResult,
  CatalogueSearchResult,
  CatalogueVariableDetail,
} from '@cohortlab/catalogue';
import { CatalogueStore } from '@cohortlab/catalogue';

export class CatalogueService {
  constructor(private readonly store: CatalogueStore) {}

  roots(): CatalogueHierarchyNode[] {
    return this.store.listHierarchyRoots();
  }

  children(nodeId: string): CatalogueHierarchyNode[] {
    return this.store.listHierarchyChildren(nodeId);
  }

  nodeVariables(nodeId: string, offset: number, limit: number): CatalogueNodeVariablesResult {
    return this.store.listNodeVariables(nodeId, offset, limit);
  }

  search(query: string, limit: number, yearFrom?: number, yearTo?: number): CatalogueSearchResult {
    return this.store.search(query, limit, yearFrom, yearTo);
  }

  variable(rnum: string): CatalogueVariableDetail {
    const variable = this.store.getVariable(rnum);
    if (!variable) throw new Error(`Variable not found: ${rnum}`);
    return variable;
  }
}
