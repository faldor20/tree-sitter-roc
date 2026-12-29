# Download Builtin.roc, all_syntax_test.roc, and LICENSE from the Roc commit a
# nightly was built from, and record them in test/fixtures/roc-compiler/source.json.
# RELEASE is a nightly tag such as nightly-2026-11-10-f7d1f19, or "latest".
fixture-builtin RELEASE="latest":
    node tools/roc-fixtures.js {{RELEASE}}

# Check the Zed outline of each test/fixtures/outline fixture against its snapshot.
outline-check:
    npm run outline:check

# Re-record the Zed outline snapshots after reviewing a change.
outline-update:
    npm run outline:update

test-gen:
    npm run ts:generate && npm run ts:test

test-gen-filter TEST:
    ./node_modules/.bin/tree-sitter generate && ./node_modules/.bin/tree-sitter test -f {{TEST}}
test:
    npm run ts:test

test-update:
    ./node_modules/.bin/tree-sitter test --update

# run the pinned generator and verify generated files are clean
generate-check:
    npm run ts:generate-check

# fail when generated parser complexity exceeds the reviewed budget
parser-metrics-check:
    node tools/check-parser-metrics.js

# generate editor-specific queries from mappings
queries-generate:
    node tools/template-queries.js --queries-dir queries

# generate queries and verify output is clean
queries-check:
    npm run queries:check

# Check locals, indents, textobjects, rainbows and tags captures against snapshots.
queries-snapshot-check:
    npm run queries:snapshot-check

# Re-record the query capture snapshots after reviewing a change.
queries-snapshot-update:
    npm run queries:snapshot-update

# run CI checks: generation, parser metrics, tests, queries, query snapshots, outline, and upstream fixture parsing
ci:
    npm run ci

#generate and build wasm
build-all:
    ./node_modules/.bin/tree-sitter generate && ./node_modules/.bin/tree-sitter wasm
