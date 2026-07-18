import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export const DEFAULT_BASE_URL = "https://www.nlsinfo.org/investigator";
export const DEFAULT_STUDY = "NLSY79";
export const DEFAULT_SUBSTUDY_ID = "343.18";
export const RESULTS_PAGE_SIZE = 250;

export function parseHierarchyLabel(label) {
  const match = /^(.*)\(([\d,]+)\s+variables?\)\s*$/.exec(label);
  if (!match) {
    throw new Error(`Hierarchy label has no variable count: ${label}`);
  }

  return {
    title: match[1].trim(),
    expectedCount: Number.parseInt(match[2].replaceAll(",", ""), 10),
  };
}

export function validateHierarchy(rawNodes) {
  if (!Array.isArray(rawNodes) || rawNodes.length === 0) {
    throw new Error("Hierarchy must be a non-empty JSON array");
  }

  const nodes = rawNodes.map((rawNode, sourceOrder) => {
    if (!rawNode || typeof rawNode !== "object") {
      throw new Error(`Hierarchy item ${sourceOrder} is not an object`);
    }

    const id = String(rawNode.id ?? "");
    const parent = String(rawNode.parent ?? "");
    const label = String(rawNode.label ?? "");
    if (!/^\d+$/.test(id)) {
      throw new Error(`Invalid hierarchy node id at item ${sourceOrder}: ${id}`);
    }
    if (parent !== "#" && !/^\d+$/.test(parent)) {
      throw new Error(`Invalid parent for hierarchy node ${id}: ${parent}`);
    }

    const { title, expectedCount } = parseHierarchyLabel(label);
    return { id, parent, label, title, expectedCount, sourceOrder };
  });

  const byId = new Map();
  for (const node of nodes) {
    if (byId.has(node.id)) {
      throw new Error(`Duplicate hierarchy node id: ${node.id}`);
    }
    byId.set(node.id, node);
  }

  const children = new Map(nodes.map((node) => [node.id, []]));
  const roots = [];
  for (const node of nodes) {
    if (node.parent === "#") {
      roots.push(node);
      continue;
    }
    if (!byId.has(node.parent)) {
      throw new Error(`Hierarchy node ${node.id} has missing parent ${node.parent}`);
    }
    children.get(node.parent).push(node);
  }

  const visited = new Set();
  const visiting = new Set();
  let maxDepth = 0;
  function visit(node, depth) {
    if (visiting.has(node.id)) {
      throw new Error(`Hierarchy cycle detected at node ${node.id}`);
    }
    if (visited.has(node.id)) return;
    visiting.add(node.id);
    maxDepth = Math.max(maxDepth, depth);
    for (const child of children.get(node.id)) visit(child, depth + 1);
    visiting.delete(node.id);
    visited.add(node.id);
  }
  for (const root of roots) visit(root, 0);
  if (visited.size !== nodes.length) {
    const disconnected = nodes.filter((node) => !visited.has(node.id)).map((node) => node.id);
    throw new Error(`Hierarchy has disconnected or cyclic nodes: ${disconnected.join(", ")}`);
  }

  const leaves = nodes.filter((node) => children.get(node.id).length === 0);
  return { nodes, byId, children, roots, leaves, maxDepth };
}

export function compactToArchiveRnum(rnum) {
  const match = /^([A-Z])(\d{3,})$/.exec(rnum);
  if (!match) throw new Error(`Invalid compact RNUM: ${rnum}`);
  const digits = match[2];
  return `${match[1]}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

function decodeHtmlAttribute(value) {
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

function parseAttributes(tag) {
  const attributes = new Map();
  const pattern = /([^\s=<>]+)\s*=\s*(["'])(.*?)\2/g;
  for (const match of tag.matchAll(pattern)) {
    attributes.set(match[1].toLowerCase(), decodeHtmlAttribute(match[3]));
  }
  return attributes;
}

export function parseResultRnums(html) {
  const rnums = [];
  for (const match of html.matchAll(/<input\b[^>]*>/gi)) {
    const attributes = parseAttributes(match[0]);
    if (attributes.get("name") !== "vbl[]") continue;
    const rnum = attributes.get("value") ?? "";
    if (!/^[A-Z]\d+$/.test(rnum)) {
      throw new Error(`Investigator returned an invalid RNUM value: ${rnum}`);
    }
    rnums.push(rnum);
  }
  return [...new Set(rnums)];
}

export function parseResultCount(body) {
  const match = /^\s*([\d,]+)\s*$/.exec(body);
  if (!match) throw new Error(`Could not parse Investigator result count: ${body.slice(0, 120)}`);
  return Number.parseInt(match[1].replaceAll(",", ""), 10);
}

function parseMetaContent(html, name) {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = parseAttributes(match[0]);
    if (attributes.get("name") === name && attributes.has("content")) {
      return attributes.get("content");
    }
  }
  return undefined;
}

function setCookieHeaders(headers) {
  if (typeof headers.getSetCookie === "function") return headers.getSetCookie();
  const combined = headers.get("set-cookie");
  return combined ? combined.split(/,(?=\s*[^;,=]+=[^;,]+)/) : [];
}

class CookieJar {
  #cookies = new Map();

  capture(headers) {
    for (const header of setCookieHeaders(headers)) {
      const pair = header.split(";", 1)[0];
      const separator = pair.indexOf("=");
      if (separator <= 0) continue;
      this.#cookies.set(pair.slice(0, separator).trim(), pair.slice(separator + 1).trim());
    }
  }

  header() {
    return [...this.#cookies].map(([name, value]) => `${name}=${value}`).join("; ");
  }
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export class InvestigatorClient {
  #baseUrl;
  #study;
  #fetch;
  #delayMs;
  #jitterMs;
  #maxRetries;
  #lastRequestAt = 0;
  #session;

  constructor({
    baseUrl = DEFAULT_BASE_URL,
    study = DEFAULT_STUDY,
    fetchImpl = globalThis.fetch,
    delayMs = 750,
    jitterMs = 250,
    maxRetries = 5,
  } = {}) {
    if (typeof fetchImpl !== "function") throw new Error("A Fetch API implementation is required");
    this.#baseUrl = baseUrl.replace(/\/$/, "");
    this.#study = study;
    this.#fetch = fetchImpl;
    this.#delayMs = delayMs;
    this.#jitterMs = jitterMs;
    this.#maxRetries = maxRetries;
  }

  get sourceDescription() {
    return {
      baseUrl: this.#baseUrl,
      searchUrl: `${this.#baseUrl}/pages/search?s=${encodeURIComponent(this.#study)}`,
      countEndpoint: `${this.#baseUrl}/rest/search/results/count`,
      resultsEndpoint: `${this.#baseUrl}/rest/search/results-html`,
      criterion: "TREENODE|EQ|<node-id>",
      variableLevelPreference: "all",
      resultsPageSize: RESULTS_PAGE_SIZE,
    };
  }

  async #pace(extraDelayMs = 0) {
    const jitter = this.#jitterMs > 0 ? Math.floor(Math.random() * (this.#jitterMs + 1)) : 0;
    const earliest = this.#lastRequestAt + this.#delayMs + jitter + extraDelayMs;
    const wait = Math.max(0, earliest - Date.now());
    if (wait > 0) await sleep(wait);
    this.#lastRequestAt = Date.now();
  }

  async #get(url, jar) {
    await this.#pace();
    const response = await this.#fetch(url, {
      headers: {
        Accept: "text/html,application/xhtml+xml",
        Cookie: jar.header(),
        "User-Agent": "Mozilla/5.0 CohortLab-Investigator-Metadata-Exporter/1.0",
      },
      redirect: "follow",
    });
    jar.capture(response.headers);
    if (!response.ok) throw new Error(`Investigator session request failed: HTTP ${response.status} ${url}`);
    return response;
  }

  async #bootstrap() {
    const jar = new CookieJar();
    await this.#get(`${this.#baseUrl}/pages/login?p=timeout`, jar);
    await this.#get(`${this.#baseUrl}/pages/search`, jar);
    const searchUrl = `${this.#baseUrl}/pages/search?s=${encodeURIComponent(this.#study)}`;
    const response = await this.#get(searchUrl, jar);
    const html = await response.text();
    const csrfToken = parseMetaContent(html, "_csrf");
    const csrfHeader = parseMetaContent(html, "_csrf_header") ?? "X-CSRF-TOKEN";
    if (!csrfToken) throw new Error("Investigator search page did not provide a CSRF token");
    if (!html.includes(DEFAULT_SUBSTUDY_ID)) {
      throw new Error(`Investigator search page did not expose expected NLSY79 substudy ${DEFAULT_SUBSTUDY_ID}`);
    }
    await this.#pace();
    const preferenceResponse = await this.#fetch(`${this.#baseUrl}/rest/search/preference-set`, {
      method: "POST",
      headers: {
        Accept: "text/html, */*; q=0.01",
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        Cookie: jar.header(),
        Origin: new URL(this.#baseUrl).origin,
        Referer: searchUrl,
        "User-Agent": "Mozilla/5.0 CohortLab-Investigator-Metadata-Exporter/1.0",
        "X-Requested-With": "XMLHttpRequest",
        [csrfHeader]: csrfToken,
      },
      body: new URLSearchParams({ pref: "all" }).toString(),
      redirect: "follow",
    });
    jar.capture(preferenceResponse.headers);
    if (!preferenceResponse.ok) {
      throw new Error(`Could not enable Investigator All Variables preference: HTTP ${preferenceResponse.status}`);
    }
    await preferenceResponse.text();
    this.#session = { jar, csrfToken, csrfHeader, searchUrl };
  }

  async #post(path, form) {
    let lastError;
    for (let attempt = 0; attempt <= this.#maxRetries; attempt += 1) {
      try {
        if (!this.#session) await this.#bootstrap();
        const backoff = attempt === 0 ? 0 : Math.min(30_000, 750 * 2 ** (attempt - 1));
        await this.#pace(backoff);
        const session = this.#session;
        const response = await this.#fetch(`${this.#baseUrl}${path}`, {
          method: "POST",
          headers: {
            Accept: "text/html, */*; q=0.01",
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            Cookie: session.jar.header(),
            Origin: new URL(this.#baseUrl).origin,
            Referer: session.searchUrl,
            "User-Agent": "Mozilla/5.0 CohortLab-Investigator-Metadata-Exporter/1.0",
            "X-Requested-With": "XMLHttpRequest",
            [session.csrfHeader]: session.csrfToken,
          },
          body: form.toString(),
          redirect: "follow",
        });
        session.jar.capture(response.headers);
        const body = await response.text();
        const expired = response.status === 401 || response.status === 403 ||
          /\/pages\/login(?:\?|$)/.test(response.url) || /name=["']_csrf["']/.test(body) && /login/i.test(body);
        if (expired) {
          this.#session = undefined;
          throw new Error(`Investigator session expired (HTTP ${response.status})`);
        }
        if (response.status === 429 || response.status >= 500) {
          throw new Error(`Investigator transient response: HTTP ${response.status}`);
        }
        if (!response.ok) {
          throw new Error(`Investigator request failed: HTTP ${response.status}: ${body.slice(0, 160)}`);
        }
        return body;
      } catch (error) {
        lastError = error;
        if (attempt === this.#maxRetries) break;
      }
    }
    throw new Error(`Investigator request failed after ${this.#maxRetries + 1} attempts`, { cause: lastError });
  }

  async countForNode(nodeId) {
    const form = new URLSearchParams({ criteria: `TREENODE|EQ|${nodeId}`, gop: "AND" });
    return parseResultCount(await this.#post("/rest/search/results/count", form));
  }

  async pageForNode(nodeId, page) {
    const form = new URLSearchParams({
      criteria: `TREENODE|EQ|${nodeId}`,
      gop: "AND",
      sortKey: "RNUM",
      sortOrder: "ascending",
      page: String(page),
    });
    return parseResultRnums(await this.#post("/rest/search/results-html", form));
  }
}

export function deriveMemberships(hierarchy, leafMemberships) {
  const memberships = new Map();
  const validations = [];

  function visit(node) {
    const childNodes = hierarchy.children.get(node.id);
    let values;
    let provenance;
    if (childNodes.length === 0) {
      if (!leafMemberships.has(node.id)) {
        throw new Error(`Missing recovered memberships for leaf node ${node.id}`);
      }
      values = new Set(leafMemberships.get(node.id));
      provenance = "investigator-direct";
    } else {
      values = new Set();
      for (const child of childNodes) {
        for (const rnum of visit(child)) values.add(rnum);
      }
      provenance = "investigator-descendant-union";
    }

    memberships.set(node.id, values);
    validations.push({
      nodeId: node.id,
      title: node.title,
      nodeType: childNodes.length === 0 ? "leaf" : "internal",
      membershipProvenance: provenance,
      expectedCount: node.expectedCount,
      recoveredCount: values.size,
      status: values.size === node.expectedCount ? "passed" : "failed",
    });
    return values;
  }

  for (const root of hierarchy.roots) visit(root);
  return { memberships, validations };
}

export async function sha256File(path) {
  return createHash("sha256").update(await readFile(path)).digest("hex");
}

export async function writeJsonAtomic(path, value) {
  await mkdir(dirname(path), { recursive: true });
  const temporaryPath = `${path}.${process.pid}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(temporaryPath, path);
}

export async function readJsonIfPresent(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") return undefined;
    throw error;
  }
}
