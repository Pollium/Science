#!/usr/bin/env bash
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
out="${1:?usage: render-previews.sh <output directory>}"
title='Telling stacking faults from fcc near the melting point without averaging'
dpi=110
mkdir -p "$out"

for template in "$here"/*/; do
    id="$(basename "$template")"
    if [ "$id" = sample ]; then
        continue
    fi
    work="$(mktemp -d)"
    cp -r "$template". "$work"/
    cp -r "$here/sample/." "$work"/
    sed -i "s/Title of the paper/$title/g" "$work/main.tex"
    (cd "$work" && latexmk -pdf -interaction=nonstopmode -quiet main.tex > "$work/latexmk.out" 2>&1) || {
        tail -30 "$work/latexmk.out"
        echo "failed: $id" >&2
        exit 1
    }
    pdf="$(find "$work" -name main.pdf | head -n 1)"
    pdftoppm -jpeg -jpegopt quality=88 -r "$dpi" -f 1 -l 2 "$pdf" "$out/$id"
    echo "rendered $id"
    rm -rf "$work"
done
