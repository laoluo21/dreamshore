# Dreamshore · 素材与署名

[返回项目首页](../README.md) · [免费游玩](https://m.gdjgxj.com/)

## 代码与游戏资源

项目原创程序代码与文档采用 [MIT 许可](../LICENSE)。仓库已包含本地运行所需的场景、模型和贴图。游戏自有的非代码美术资源（模型、贴图、图集、截图及预览图）随项目提供，供运行、构建和展示本游戏使用。单独提取、再发布或用于其他项目，请先征得权利人同意。下列第三方资源按各自许可使用。

## 素材来源

- **校园地图**　「放学以后」的校界与建筑轮廓参考了长沙稻田中学的 [OpenStreetMap 校界](https://www.openstreetmap.org/way/1298158888)等数据。地图数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。[校园平面数据](../src/after-school-plan.ts)将轮廓简化到游戏坐标，动线与陈设经过创作调整。
- **路面与墙面**　「放学以后」使用 Poly Haven 的 [Asphalt 02](https://polyhaven.com/a/asphalt_02)、[Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) 与 [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004)，采用 [CC0](https://polyhaven.com/license)。
- **街头招牌**　[立体汉字轮廓](../src/millennium-lettering.ts)取自 [Noto Sans SC Medium](https://github.com/google/fonts/tree/main/ofl/notosanssc)，缩放到 100 单位字框。字形数据沿用 [SIL Open Font License 1.1](OFL.txt)。
- **午安镇的字**　招牌、横幅与告示由[脚本](../tools/nap-town/signs.js)排版后烘焙成贴图，用到站酷庆科黄油体、站酷快乐体、站酷小薇体、马善政毛笔楷书、志莽行书、龙藏体、刘建毛草，以及 Noto Sans SC 与 Noto Serif SC，均采用 [SIL Open Font License 1.1](OFL.txt)。照片背面的手写字使用龙藏体（Copyright 2018 The [Long Cang](https://github.com/googlefonts/longcang) Project Authors）的子集 `public/assets/nap-town/hand.woff2`，沿用同一许可。
- **午安镇的场景**　建筑、道具、人物、贴图、天空与光照全部由[仓库内的脚本](../tools/nap-town)和源码生成，没有使用第三方模型、照片或录音；店名、品牌、电话与人名均为虚构。
- **天光泳池**　16 号房按一张图片还原，图片出自抖音 @梦核美学 的作品《我曾向往的地方》（发布页标注为 AI 生成）。图片只用来量尺寸、对颜色，没有当贴图使用，也不在仓库里；建筑、植物、天空、水面与光照由[仓库内的脚本](../tools/skylight-pool)和源码生成。
- **潮汐之眼**　17 号房的取景参考了用户提供的抖音 @Dream坠梦《末日与废土》视频。楼群、阳台、浪墙、海水和雾气均由程序生成。游戏未收录原片、画面截图或原声音轨。
- **洛希极限**　18 号房按用户提供的四张截图还原，截图出自抖音 @Dream坠梦《末日与废土》第 83 集（发布页标注为 AI 生成）。截图只用来量机位、对颜色，没有当贴图使用，也不在仓库里；行星、云、山海、城市、植物、吉普与光照由[仓库内的脚本](../tools/roche-limit)和源码生成，配乐与环境声实时合成，未收录原片音乐。路牌和告示用到马善政毛笔楷书、Noto Sans SC 与 Noto Serif SC，均采用 [SIL Open Font License 1.1](OFL.txt)。
- **雾城回响**　19 号房参照用户提供的抖音 @Dream坠梦 的雾中炼厂录屏。厂房、管线、高架、车辆与白裙人物由程序建模。四种表面材质由 OpenAI 图像生成工具辅助制作，蒸汽与积水流场由[天气烘焙程序](../tools/mistworks/weather.cpp)生成。配乐《六点十九分的汽笛》和环境声由 Web Audio 实时合成。游戏未收录原片或原声音轨。
- **微光索道**　20 号房按五张截图还原，截图出自抖音 @茗Debussy 第 103 集《你曾梦到过这里吗》（发布页标注为 AI 生成）。截图只用来量机位、对颜色，没有当贴图使用，也不在仓库里；楼群、天桥、缆车、石栏、天空、表面材质、招牌与光照由[仓库内的脚本](../tools/cableway)和源码生成，招牌字体与午安镇相同，均采用 [SIL Open Font License 1.1](OFL.txt)。配乐《对岸的灯》与环境声由 Web Audio 实时合成，未收录原片或原声。
- **场景制作**　部分天空、远景和装饰图像由生成式图像工具辅助制作。模型制作及光照烘焙使用 Blender，浏览器内的场景生成与渲染使用 [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE)。
