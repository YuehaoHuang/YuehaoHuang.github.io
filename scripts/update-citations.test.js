import test from "node:test";
import assert from "node:assert/strict";
import { refreshCitations } from "./update-citations.js";

const paper = { id: "demo", title: "Example paper", doi: "10.1234/Demo", pdfUrl: "https://arxiv.org/pdf/2501.12345v2" };
const published = { paperId: "a".repeat(40), citationCount: 0, externalIds: { DOI: paper.doi } };
const preprint = { paperId: "b".repeat(40), citationCount: 13, externalIds: { ArXiv: "2501.12345" } };
const prior = { paperId: published.paperId, citationCount: 8, sourceId: "DOI:10.1234/demo" };

test("matches identifiers across author pages and prefers the published record even if its count dropped to zero", async () => {
  const calls = [];
  const { snapshot, updated } = await refreshCitations([paper], { demo: prior }, "12", async path => {
    calls.push(path);
    return calls.length === 1 ? { data: [preprint], next: 100 } : { data: [published] };
  });
  assert.equal(calls.length, 2);
  assert.match(calls[1], /offset=100/);
  assert.equal(updated, 1);
  assert.deepEqual(snapshot.demo, { ...prior, citationCount: 0 });
});

test("matches a paper outside the profile by arXiv when the DOI is absent from the batch", async () => {
  const { snapshot } = await refreshCitations([paper], {}, "12", async (path, ids) => {
    if (!ids) return { data: [{ ...published, externalIds: {}, title: paper.title }] };
    assert.deepEqual(ids, ["DOI:10.1234/demo", "ARXIV:2501.12345"]);
    return [null, preprint];
  });
  assert.deepEqual(snapshot.demo, { paperId: preprint.paperId, citationCount: 13, sourceId: "ARXIV:2501.12345" });
});

test("preserves known counts on a partial outage and discards removed or reassigned publications", async () => {
  const unchanged = { ...paper, id: "previous" };
  const reassigned = { id: "repurposed", doi: "10.1234/another" };
  const current = { id: "new", doi: "10.1234/new" };
  const { snapshot, updated } = await refreshCitations([unchanged, reassigned, current], {
    previous: prior, removed: prior, repurposed: prior,
  }, "12", async (path, ids) => {
    if (ids) throw new Error("HTTP 429");
    return { data: [{ ...published, externalIds: { DOI: current.doi } }] };
  });
  assert.equal(updated, 1);
  assert.deepEqual(Object.keys(snapshot), ["previous", "new"]);
  assert.deepEqual(snapshot.previous, prior);
  assert.equal(snapshot.new.citationCount, 0);
});
