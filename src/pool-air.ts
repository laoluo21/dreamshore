import type {MatName} from './pool-kit.ts';
/** 天光泳池 · what the baker and the shaders have to agree about. Colours are linear. */
export const AIR={
  /** Sunlight on a surface that faces it, divided by π. */
  sun:[2.70,2.62,2.50] as const,
  /** What a metre of pool water takes away. */
  sigma:[.62,.115,.045] as const,
  /** Sun on the water that the picture has although the big column stands in the way: x, z ahead, half-lengths, turn, strength. */
  gobos:[[1.25,6.75,1.45,.95,.28,.72],[1.95,4.35,1.15,.85,.5,.20],[-.62,17.1,3.75,.30,1.235,.85]] as readonly (readonly [number,number,number,number,number,number])[],
  /** And on the deck: the round patch from the skylight is lit only beyond this line (x, z ahead), and there is one small streak by itself. */
  shade:[[-2.75,6.31],[-1.73,5.29],[-.9,5.0]] as readonly (readonly [number,number])[],streak:[-.64,4.42,.23,.085,.42,.66] as readonly [number,number,number,number,number,number],
  /** Corners of the big ceiling the sun does not notice either: x, z ahead, half a side. */
  corner:[-2.78,11.86,.40] as const,
  /** A piece of the sea wall the sun does not notice, so that it reaches the foot of the wall with the sign as it does in the picture: along the wall, then heights. */
  leak:[1.0,3.95,3.2,6.1] as const,
  /** Light that hangs in the air of the room, for small things: a box of probes. x, y and z ahead of the first one, spacing, counts. */
  probes:{x:-11.5,y:.25,z:-5.5,dx:1,dy:.95,dz:1,nx:25,ny:13,nz:38,max:4},
  map:{file:'light',max:14,min:-10},
  /** The shadow map looks along the sunlight on to the water level: x and z (world) of its first corner, its extent, and the heights it covers. */
  sunBox:{x:-13,z:-25.2,w:25.6,d:32,y0:-1.7,y1:13.6},
  /** The patch of waves that repeats, in metres. */
  tile:8,
} as const;
/** Average reflectance of the patterns before their tint (for the painted sky and the glass bricks: how much light they give); the white of the tiles leans to cyan so that light turns to sea as it bounces. */
export const MEAN:Record<MatName,readonly [number,number,number]>={
  plaster:[.64,.79,.84],tile:[.60,.77,.835],deck:[.62,.735,.79],mosaic:[.54,.75,.81],lacquer:[.80,.80,.80],steel:[.45,.47,.50],stone:[.67,.80,.84],sand:[.75,.70,.60],fabric:[.72,.80,.82],paint:[.82,.82,.82],leaf:[1,1,1],bark:[.8,.8,.8],glow:[.8,.8,.8],sign:[.5,.5,.5],rib:[.7,.8,.82],curtain:[.72,.80,.82],glass:[0,0,0],bare:[1,1,1],print:[1.9,3.0,3.3],block:[.34,1.10,1.36],
};
