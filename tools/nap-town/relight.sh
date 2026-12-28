#!/bin/bash
# relight.sh <work dir> [samples per cell] [paths] [bounces]  – re-bake public/assets/nap-town/light.webp after the town has changed
set -e; here=$(cd "$(dirname "$0")" && pwd); d=$1; mkdir -p "$d"; cd "$here/../.."
[ -x "$d/bake-light" ] && [ "$d/bake-light" -nt tools/nap-town/bake-light.c ] || gcc -O3 -march=native -ffast-math -fopenmp tools/nap-town/bake-light.c -lm -o "$d/bake-light"
node --experimental-strip-types --no-warnings tools/nap-town/export-town.mjs "$d/town.tri"
[ -f "$d/foliage.rgba" ] && [ "$d/foliage.rgba" -nt public/assets/nap-town/signs.webp ] || python3 tools/nap-town/pack-light.py prepare "$d"
"$d/bake-light" "$d/town.tri" "$d/sky.f32" "$d/signs.rgba" "$d/foliage.rgba" "$d/out.f32" "${2:-10}" "${3:-40}" "${4:-4}"
python3 tools/nap-town/pack-light.py pack "$d/out.f32"
