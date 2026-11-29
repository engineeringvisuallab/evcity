import * as THREE from 'three';

const std = (color: number, o: { rough?: number; metal?: number; opacity?: number; double?: boolean; emissive?: number } = {}): THREE.MeshStandardMaterial => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0.1 });
  if (o.opacity !== undefined && o.opacity < 1) {
    m.transparent = true;
    m.opacity = o.opacity;
    m.depthWrite = false;
  }
  if (o.double) m.side = THREE.DoubleSide;
  if (o.emissive !== undefined) m.emissive = new THREE.Color(o.emissive);
  return m;
};

/** Extra materials only the nuclear plant needs. */
export function createNuclearMats() {
  return {
    shell: std(0xc4c2ba, { rough: 0.95, double: true }),
    shellInner: std(0x9c9a92, { rough: 0.95, double: true }),
    cutFace: std(0x7d7b75, { rough: 1, double: true }),
    vessel: std(0x6f8296, { rough: 0.4, metal: 0.7 }),
    vesselDark: std(0x3f4a55, { rough: 0.5, metal: 0.6 }),
    shield: std(0xa9a69c, { rough: 1, double: true }),
    water: std(0x3f8fd0, { opacity: 0.35, rough: 0.1 }),
    fuel: std(0xd8c070, { rough: 0.4, metal: 0.5 }),
    rod: std(0x20262b, { rough: 0.4, metal: 0.6 }),
    core: std(0xff9a3c, { rough: 0.5, emissive: 0xff7a1a }),
    crane: std(0xd9b020, { rough: 0.6, metal: 0.4 }),
    hatch: std(0x5d6770, { rough: 0.5, metal: 0.6 }),
    hotPipe: std(0xd9822b, { rough: 0.45, metal: 0.5 }),
    coldPipe: std(0x3f7fb8, { rough: 0.45, metal: 0.5 }),
    sgShell: std(0x7d8c99, { rough: 0.4, metal: 0.6 }),
    sgGlass: std(0xaec8dc, { opacity: 0.28, rough: 0.2, metal: 0.3 }),
    tube: std(0xd98a3a, { rough: 0.4, metal: 0.6 }),
    pump: std(0x2f5d8a, { rough: 0.5, metal: 0.5 }),
    motor: std(0x4a8c5c, { rough: 0.5, metal: 0.4 }),
    flywheel: std(0xe8e8e8, { rough: 0.4, metal: 0.6 }),
    casing: std(0xaec8dc, { opacity: 0.25, rough: 0.2, metal: 0.3 }),
    blade: std(0xd8dde2, { rough: 0.3, metal: 0.8 }),
    condenser: std(0x8a9096, { rough: 0.6, metal: 0.4 }),
    steamPipe: std(0xcfd6dc, { rough: 0.4, metal: 0.5 }),
    feedPipe: std(0x3fa6a0, { rough: 0.45, metal: 0.5 }),
    generator: std(0x2f6f9f, { rough: 0.5, metal: 0.4 }),
    transformer: std(0x687a6a, { rough: 0.6, metal: 0.3 }),
    towerShell: std(0xd7d5cd, { rough: 0.95, double: true }),
    fill: std(0x4b5057, { rough: 0.9 }),
    coolPipe: std(0x2f7f9a, { rough: 0.45, metal: 0.5 }),
    basin: std(0x3a8fb8, { opacity: 0.7, rough: 0.1 }),
    cherenkov: std(0x3fa9ff, { rough: 0.4, emissive: 0x2a8fff }),
    zoneG: std(0x2ecc71, { rough: 0.7 }),
    zoneY: std(0xf1c40f, { rough: 0.7 }),
    zoneO: std(0xe67e22, { rough: 0.7 }),
    zoneR: std(0xc0392b, { rough: 0.7 }),
    lamp: std(0x22ff55, { rough: 0.4, emissive: 0x22ff55 }),
    screenBg: std(0x0e1a2a, { rough: 0.3, emissive: 0x0a1626 }),
    screenGood: std(0x32e07a, { rough: 0.4, emissive: 0x32e07a }),
    alarm: std(0xff2a2a, { rough: 0.4, emissive: 0xff2a2a }),
    desk: std(0x7a6a58, { rough: 0.7 }),
    chair: std(0x2c3a4a, { rough: 0.8 }),
    heater: std(0xff5a2a, { rough: 0.5, emissive: 0xff3a10 }),
  };
}
export type NMats = ReturnType<typeof createNuclearMats>;
