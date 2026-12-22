import { readFile, rename, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { arxivId } from "../src/utils/arxivFeed.js";

const graph = "https://api.semanticscholar.org/graph/v1/";
const snapshotName = "semantic-scholar-citations.json";

function identifiers(paper) {
  const arxiv = arxivId(paper.link) || arxivId(paper.pdfUrl);
  return [paper.doi && `DOI:${paper.doi.toLowerCase()}`, arxiv && `ARXIV:${arxiv.toLowerCase()}`].filter(Boolean);
}

function validRecord(row) {
  return /^[a-f0-9]{40}$/i.test(row?.paperId) && Number.isSafeInteger(row.citationCount) && row.citationCount >= 0;
}

export async function refreshCitations(papers, previous, authorId, request) {
  const matches = new Map();
  const candidates = papers.map(paper => ({ id: paper.id, keys: identifiers(paper) }));
  try {
    if (authorId) {
      let offset = 0;
      while (offset !== null) {
        const query = new URLSearchParams({ limit: "100", fields: "title,externalIds,citationCount" });
        if (offset > 0) query.set("offset", offset);
        const page = await request(`author/${authorId}/papers?${query}`);
        for (const row of page.data) {
          if (!validRecord(row)) continue;
          const { DOI, ArXiv } = row.externalIds || {};
          if (DOI) matches.set(`DOI:${DOI.toLowerCase()}`, row);
          if (ArXiv) matches.set(`ARXIV:${ArXiv.toLowerCase()}`, row);
        }
        offset = Number.isSafeInteger(page.next) && page.next > offset ? page.next : null;
      }
    }

    // A paper can be indexed before it appears on the author's profile.
    const missing = candidates.filter(({ keys }) => !keys.some(key => matches.has(key)));
    const ids = [...new Set(missing.flatMap(({ keys }) => keys))];
    for (let start = 0; start < ids.length; start += 500) {
      const batch = ids.slice(start, start + 500);
      const rows = await request("paper/batch?fields=citationCount", batch);
      if (!Array.isArray(rows) || rows.length !== batch.length) throw new Error("Incomplete batch response");
      rows.forEach((row, index) => {
        if (validRecord(row)) matches.set(batch[index], row);
      });
    }
  } catch (error) {
    console.warn(`Semantic Scholar refresh incomplete: ${error.message}`);
  }

  const snapshot = {};
  let updated = 0;
  for (const { id, keys } of candidates) {
    const sourceId = keys.find(key => matches.has(key));
    if (sourceId) {
      const { paperId, citationCount } = matches.get(sourceId);
      snapshot[id] = { sourceId, paperId, citationCount };
      updated++;
    } else if (validRecord(previous[id]) && keys.includes(previous[id].sourceId)) {
      snapshot[id] = previous[id];
    }
  }
  return { snapshot, updated };
}

async function main() {
  const jsonFile = async path => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const papers = await jsonFile("../config/publications.json");
  const { semanticScholarAuthorId } = await jsonFile("../config/site.json");
  const file = new URL(`../public/${snapshotName}`, import.meta.url);
  const previous = await jsonFile(file);
  if (process.env.PAGES_BASE_URL) {
    // A clean Pages runner starts from the committed seed. Preserve newer published
    // counts if the API has an outage or temporarily omits a paper.
    const url = new URL(snapshotName, process.env.PAGES_BASE_URL.replace(/\/?$/, "/"));
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (response.ok) Object.assign(previous, await response.json());
    else if (response.status !== 404) throw new Error(`Cannot read previous citation snapshot: HTTP ${response.status}`);
  }

  const headers = {};
  if (process.env.SEMANTIC_SCHOLAR_API_KEY) headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY;
  let lastRequest = 0;
  async function request(path, ids) {
    await delay(Math.max(0, 1100 - (Date.now() - lastRequest)));
    lastRequest = Date.now();
    const response = await fetch(graph + path, {
      method: ids ? "POST" : "GET",
      headers: ids ? { ...headers, "Content-Type": "application/json" } : headers,
      body: ids ? JSON.stringify({ ids }) : undefined,
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status} (${path.split("?")[0]})`);
    return response.json();
  }
  const { snapshot, updated } = await refreshCitations(papers, previous, semanticScholarAuthorId, request);
  const temporary = new URL(`${snapshotName}.${process.pid}.tmp`, file);
  await writeFile(temporary, JSON.stringify(snapshot, null, 2) + "\n");
  await rename(temporary, file);
  console.log(`Semantic Scholar: ${updated}/${papers.length} publications refreshed, ${Object.keys(snapshot).length} have saved counts.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
