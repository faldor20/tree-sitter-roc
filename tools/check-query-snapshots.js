#!/usr/bin/env node
"use strict";

// Runs the non-highlight queries over each test/fixtures/queries/*.roc fixture
// and compares the captures with the snapshot next to it (*.captures.txt).
// Highlights are tested by test/highlight through `tree-sitter test`.
// Pass --update to rewrite the snapshots after reviewing the change.
//
// Snapshot lines are `line:col-line:col capture  text`, 1-based. A capture is
// indented once for each capture of the same query that contains it, so scope
// nesting is visible.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const cli = path.join(root, "node_modules/.bin/tree-sitter");
const fixtures = path.join(root, "test/fixtures/queries");
const families = ["locals", "indents", "textobjects", "rainbows", "tags"];

const compare = (a, b) => a[0] - b[0] || a[1] - b[1];
const contains = (a, b) => compare(a.start, b.start) <= 0 && compare(a.end, b.end) >= 0;

function captures(family, sourcePath, lines) {
  const output = execFileSync(cli, ["query", "--captures", `queries/${family}.scm`, sourcePath], {
    cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  });
  const found = [...output.matchAll(/capture: \d+ - ([\w.-]+), start: \((\d+), (\d+)\), end: \((\d+), (\d+)\)/g)]
    .map((m) => ({ name: m[1], start: [+m[2], +m[3]], end: [+m[4], +m[5]] }));
  // Tree-sitter columns are bytes; show the first line of the captured text.
  for (const c of found) {
    const first = lines[c.start[0]].subarray(c.start[1], c.start[0] === c.end[0] ? c.end[1] : undefined).toString();
    c.text = c.start[0] === c.end[0] ? first : `${first.trimEnd()} …`;
  }
  return found.sort((a, b) => compare(a.start, b.start) || compare(b.end, a.end) || a.name.localeCompare(b.name));
}

function render(family, found) {
  const stack = [];
  const lines = found.map((c) => {
    while (stack.length && !contains(stack.at(-1), c)) stack.pop();
    const range = `${c.start[0] + 1}:${c.start[1] + 1}-${c.end[0] + 1}:${c.end[1] + 1}`;
    const line = `${"  ".repeat(stack.length)}${range} ${c.name}  ${c.text}`;
    stack.push(c);
    return line;
  });
  return `== ${family}\n${lines.join("\n")}\n`;
}

const update = process.argv.includes("--update");
const files = fs.readdirSync(fixtures).filter((name) => name.endsWith(".roc")).sort();
if (files.length === 0) throw new Error("no query fixtures found");
let failed = 0;
for (const name of files) {
  const sourcePath = path.join(fixtures, name);
  const snapshotPath = sourcePath.replace(/\.roc$/, ".captures.txt");
  const lines = fs.readFileSync(sourcePath, "utf8").split("\n").map((line) => Buffer.from(line));
  const rendered = families.map((family) => render(family, captures(family, sourcePath, lines))).join("\n");
  if (update) {
    fs.writeFileSync(snapshotPath, rendered);
  } else if (!fs.existsSync(snapshotPath) || fs.readFileSync(snapshotPath, "utf8") !== rendered) {
    failed++;
    console.error(`${name}: captures differ from ${path.basename(snapshotPath)}. Diff with:\n` +
      `  npm run queries:snapshot-update && git diff ${path.relative(root, snapshotPath)}`);
  }
}
if (failed) {
  process.exitCode = 1;
} else {
  console.log(`Query captures: ${files.length} fixtures ${update ? "recorded" : "match their snapshots"}.`);
}
