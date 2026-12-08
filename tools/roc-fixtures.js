#!/usr/bin/env node
"use strict";

// Copies fixtures unchanged from the Roc compiler repository at the commit a
// Roc nightly was built from, and records where they came from in source.json.
// Usage: node tools/roc-fixtures.js <nightly-tag | latest>

const fs = require("node:fs");
const path = require("node:path");

const directory = path.join(__dirname, "../test/fixtures/roc-compiler");
// Fixture name -> path in the Roc repository.
const files = {
  "Builtin.roc": "src/build/roc/Builtin.roc",
  "all_syntax_test.roc": "test/echo/all_syntax_test.roc",
  LICENSE: "LICENSE",
};
const rawUrl = (commit, upstreamPath) =>
  `https://raw.githubusercontent.com/roc-lang/roc/${commit}/${upstreamPath}`;

async function fetchOk(url, json = false) {
  const headers = { "User-Agent": "tree-sitter-roc-fixtures" };
  if (json) headers.Accept = "application/vnd.github+json";
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response;
}

async function update(requested) {
  const api = "https://api.github.com/repos";
  const release = await (await fetchOk(requested === "latest"
    ? `${api}/roc-lang/nightlies/releases/latest`
    : `${api}/roc-lang/nightlies/releases/tags/${encodeURIComponent(requested)}`, true)).json();
  const short = /^nightly-\d{4}-\d{2}-\d{2}-([0-9a-f]{7,40})(?:-safe)?$/.exec(release.tag_name)?.[1];
  if (!short) throw new Error(`${release.tag_name} is not a nightly-YYYY-MM-DD-<commit> tag`);
  const commit = (await (await fetchOk(`${api}/roc-lang/roc/commits/${short}`, true)).json()).sha;

  // Download everything before writing anything.
  const contents = {};
  for (const [name, upstreamPath] of Object.entries(files)) {
    contents[name] = Buffer.from(await (await fetchOk(rawUrl(commit, upstreamPath))).arrayBuffer());
  }
  fs.mkdirSync(directory, { recursive: true });
  for (const [name, bytes] of Object.entries(contents)) fs.writeFileSync(path.join(directory, name), bytes);
  const source = {
    repository: "https://github.com/roc-lang/roc",
    commit,
    release: release.tag_name,
    releaseUrl: release.html_url,
    license: "UPL-1.0",
    files: Object.fromEntries(Object.entries(files).map(([name, upstreamPath]) =>
      [name, rawUrl(commit, upstreamPath)])),
  };
  fs.writeFileSync(path.join(directory, "source.json"), `${JSON.stringify(source, null, 2)}\n`);
  console.log(`Copied ${Object.keys(files).join(", ")} from roc-lang/roc ${commit} (${release.tag_name}).`);
}

const args = process.argv.slice(2);
if (args.length !== 1 || args[0].startsWith("-")) {
  console.error("Usage: node tools/roc-fixtures.js <nightly-tag | latest>");
  process.exitCode = 2;
} else {
  update(args[0]).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
