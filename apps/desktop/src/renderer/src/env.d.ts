import type { CohortLabApi } from "@cohortlab/contracts";

declare global {
  interface Window {
    cohortLab: CohortLabApi;
  }
}

export {};
