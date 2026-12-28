#!/bin/bash
# relight.sh <work dir> [paths per texel] [bounces]  – re-bake public/assets/skylight-pool/light.webp and air.webp after the hall has changed
# 64 6 takes half a minute on four cores and is good enough to look at things; the room is delivered with 512 7 (about five minutes).
set -e; here=$(cd "$(dirname "$0")" && pwd); d=$1; mkdir -p "$d"; cd "$here/../.."
[ -x "$d/bake-light" ] && [ "$d/bake-light" -nt tools/skylight-pool/bake-light.c ] || gcc -O3 -march=native -ffast-math -fopenmp tools/skylight-pool/bake-light.c -lm -o "$d/bake-light"
node --experimental-strip-types --no-warnings tools/skylight-pool/export-room.mjs "$d"
"$d/bake-light" "$d/room.bin" "$d/out.f32" "${2:-512}" "${3:-7}"
python3 tools/skylight-pool/pack-light.py "$d"
