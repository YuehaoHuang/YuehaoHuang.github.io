import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("old homepage links reach the matching section or CV in local previews", async () => {
  const server = await createServer({
    // The publication preview test also starts Vite in a parallel Node process.
    cacheDir: "node_modules/.vite-legacy-pages-test",
    server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    await server.listen();
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    for (const page of ["cv", "news", "publications", "projects"]) {
      for (const suffix of ["", "/", "/index.html", "/?ref=old"]) {
        const url = new URL(`/${page}${suffix}`, origin);
        const response = await fetch(url, { headers: { Accept: "text/html" } });
        assert.equal(response.status, 200, url.href);
        const html = await response.text();
        const target = html.match(/http-equiv="refresh" content="0; url=([^"]+)"/i)?.[1];
        assert.ok(target, url.href);
        assert.equal(new URL(target, url).href, `${origin}/#${page}`);
        assert.ok(html.includes(`href="${target}"`), "Manual fallback link");
      }
    }
    const home = await fetch(origin);
    assert.match(await home.text(), /<div id="root">/);
  } finally {
    await server.close();
  }
});
