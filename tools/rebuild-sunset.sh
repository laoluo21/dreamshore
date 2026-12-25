#!/bin/sh
set -eu
PROJECT_ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
BLENDER_BIN=${BLENDER_BIN:-"$HOME/Applications/Blender.app/Contents/MacOS/Blender"}
"$BLENDER_BIN" -b --python "$PROJECT_ROOT/tools/build_sunset.py" -- "$PROJECT_ROOT"
"$BLENDER_BIN" -b --python "$PROJECT_ROOT/tools/pack_sunset_bake.py" -- "$PROJECT_ROOT"
"$BLENDER_BIN" -b --python "$PROJECT_ROOT/tools/denoise_sunset.py" -- "$PROJECT_ROOT"
