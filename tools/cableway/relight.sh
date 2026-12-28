#!/bin/bash
# relight.sh <work dir> [samples per cell] [paths] [bounces] [rays per sample in the second look, 0: none]  – re-bake public/assets/cableway/light-*.webp after the canyon has changed (ONLY=walk for one box)
set -e; here=$(cd "$(dirname "$0")" && pwd); d=$1; mkdir -p "$d"; cd "$here/../.."
[ -x "$d/bake-light" ] && [ "$d/bake-light" -nt tools/cableway/bake-light.c ] || gcc -O3 -march=native -ffast-math -fopenmp tools/cableway/bake-light.c -lm -o "$d/bake-light"
node --experimental-strip-types --no-warnings tools/cableway/export.mjs "$d"
"$d/bake-light" "$d/city.tri" tools/cableway/sky.f32 "$d/volumes.txt" "$d" "${2:-4}" "${3:-20}" "${4:-4}" "${5:-500}"
python3 tools/cableway/pack-light.py "$d" $ONLY
