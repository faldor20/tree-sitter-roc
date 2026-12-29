#!/usr/bin/env node
"use strict";

// Unit tests for the Emacs feature-section output of template-queries.js.
// `npm run queries:check` separately verifies the committed output is current.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { scanQuery, sectionedContent } = require("./template-queries");

const face = (feature) => ({ capture: `font-lock-${feature}-face`, feature });
const mapping = { one: face("one"), two: face("two"), removed: "" };

// Comments stay with the pattern they precede, or share its last line.
// Consecutive patterns with the same feature share one section.
const commented = '; preamble\n\n' +
  '(identifier) @one ; inline one\n' +
  '\n; about two\n\n\n; still about two\n' +
  '["a" "b"] @two\n' +
  '; about removed\n(identifier) @removed\n' +
  '; about one\n(identifier) @one\n' +
  '(identifier) @one\n' +
  '; trailing file comment\n';
assert.equal(sectionedContent(commented, mapping),
  ';; feature: one\n; preamble\n\n(identifier) @font-lock-one-face ; inline one\n\n' +
  ';; feature: two\n; about two\n\n; still about two\n["a" "b"] @font-lock-two-face\n\n' +
  ';; feature: one\n; about one\n(identifier) @font-lock-one-face\n\n(identifier) @font-lock-one-face\n');

// Patterns with a predicate or directive are dropped, however it is spaced.
for (const form of [
  '((identifier) @one (#eq? @one "x"))',
  '((identifier) @one ( #match? @one "x"))',
  '((identifier) @one (\n  ; note\n  #eq? @one "x"))',
  '((identifier) @one (#set! @one "x"))',
]) {
  assert.equal(sectionedContent(form, mapping), "\n", form);
}
// A "#" inside a string or comment is not a predicate.
assert.match(sectionedContent('((identifier) @one ("#eq?" @two))', { one: face("one"), two: face("one") }),
  /@font-lock-one-face/);
assert.equal(scanQuery('(identifier) @one ; @phantom\n')[0].captures.length, 1);

assert.throws(() => sectionedContent('((identifier) @one (identifier) @two)', mapping), /Mixed features/);
assert.throws(() => sectionedContent('(identifier) @missing', mapping), /Missing mappings/);

// The shipped output only names faces, and contains no predicates.
const generated = fs.readFileSync(path.join(__dirname, "../queries-generated/emacs/queries/highlights.scm"), "utf8");
const code = generated.split("\n").filter((line) => !/^\s*;/.test(line)).join("\n");
const names = scanQuery(code).flatMap((pattern) => pattern.captures.map(({ name }) => name));
assert.ok(names.length > 0);
for (const name of names) {
  assert.match(name, /^(default|roc-ts-[a-z-]+-face|font-lock-[a-z-]+-face)$/, `@${name} is not a face`);
}
assert.doesNotMatch(code, /\(\s*#[A-Za-z-]+[?!]/);
console.log("Emacs query generator tests passed");
