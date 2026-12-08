// Prototype catalogue: 20 bridges, 10 interchanges, 5 flyovers, 5 expressways. All built in code, all parametric by length.
// Place one in the world later with: const g = buildPrototype('bridge-14', 900); g.position.set(x, groundY, z); g.rotation.y = yaw; root.add(g);
import type * as THREE from 'three';
import { BRIDGES } from './Bridges';
import { INTERCHANGES } from './Interchanges';
import { FLYOVERS } from './Flyovers';
import { EXPRESSWAYS } from './Expressways';
import { RAILWAY_STATIONS, METRO_STATIONS } from './Stations';
import { TRAINS } from './Trains';
import type { ProtoDef, ProtoCategory } from './Types';
import { engBegin, engEnd, type EngReport } from './Eng';

/** Every build runs through the engineering checker: group.userData.eng holds the report. */
function withEng(d: ProtoDef): ProtoDef {
  const raw = d.build;
  const kind = d.category === 'bridge' ? 'bridge' : d.category === 'train' ? 'train' : d.category === 'railway' || d.category === 'metro' ? 'station' : 'road';
  return { ...d, build: (L: number) => { engBegin(); const g = raw(L); g.userData.eng = engEnd(g, kind) as EngReport; return g; } };
}
export { STD } from './Eng';
export type { EngReport, Check } from './Eng';

export type { ProtoDef, ProtoCategory, ProtoInfo } from './Types';
export { BRIDGES, INTERCHANGES, FLYOVERS, EXPRESSWAYS, RAILWAY_STATIONS, METRO_STATIONS, TRAINS };

export const ALL_PROTOTYPES: readonly ProtoDef[] = ([...BRIDGES, ...INTERCHANGES, ...FLYOVERS, ...EXPRESSWAYS, ...RAILWAY_STATIONS, ...METRO_STATIONS, ...TRAINS] as ProtoDef[]).map(withEng);

export function getPrototype(id: string): ProtoDef | undefined {
  return ALL_PROTOTYPES.find((p) => p.id === id);
}

export function prototypesOf(cat: ProtoCategory): ProtoDef[] {
  return ALL_PROTOTYPES.filter((p) => p.category === cat);
}

/** Build a design at the given length (clamped to its range). Dispose with disposePrototype(). */
export function buildPrototype(id: string, length?: number): THREE.Group {
  const d = getPrototype(id);
  if (!d) throw new Error('unknown prototype ' + id);
  const L = Math.min(d.maxLength, Math.max(d.minLength, length ?? d.defaultLength));
  return d.build(L);
}

/** Frees the geometries (materials are shared and stay). */
export function disposePrototype(g: THREE.Object3D): void {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.geometry.dispose();
  });
}
