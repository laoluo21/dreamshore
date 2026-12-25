/** Compact landing: the former 65 m boardwalk now occupies 21 m of shoreline. */
export const DOCK_SCALE = .32;
export const dockZ = (oldZ:number) => -15+(oldZ+15)*DOCK_SCALE;
export const ISLAND_DOCK = {x:0,z:dockZ(-73),floor:-17.1};
export const dockRampHeight = (z:number) => -7.2+(-17.1+7.2)*Math.max(0,Math.min(1,(-z-15)/(47*DOCK_SCALE)));
