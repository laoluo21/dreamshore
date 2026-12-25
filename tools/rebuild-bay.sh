#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
BLENDER_BIN=${BLENDER_BIN:-"$HOME/Applications/Blender.app/Contents/MacOS/Blender"}
cd "$ROOT"
node --experimental-strip-types --input-type=module -e 'import {BAY_LANDS} from "./src/reference-bay.ts";import {writeFileSync} from "node:fs";writeFileSync("art/blender/bay-layout.json",JSON.stringify(BAY_LANDS,null,2));'
"$BLENDER_BIN" -b --python tools/build_bay.py -- "$ROOT"
"$BLENDER_BIN" -b --python tools/denoise_bay.py -- "$ROOT"
