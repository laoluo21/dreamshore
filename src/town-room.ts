import * as THREE from 'three';
import type { RoomSeat, ThemeRoom } from './room-kit.ts';
import type { TownCue } from './town-audio.ts';
import { createTownMaterials } from './town-materials.ts';
import { createTownStage } from './town-stage.ts';
import { buildTownWorld } from './town-world.ts';
import { buildTownBuildings } from './town-buildings.ts';
import { buildTownInteriors } from './town-interiors.ts';
import {
  TOWN_BOUNDS,
  crossingStateAt,
  townBlocks,
  townGroundAt,
  townLocationHint,
  type CrossingState,
} from './town-plan.ts';

/**
 * 14 · 千禧十字镇 (MILLENNIUM CROSSING · 2002)
 *
 * A luminous 2000s Chinese county-town crossroads frozen in a crisp summer afternoon:
 * live railway level crossing & express train, stainless-steel roundabout fountain sculpture,
 * arched commercial colonnade street, Red Star old cinema, lotus-pond corner park,
 * walkable Internet Cafe / VCD shop with clickable 3D CRT desktop & live TV,
 * walkable corner convenience store with chilled orange soda keepsake,
 * and a walkable 3-story Clock Tower rooftop overlooking the entire town with a live
 * time-of-day wheel (14:40 Afternoon -> 18:20 Sunset -> 20:30 Summer Night).
 */
export function createTownRoom(scene: THREE.Scene): ThemeRoom {
  scene.userData.sceneryMode = 'geometry';
  scene.userData.customLighting = true;

  const mats = createTownMaterials();
  const stage = createTownStage(scene);
  const world = buildTownWorld(scene, mats, stage);
  const buildings = buildTownBuildings(scene, mats);
  const interiors = buildTownInteriors(scene, mats);

  // Optional dev/preview phase query (`?phase=sunset` or `?phase=night`)
  if (typeof window !== 'undefined') {
    const phaseParam = new URLSearchParams(window.location.search).get('phase');
    if (phaseParam === 'sunset') stage.setPhaseImmediate(1);
    else if (phaseParam === 'night') stage.setPhaseImmediate(2);
    scene.userData.assetsReady = mats.loadExternalPbr();
  }

  let currentTime = 0;
  let lastTime = 0;
  let railOffset = 0; // Allows summoning the express train early at the crossing box!
  let crossing: CrossingState = crossingStateAt(0, 0);

  const flat = new THREE.Vector3();
  const facing = (p: THREE.Vector3, f: THREE.Vector3, to: THREE.Vector3, reach: number, cone: number) => {
    flat.copy(to).sub(p);
    const d = flat.length();
    return d < reach && (d < 0.7 || flat.dot(f) > cone * d);
  };

  type PropAction = { text: string; short: string; act: () => { message: string; townSound?: TownCue } };
  let activeProp: PropAction | undefined;

  function pickProp(p: THREE.Vector3, f: THREE.Vector3): PropAction | undefined {
    // 1) Clock Tower Rooftop Time-of-Day Wheel
    if (p.y > 7.5 && facing(p, f, buildings.clockWheelPos, 2.7, 0.45)) {
      const nextNames = ['橘子汽水黄昏 (18:20)', '千禧夏夜华灯 (20:30)', '盛夏炽白午后 (14:40)'];
      const next = nextNames[stage.phaseIndex];
      return {
        text: `拨动镇钟时辰轮 · 切换到${next}`,
        short: '拨动镇钟',
        act() {
          const ph = stage.cyclePhase();
          buildings.spinClockWheel();
          return {
            message: `钟声响起 · 小镇光影正缓缓转为「${ph.label} · ${ph.clock}」`,
            townSound: 'clock',
          };
        },
      };
    }

    // 2) Clock Tower Rooftop Coin Binoculars
    if (p.y > 7.5 && facing(p, f, buildings.telescopePos, 2.3, 0.5)) {
      return {
        text: '凑近双筒望远镜 · 眺望十字镇',
        short: '望远镜',
        act() {
          const trainNote = crossing.trainX !== null ? '一列绿皮特快正缓缓驶过道口。' : '远处的铁轨在夏风里泛着银光。';
          return {
            message: `天台视野开阔：不锈钢雕塑转盘、红星影院与荷塘尽收眼底，${trainNote}`,
            townSound: 'tv',
          };
        },
      };
    }

    // 3) Cybercafe / VCD Shop 21-inch Silver CRT TV
    if (p.y < 3.0 && facing(p, f, interiors.crtTvPos, 2.6, 0.45)) {
      return {
        text: '按下显像管电视换台键',
        short: '换台',
        act() {
          const channel = interiors.cycleTvChannel();
          return { message: `显像管电视 · ${channel}`, townSound: 'tv' };
        },
      };
    }

    // 4) Corner Store Coin Kiddie Ride
    if (p.y < 3.0 && facing(p, f, interiors.kiddieRidePos, 2.3, 0.42)) {
      return {
        text: '投一枚硬币 · 启动门口摇摇车',
        short: '摇摇车',
        act() {
          interiors.triggerKiddieRide();
          return { message: '“爸爸的爸爸叫爷爷……” 摇摇车晃悠着亮起了小灯。', townSound: 'ride' };
        },
      };
    }

    // 5) Corner Store IC Card Payphone Booth
    if (p.y < 3.0 && facing(p, f, interiors.payphonePos, 2.1, 0.42)) {
      return {
        text: '拿起 IC 卡公用电话听筒',
        short: '接电话',
        act() {
          return {
            message: '听筒里传来嘟——的忙音，话机上贴着「请插入201电话卡 · 2002」。',
            townSound: 'phone',
          };
        },
      };
    }

    // 6) Railway Level Crossing Signal Box (summon next train early!)
    if (p.y < 3.0 && facing(p, f, world.crossingSignalBox, 2.6, 0.4)) {
      return {
        text: '拉动道口预告铃 · 迎接下一班特快列车',
        short: '预告铃',
        act() {
          if (crossing.warning) {
            return { message: '道口红灯已经在闪了，特快列车马上进站！' };
          }
          // Shift phase right to 21.6s so bell rings & gates begin lowering smoothly immediately
          const desired = 21.6;
          railOffset = desired - currentTime;
          crossing = crossingStateAt(currentTime, railOffset);
          return { message: '叮叮叮——道口栏杆缓缓落下，绿皮特快列车正从西侧驶来！', townSound: 'tv' };
        },
      };
    }

    return undefined;
  }

  // All 5 sittable viewpoints across the town (every bench supports setting down the chilled soda!)
  const parkSeat: RoomSeat = {
    position: world.parkBenchSeat.position,
    yaw: world.parkBenchSeat.yaw,
    pitch: world.parkBenchSeat.pitch,
    keepsakePosition: world.parkBenchSeat.keepsakePosition,
    label: '在湖心亭坐下，看荷塘倒影与锦鲤',
    caption: '清风公园湖心亭 · 树影和云都在水里轻轻晃',
  };

  const rooftopSeat: RoomSeat = {
    position: buildings.rooftopBenchSeat.position,
    yaw: buildings.rooftopBenchSeat.yaw,
    pitch: buildings.rooftopBenchSeat.pitch,
    keepsakePosition: buildings.rooftopBenchSeat.keepsakePosition,
    label: '在钟楼天台长椅坐下，吹风看全镇',
    caption: '世纪钟楼天台 · 整座千禧十字镇都在脚下',
  };

  const cinemaSeat: RoomSeat = {
    position: buildings.cinemaBenchSeat.position,
    yaw: buildings.cinemaBenchSeat.yaw,
    pitch: buildings.cinemaBenchSeat.pitch,
    keepsakePosition: buildings.cinemaBenchSeat.keepsakePosition,
    label: '在红星电影院前厅坐下等开场',
    caption: '红星电影院前厅 · 下一场《盛夏往事》马上检票',
  };

  const busSeat: RoomSeat = {
    position: buildings.busStopSeat.position,
    yaw: Math.PI * 0.28,
    pitch: buildings.busStopSeat.pitch,
    keepsakePosition: buildings.busStopSeat.keepsakePosition,
    label: '在 1 路公交站亭坐下，看铁道道口',
    caption: '1 路 · 世纪广场站 · 坐在树荫下等一班车，看绿皮火车经过',
  };

  function pickSeat(p: THREE.Vector3): RoomSeat | undefined {
    // 1) Cybercafe Machine #07 (clickable 3D CRT desktop!)
    if (p.y < 3.0 && Math.hypot(p.x - (-26.9), p.z - (-23.6)) < 1.35) {
      return interiors.cyberSeat;
    }
    // 2) Clock Tower Rooftop Viewing Bench
    if (p.y > 7.5 && Math.hypot(p.x - buildings.rooftopBenchSeat.position.x, p.z - buildings.rooftopBenchSeat.position.z) < 2.2) {
      return rooftopSeat;
    }
    // 3) Breeze Park Pavilion Bench
    if (p.y < 3.0 && Math.hypot(p.x - world.parkBenchSeat.position.x, p.z - world.parkBenchSeat.position.z) < 2.1) {
      return parkSeat;
    }
    // 4) Red Star Cinema Lobby Bench
    if (p.y < 3.0 && Math.hypot(p.x - buildings.cinemaBenchSeat.position.x, p.z - buildings.cinemaBenchSeat.position.z) < 2.0) {
      return cinemaSeat;
    }
    // 5) Bus Stop Shelter Bench
    if (p.y < 3.0 && Math.hypot(p.x - buildings.busStopSeat.position.x, p.z - buildings.busStopSeat.position.z) < 1.9) {
      return busSeat;
    }
    return undefined;
  }

  // Expose live state for spatial TownAudio synchronization in main.ts
  const townState = {
    get crossing() {
      return crossing;
    },
    get nightFactor() {
      return stage.nightFactor;
    },
  };

  // Initial settle
  stage.update(0, 0, night => mats.updateNight(night));
  world.update(0, crossing, stage.nightFactor);
  buildings.update(0, stage.clockHours, stage.nightFactor);
  interiors.update(0, 0, stage.nightFactor);

  return {
    id: 'millennium-town',
    name: '千禧十字镇',
    english: 'MILLENNIUM CROSSING · 2002',
    time: '14:40',
    entry: { position: [0, 1.7, 4.4], yaw: 0, pitch: 0.02, fov: 58 },
    startViews: {
      entry: { position: [0, 1.7, 4.4], yaw: 0, pitch: 0.02 },
      crossing: { position: [-4.2, 1.7, -2.6], yaw: -0.22, pitch: 0.03 },
      roundabout: { position: [0, 1.7, -18.5], yaw: 0, pitch: 0.08 },
      arcade: { position: [-10.8, 1.7, -36.0], yaw: Math.PI / 2, pitch: 0.04 },
      store: { position: [-16.1, 1.86, -22.1], yaw: Math.PI - 0.14, pitch: -0.02 },
      cyber: { position: [-34.2, 1.86, -26.9], yaw: Math.PI + 0.34, pitch: -0.03 },
      cinema: { position: [33.0, 1.7, -36.5], yaw: 0, pitch: 0.08 },
      park: { position: [25.5, 2.26, -15.5], yaw: -1.15, pitch: -0.04 },
      rooftop: { position: [-1.5, 10.1, -55.38], yaw: Math.PI, pitch: -0.24 },
    },
    returnDoorX: 0,
    returnDoorZ: 6.08,
    bounds: TOWN_BOUNDS,
    colliders: [],
    keepsake: interiors.keepsake,
    seat: pickSeat,
    props: {
      prompt(p, f) {
        activeProp = pickProp(p, f);
        return activeProp;
      },
      use() {
        return activeProp?.act() ?? { message: '' };
      },
    },
    townAmbient: townState,
    clockLabel: () => stage.clockText,
    daylight: () => stage.isDaylight,
    locationHint: p => townLocationHint(p, stage.phaseLabel),
    groundAt: townGroundAt,
    blocks: (x, z, radius, previousFloor) => townBlocks(x, z, radius, previousFloor, crossing),
    update(time: number) {
      const dt = Math.min(0.1, Math.max(0, time - lastTime));
      lastTime = time;
      currentTime = time;
      crossing = crossingStateAt(time, railOffset);
      stage.update(time, dt, night => mats.updateNight(night));
      world.update(time, crossing, stage.nightFactor);
      buildings.update(time, stage.clockHours, stage.nightFactor);
      interiors.update(time, dt, stage.nightFactor);
    },
    render(renderer, camera, graphics) {
      stage.render(renderer, camera, graphics);
    },
    dispose() {
      stage.dispose();
      world.dispose();
      buildings.dispose();
      interiors.dispose();
      mats.dispose();
    },
  };
}
