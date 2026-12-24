import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { paperPreviewFixtures } from "./fixtures/paper-previews.js";

test("all custom layouts and a new paper without preview data render", async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom", optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { default: Preview } = await server.ssrLoadModule("/src/components/PublicationPreview.jsx");
    const { publications, publicationPreviews } = await server.ssrLoadModule("/src/siteConfig.js");
    function checkPaper(paper, papers) {
      const html = renderToStaticMarkup(React.createElement(Preview, {
        paper, papers, onChange() {}, onClose() {}, onCopy() {},
      }));
      assert.match(html, /<dialog/);
      assert.doesNotMatch(html, /NaN|undefined/);
      const label = renderToStaticMarkup(publicationPreviews[paper.id]?.labels?.abstract ?? "Original abstract");
      assert.ok(html.includes(`<summary>${label} <span>+</span></summary>`));
      assert.equal((html.match(/id="study-abstract"/g) || []).length, 1);
      assert.ok(html.indexOf('id="study-abstract"') < html.indexOf('class="study-bottom"'));
      if (html.includes('aria-label="Method overview"')) assert.ok(html.indexOf('id="study-abstract"') < html.indexOf('aria-label="Method overview"'));
      if (paper.pdfUrl) {
        assert.match(html, /aria-haspopup="dialog"[^>]*>.*?Paper<\/button>/);
      } else {
        const paperLink = html.match(/<a href="([^"]+)" target="_blank" rel="noreferrer"><svg[^>]*>.*?<\/svg>Paper<\/a>/);
        assert.equal(paperLink?.[1], renderToStaticMarkup(paper.link));
      }
      return html;
    }
    for (const paper of publications) checkPaper(paper, publications);
    const { papers, previews } = paperPreviewFixtures();
    Object.assign(publicationPreviews, previews);
    delete publicationPreviews.basic;
    const rendered = Object.fromEntries(papers.map(paper => [paper.id, checkPaper(paper, papers)]));
    assert.match(rendered.basic, /study--basic/);
    assert.match(rendered.basic, /<details[^>]*open/);
    assert.doesNotMatch(rendered.basic, /class="study-results"/);
    assert.match(rendered.narrative, /study--narrative/);
    assert.match(rendered.narrative, /Research question/);
    assert.match(rendered.narrative, /filter:none/);
    assert.match(rendered.narrative, /<details[^>]*open/);
    assert.doesNotMatch(rendered.narrative, /class="study-results"/);
    assert.match(rendered.comparison, /class="study-comparison"/);
    assert.match(rendered.budget, /class="budget-chart"/);
    assert.match(rendered.challenge, /class="challenge-method-notes"/);
  } finally {
    await server.close();
  }
});
