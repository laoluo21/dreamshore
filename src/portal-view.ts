import * as THREE from 'three';
import { frameCorners } from 'three/addons/utils/CameraUtils.js';

export const PORTAL_WIDTH=1.96, PORTAL_BOTTOM=.04, PORTAL_TOP=3.2;
const turn=new THREE.Matrix4().makeRotationY(Math.PI);

/** The same rigid mapping is used by the view through the opening and by passage. */
export function portalMapping(source:THREE.Matrix4,destination:THREE.Matrix4,result=new THREE.Matrix4()){
  return result.copy(destination).multiply(turn).multiply(new THREE.Matrix4().copy(source).invert());
}

/** Off-axis window into the destination: the aperture, not a fixed FOV, defines the view. */
export function createPortalView(){
  const camera=new THREE.PerspectiveCamera(60,PORTAL_WIDTH/(PORTAL_TOP-PORTAL_BOTTOM),.01,3400);
  camera.userData.primaryBayView=false;
  camera.userData.portalView=true;
  const eye=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  const inverse=new THREE.Matrix4(),mapping=new THREE.Matrix4();
  return {camera,mapping,
    update(viewer:THREE.Camera,source:THREE.Matrix4,destination:THREE.Matrix4){
      viewer.updateWorldMatrix(true,false);
      eye.setFromMatrixPosition(viewer.matrixWorld).applyMatrix4(inverse.copy(source).invert());
      if(eye.z<=.001)return false; // The door is a one-way aperture when seen from its rear.
      portalMapping(source,destination,mapping);
      camera.position.setFromMatrixPosition(viewer.matrixWorld).applyMatrix4(mapping);
      // Flipping through the doorway reverses its left/right axes at the destination.
      a.set(PORTAL_WIDTH/2,PORTAL_BOTTOM,0).applyMatrix4(destination);
      b.set(-PORTAL_WIDTH/2,PORTAL_BOTTOM,0).applyMatrix4(destination);
      c.set(PORTAL_WIDTH/2,PORTAL_TOP,0).applyMatrix4(destination);
      // frameCorners aligns the camera with the exit plane, so this near plane cuts
      // exactly at the doorway. Objects between the virtual eye and the exit never leak in.
      camera.near=eye.z+.002;
      frameCorners(camera,a,b,c);
      camera.updateMatrixWorld(true);
      return true;
    },
  };
}
