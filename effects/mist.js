import * as THREE from "three";
import FOG from "vanta/src/vanta.fog.js";

export function start(el) {
  return FOG({el, THREE, mouseControls:false, touchControls:false, gyroControls:false,
    highlightColor:0xd9a5ff, midtoneColor:0x5a327e, lowlightColor:0x160927,
    baseColor:0x050207, speed:0.65, zoom:0.65, scale:3});
}
