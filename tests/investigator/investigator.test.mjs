import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  InvestigatorClient,
  compactToArchiveRnum,
  deriveMemberships,
  parseHierarchyLabel,
  parseResultCount,
  parseResultRnums,
  validateHierarchy,
} from "../../scripts/investigator/lib.mjs";

const hierarchyPath = new URL(
  "../../data/metadata/nlsy79/investigator/hierarchy.json",
  import.meta.url,
);

test("validates the recovered official hierarchy topology", async () => {
  const raw = JSON.parse(await readFile(hierarchyPath, "utf8"));
  const hierarchy = validateHierarchy(raw);

  assert.equal(hierarchy.nodes.length, 768);
  assert.equal(hierarchy.roots.length, 12);
  assert.equal(hierarchy.leaves.length, 571);
  assert.equal(hierarchy.maxDepth, 5);
  assert.deepEqual(
    hierarchy.byId.get("142649"),
    {
      id: "142649",
      parent: "142646",
      label: "Birth control(412 variables)",
      title: "Birth control",
      expectedCount: 412,
      sourceOrder: 306,
    },
  );
});

test("parses hierarchy counts, Investigator result HTML, and both RNUM forms", () => {
  assert.deepEqual(parseHierarchyLabel("Created variables(58,398 variables)"), {
    title: "Created variables",
    expectedCount: 58_398,
  });
  assert.equal(parseResultCount(" 1,234\r\n"), 1_234);
  assert.deepEqual(
    parseResultRnums(`
      <input type="checkbox" name="vbl[]" value="R0774600">
      <input value='T4517317' checked name='vbl[]' type='checkbox'>
      <input type="hidden" name="not-a-variable" value="R0000100">
      <input name="vbl[]" value="R0774600">
    `),
    ["R0774600", "T4517317"],
  );
  assert.equal(compactToArchiveRnum("R0774600"), "R07746.00");
  assert.equal(compactToArchiveRnum("T4517317"), "T45173.17");
});

test("derives internal memberships by set union while preserving node edges", () => {
  const hierarchy = validateHierarchy([
    { id: "1", parent: "#", label: "Root(3 variables)" },
    { id: "2", parent: "1", label: "First(2 variables)" },
    { id: "3", parent: "1", label: "Second(2 variables)" },
  ]);
  const result = deriveMemberships(hierarchy, new Map([
    ["2", ["R0000100", "R0000200"]],
    ["3", ["R0000200", "R0000300"]],
  ]));

  assert.deepEqual([...result.memberships.get("1")].sort(), ["R0000100", "R0000200", "R0000300"]);
  assert.equal(result.validations.every((item) => item.status === "passed"), true);
  assert.equal(
    result.validations.find((item) => item.nodeId === "1").membershipProvenance,
    "investigator-descendant-union",
  );
});

test("reports, rather than conceals, a hierarchy membership mismatch", () => {
  const hierarchy = validateHierarchy([
    { id: "1", parent: "#", label: "Root(2 variables)" },
    { id: "2", parent: "1", label: "Leaf(1 variable)" },
  ]);
  const result = deriveMemberships(hierarchy, new Map([["2", ["R0000100"]]]));
  assert.deepEqual(
    result.validations.filter((item) => item.status === "failed").map((item) => item.nodeId),
    ["1"],
  );
});

test("replays the public TREENODE request with a guest session and CSRF token", async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).endsWith("/pages/login?p=timeout")) {
      return new Response("login", { headers: { "set-cookie": "JSESSIONID=test-session; Path=/" } });
    }
    if (String(url).endsWith("/pages/search")) return new Response("search");
    if (String(url).includes("/pages/search?s=NLSY79")) {
      return new Response(`
        <meta content="test-token" name="_csrf">
        <meta name="_csrf_header" content="X-CSRF-TOKEN">
        <option value="343.18">NLSY79 (1979-2022)</option>
      `);
    }
    if (String(url).endsWith("/rest/search/preference-set")) return new Response("");
    if (String(url).endsWith("/rest/search/results/count")) return new Response("2");
    if (String(url).endsWith("/rest/search/results-html")) {
      return new Response(`
        <input name="vbl[]" value="R0000100">
        <input name="vbl[]" value="R0000200">
      `);
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const client = new InvestigatorClient({ fetchImpl, delayMs: 0, jitterMs: 0, maxRetries: 0 });
  assert.equal(await client.countForNode("142649"), 2);
  assert.deepEqual(await client.pageForNode("142649", 1), ["R0000100", "R0000200"]);

  assert.equal(calls.length, 6);
  const preferenceRequest = calls[3];
  assert.equal(new URLSearchParams(preferenceRequest.init.body).get("pref"), "all");
  const countRequest = calls[4];
  assert.equal(countRequest.init.headers["X-CSRF-TOKEN"], "test-token");
  assert.match(countRequest.init.headers.Cookie, /JSESSIONID=test-session/);
  assert.equal(new URLSearchParams(countRequest.init.body).get("criteria"), "TREENODE|EQ|142649");
  const pageRequest = calls[5];
  assert.equal(new URLSearchParams(pageRequest.init.body).get("sortKey"), "RNUM");
  assert.equal(new URLSearchParams(pageRequest.init.body).get("page"), "1");
});
