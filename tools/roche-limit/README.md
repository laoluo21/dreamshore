# 洛希极限 · 烘焙工具

18 号房的行星、云、大地、植物和路牌都由这里的脚本画出来，成品放在 `public/assets/roche-limit/`。没有用照片、第三方模型或参考图里的像素。

需要：`cc`、Node 24、Python 3（`numpy`、`Pillow`）。只有路牌还要 `playwright-core`、一个 Chromium 和 `@fontsource` 字体。

## 改了什么，重跑什么

所有命令都在项目根目录执行。`W` 是一个项目外的临时目录，中间文件会有几百 MB。

```bash
W=/path/to/work; mkdir -p $W
```

| 改了什么 | 重跑 | 4 核耗时 |
| --- | --- | --- |
| `src/roche-land.ts`、`src/roche-plan.ts` 里的地形或公路 | 大地 | 约 25 秒 |
| `paint-land.c`（山色、梯田、林子、山影） | 大地，可以跳过 `export-land.mjs` | 约 15 秒 |
| `bake-clouds.c`、`bake-planet.c` | 天空 | 约 45 秒 |
| `bake-plants.c` | 植物 | 几秒 |
| `signs.js` | 路牌 | 几秒 |

### 大地

```bash
node --experimental-strip-types tools/roche-limit/export-land.mjs $W
cc -O3 -march=native -ffast-math -o $W/paint-land tools/roche-limit/paint-land.c -lm -lpthread
$W/paint-land $W
python3 -c "
from PIL import Image;import sys
im=Image.open(sys.argv[1]+'/land.ppm');o='public/assets/roche-limit/'
im.save(o+'land.webp',quality=90,method=2);im.resize((2048,512),Image.LANCZOS).save(o+'land-half.webp',quality=88,method=2)" $W
```

`export-land.mjs` 同时写出 `public/assets/roche-limit/land.bin`，它是远处地面的网格高度。这个文件和 `src/roche-land.ts` 里的 `ROWS` 必须来自同一次导出，否则地面会错位。

### 天空

```bash
cc -O3 -march=native -ffast-math -o $W/bake-clouds tools/roche-limit/bake-clouds.c -lm -lpthread
cc -O3 -march=native -ffast-math -o $W/bake-planet tools/roche-limit/bake-planet.c -lm -lpthread
$W/bake-clouds $W/bank.raw bank 1 2 -58 46 2.6
$W/bake-clouds $W/dome.raw dome .67 1 -58 46 2.4
$W/bake-planet $W/planet.ppm 2560
python3 tools/roche-limit/pack-sky.py $W
```

云的最后三个参数是照亮云的太阳方位、高度和云的浓度。这个太阳是按参考图里云的明暗调的，和照亮地面的 `SUN`（方位 −50°、高度 35°）略有出入，不要改成一致。

先看效果可以缩小：`bank .34 1 -58 46 2.6` 只要一两秒。

### 植物

```bash
cc -O3 -march=native -ffast-math -o $W/bake-plants tools/roche-limit/bake-plants.c -lm -lpthread
$W/bake-plants $W
python3 tools/roche-limit/pack-plants.py $W
```

### 路牌

```bash
node tools/roche-limit/pack-signs.mjs <装了 playwright-core 的目录>:<装了 @fontsource 的目录> --sheet $W/signs.png
```

会一起更新 `src/roche-signs.ts`（每块牌子在图集里的位置和尺寸），不要手改那个文件。字体是 Noto Sans SC、Noto Serif SC 和马善政毛笔楷书，均为 SIL OFL 1.1。

## 机位是怎么来的

四张参考图是同一段竖屏短片里的四帧，按行驶顺序是图 2、图 3、图 4、图 1，画幅 884 × 1754。`src/roche-plan.ts` 里的 `SHOTS`、`LENS`、`PLANET` 和公路曲线都由它们反推：

1. **朝向**　在图 1 的远山、海岸和楼群上取约 500 个小块，到另外三张图里找同一处，解出三次转头的角度。焦距取 1649 像素（竖直视角 56°）时，重投影误差的中位数是 0.65 像素。图 1 的正前方定为 −Z。
2. **行星**　沿亮边取点，拟合一个圆锥：方位 18.27°、高度 14.40°、视半径 20.93°，各点误差在 0.12° 以内。
3. **公路**　四张图的边线、中线虚线和护坡脚一起拟合成一条路，眼高取 1.7 米。标线误差大多在 5 到 20 像素。四个机位依次在这条路的 −41、−26、−8、0 米处，和用楼群视差独立算出的位置相符。
4. **天空会动**　用行星表面的三个特征点和云的边缘在四张图里比对，从图 2 到图 1，行星相对地面往左上方各移动了约 1.6°。所以 `loomAt(s)` 让行星和云跟着人在路上的位置走：下坡时它升起来，往回走它又沉下去。
5. **颜色**　`PRINT`、`film` 和 `expose` 是成片调色的正反函数。从参考图读到的颜色先用 `expose` 还原成光，再写进材质，经过 `roche-stage.ts` 的冲印后回到原来的颜色。

`tests/roche-limit.test.mjs` 会检查行星和云的特征点仍在图中的位置，以及开场车程依次经过四个机位。
