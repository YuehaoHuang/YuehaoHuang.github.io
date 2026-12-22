import test from "node:test";
import assert from "node:assert/strict";
import { loadConfigs, validateConfigs } from "./config-validation.js";
import { parseConfig } from "../src/utils/parseConfig.js";
import { paperPreviewFixtures } from "./fixtures/paper-previews.js";

function configWithTestPapers() {
  const { papers, previews } = paperPreviewFixtures();
  return { ...loadConfigs(), "publications.json": papers, "publication-previews.json": previews };
}

test("current configuration and asset references are valid", () => {
  assert.deepEqual(validateConfigs(loadConfigs()), []);
});
test("JSONC supports comments without corrupting strings", () => {
  const source = '{ // heading\n "url": "https://example.com/*keep*/", /* note */ "value": 1 }';
  assert.equal(parseConfig(source, "theme.jsonc", true).url, "https://example.com/*keep*/");
  assert.throws(() => parseConfig(source, "content.json"), /content.json:1:/);
  assert.throws(() => parseConfig('{"value":}', "broken.json"), /broken.json:1:/);
});
test("missing required fields report their file and location", () => {
  const config = loadConfigs();
  delete config["hero.json"].primaryLinks;
  assert.match(validateConfigs(config).join("\n"), /hero.json.*primaryLinks/);
});
test("duplicate publication IDs and unknown preview IDs are rejected", () => {
  const config = configWithTestPapers();
  config["publications.json"].push({ ...config["publications.json"][0] });
  config["publication-previews.json"].orphan = { template: "basic" };
  const errors = validateConfigs(config, () => true).join("\n");
  assert.match(errors, /duplicate ID/);
  assert.match(errors, /orphan: no publication/);
});
test("publications without custom previews are valid", () => {
  const config = loadConfigs();
  config["publication-previews.json"] = {};
  assert.deepEqual(validateConfigs(config), []);
});
test("missing assets and invalid chart values are rejected", () => {
  const config = configWithTestPapers();
  config["publication-previews.json"].comparison.rows[0].value = "2";
  const errors = validateConfigs(config, () => false).join("\n");
  assert.match(errors, /asset not found/);
  assert.match(errors, /rows\/0\/value/);
});
test("layout-specific fields and unknown keys are checked", () => {
  const config = configWithTestPapers();
  delete config["publication-previews.json"].budget.ablationRows;
  assert.match(validateConfigs(config, () => true).join("\n"), /ablationRows: required/);
  config["education.json"].enable = true;
  assert.match(validateConfigs(config, () => true).join("\n"), /additionalProperty.*enable/);
});

test("fixed templates support minimal basic, narrative and legacy layout configs", () => {
  const config = configWithTestPapers();
  const previews = config["publication-previews.json"];
  previews.basic = { template: "basic", abstractExpanded: true };
  assert.deepEqual(validateConfigs(config, () => true), []);
  const figure = previews.narrative.figure;
  delete previews.narrative.figure;
  assert.match(validateConfigs(config, () => true).join("\n"), /figure: required for narrative/);
  previews.narrative.figure = figure;
  previews.comparison.layout = previews.comparison.template;
  delete previews.comparison.template;
  assert.deepEqual(validateConfigs(config, () => true), []);
});
