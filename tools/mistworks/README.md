# 雾城回响 · 19

清晨六点十九分，雨刚停。车都开向同一团雾。打开项目本地地址的 `/?room=19` 或 `/?room=mistworks` 即可进入，也可以从梦境圆厅选择第 19 扇门。

## 走进场景

- 进房后前 3.32 秒是原录屏的跟随机位。移动或转头会立即接管镜头，系统偏好减少动态效果时跳过自动推进。
- 使用 `WASD` 行走，鼠标环顾，按住 `Shift` 加速。`V` 在跟随与第一人称之间切换，`H` 隐藏界面，拍照按钮只保存游戏画面。
- 右侧护栏上有一部旧电话。走近后面向听筒按 `E`。沿桥穿过白雾，左侧检修台有长椅和试鸣按钮。再按 `E` 可以从长椅上起身。
- 手机通过方向键与拖动控制行走和视线，底栏的人像按钮切换视角。回到南门开门穿过，或按 `R` 返回圆厅。
- 录像只展示了进入高架的几秒。弯道后的桥、南北两端、检修台以及互动和配乐都属于可游玩区域的延展。

## 参考与实现

原片来自用户提供的竖屏录制。去掉底部的评论栏后，以 880 × 1744 的画幅标记桥轴、烟囱和储罐的位置。通过焦距、移轴、人物身高估计出各层的纵深。`src/mist-plan.ts` 中的 `s` 是沿桥的纵向坐标，`u` 是相对车道中心的横向偏移，单位为米。游戏只使用三维场景和材质，录屏及原声没有进入发布资源。

| 文件 | 作用 |
| --- | --- |
| `src/mist-room.ts`、`src/mist-plan.ts` | 场景入口、移动范围、过场、交互和车流 |
| `src/mist-kit.ts`、`src/mist-works.ts`、`src/mist-gantries.ts`、`src/mist-city.ts` | 以截面和管道路径建模，按街区合批 |
| `src/mist-bridge.ts`、`src/mist-cars.ts` | 高架、电话、检修台、道闸和车辆 |
| `src/mist-walker.ts` | 人物、步幅、屈膝、布料与腿部的接触约束 |
| `src/mist-light.ts`、`src/mist-air.ts`、`src/mist-deck.ts`、`src/mist-stage.ts` | 烟雾深度混合、路面反射、材质、跟拍和后期处理 |
| `src/mist-audio.ts` | 原创配乐《六点十九分的汽笛》、车辆声像、蒸汽、电话与汽笛回应 |

## 检查场景

在仓库根目录运行 `npm run dev`。可在房间网址后面加 `&start=phone` 这样的参数直接检查一个位置。`still` 为原始画幅，`car` 为停放的老车，`phone` 为厂内专线，`bend`、`rise`、`steam`、`north` 沿桥向北，`landing`、`bench` 和 `horn` 位于检修台，`back` 回望南门，`gate` 面向回圆厅的门。

`npm test` 包括漫游路线、投影、镜头高度、车辆刹停和循环、交互、裙摆及缓存重入的回归测试。`npm run build` 执行 TypeScript 检查与 Vite 打包。

## 材质

四张美术材质的生成记录见[提示词](./prompts.md)。已经生成的 WebP 都在 `public/assets/mistworks/` 下。运行和构建游戏不需要编译下面的工具。

`weather.cpp` 在离线体积密度场中计算光照和透射，输出 `steam.webp` 和 `flow.webp`。`road.cpp` 生成 `repairs.webp`，四个通道分别保存修补色差、接缝与裂纹、水深、车道线磨损。数据贴图的透明通道参与着色，请避免自动移除。

在安装了 C++17 编译器和 libwebp 的系统上，从仓库根目录重新生成这三张贴图。下例使用 Apple Silicon 的 Homebrew 默认路径。

```sh
for tool in weather road
do
  c++ -std=c++17 -O3 -ffast-math "tools/mistworks/$tool.cpp" \
    -I/opt/homebrew/include -L/opt/homebrew/lib -lwebp -o "/tmp/mistworks-$tool" || exit 1
  (cd public/assets/mistworks && "/tmp/mistworks-$tool") || exit 1
done
```
