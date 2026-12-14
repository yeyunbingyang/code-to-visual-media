#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
node src/front.cjs
node src/book.cjs
node src/ocular.cjs
node src/expressions.cjs
node tests/ocular.cjs
node tests/sheet.js
node tests/poses.cjs
node tests/inspect.cjs
node tests/movie.cjs still
node tests/figures.cjs
bash tests/validate.sh > docs/psd-check.txt
node tests/body.cjs
node tests/audit.cjs
node tests/front-audit.cjs
node build.cjs "$@"
node tests/verify.cjs
