#!/usr/bin/env node
"use strict";

// Renders the Zed outline for each test/fixtures/outline/*.roc fixture and compares it
// with the snapshot next to it (*.outline.txt). Pass --update to rewrite the
// snapshots after reviewing the change.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const cli = path.join(root, "node_modules/.bin/tree-sitter");
const query = path.join(root, "queries-generated/zed/queries/outline.scm");
const fixtures = path.join(root, "test/fixtures/outline");

const compare = (a, b) => a[0] - b[0] || a[1] - b[1];
const contains = (a, b) => compare(a.start, b.start) <= 0 && compare(a.end, b.end) >= 0;

// Tree-sitter columns are bytes, so slice the line as bytes.
function textAt(lines, { start, end }) {
  assert.equal(start[0], end[0], "outline labels must be single-line");
  return lines[start[0]].subarray(start[1], end[1]).toString();
}

function parseMatches(output, source) {
  const lines = source.split("\n").map((line) => Buffer.from(line));
  const matches = [];
  for (const line of output.split("\n")) {
    if (/^\s*pattern: \d+\s*$/.test(line)) matches.push([]);
    const m = line.match(/^\s*capture: (?:\d+ - )?([\w.-]+), start: \((\d+), (\d+)\), end: \((\d+), (\d+)\)/);
    if (m) matches.at(-1).push({ capture: m[1], start: [+m[2], +m[3]], end: [+m[4], +m[5]] });
  }
  return matches.map((captures) => {
    const item = captures.find((c) => c.capture === "item");
    const name = captures.find((c) => c.capture === "name");
    assert.ok(item && name, "each outline match needs an @item and a @name");
    // Zed joins name/context captures in order, with one space for a source gap.
    let label = "";
    let lastEnd;
    for (const c of captures.filter((c) => c.capture === "name" || c.capture === "context")) {
      if (label && compare(lastEnd, c.start) < 0) label += " ";
      label += textAt(lines, c);
      lastEnd = c.end;
    }
    return { start: item.start, end: item.end, label };
  });
}

function render(entries) {
  const sorted = [...entries].sort((a, b) => compare(a.start, b.start) || compare(b.end, a.end));
  const stack = [];
  return sorted.map((entry) => {
    while (stack.length && !contains(stack.at(-1), entry)) stack.pop();
    const line = `${"  ".repeat(stack.length)}${entry.label} L${entry.start[0] + 1}-L${entry.end[0] + 1}`;
    stack.push(entry);
    return line;
  }).join("\n") + "\n";
}

const update = process.argv.includes("--update");
const files = fs.readdirSync(fixtures).filter((name) => name.endsWith(".roc")).sort();
assert.ok(files.length > 0, "no outline fixtures found");
let failed = 0;
for (const name of files) {
  const sourcePath = path.join(fixtures, name);
  const snapshotPath = sourcePath.replace(/\.roc$/, ".outline.txt");
  const output = execFileSync(cli, ["query", query, sourcePath], {
    cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  });
  const rendered = render(parseMatches(output, fs.readFileSync(sourcePath, "utf8")));
  if (update) {
    fs.writeFileSync(snapshotPath, rendered);
  } else if (!fs.existsSync(snapshotPath) || fs.readFileSync(snapshotPath, "utf8") !== rendered) {
    failed++;
    console.error(`${name}: outline differs from ${path.basename(snapshotPath)}\n${rendered}`);
  }
}
if (failed) {
  console.error("Review the change, then run `npm run outline:update`.");
  process.exitCode = 1;
} else {
  console.log(`Zed outline: ${files.length} fixtures ${update ? "recorded" : "match their snapshots"}.`);
}
