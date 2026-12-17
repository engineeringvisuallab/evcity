import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { groundY, wheelDefs, type VehicleSpec } from './VehicleSpec';
import { EV_TEAL, makeLogoTexture, type LogoStyle } from './EVCityLogo';
import { carEnv } from './CarEnv';
import { POTATO_HL, POTATO_WHEEL_X, POTATO_WHEEL_Z, POTATO_WR, bodyPt, buildCanopyGeometry, buildFlyingButtress, loft, roofC, stations } from './PotatoShape';
import { Cockpit, COCKPITS, MiniCluster, type CockpitKit, type CockpitState } from './Cockpit';
import { PZ_BODY, PZ_MATS, PZ_WHEEL, decodePZ, type PZMat, type PZMesh } from './PotatoZData';
import { UI_FONT } from '../ui/theme';

type AnyMat = THREE.MeshLambertMaterial | THREE.MeshStandardMaterial;


export interface WheelNode {
  /** Moves up/down with the suspension. */
  pivot: THREE.Group;
  /** Yaw (steering). */
  steer: THREE.Group;
  /** Roll (wheel rotation about the axle). */
  spin: THREE.Group;
}

/**
 * A piece of the body that can break off. stage 0 = the shell (always stays, burns black);
 * 1..3 = comes off when the vehicle is damaged to 75 / 50 / 28 %; 4 = only flies off when it blows up.
 */
export interface ModelPart {
  obj: THREE.Object3D;
  stage: 0 | 1 | 2 | 3 | 4;
}

/**
 * One cross-section of a lofted body shell: half width `w`, bottom / top height above the GROUND (`hb`, `ht`) and the corner
 * radii (`r` = top corners, `rb` = bottom corners, default `r`). A shell is a row of sections at growing z (rear -> front).
 */
interface Section {
  z: number;
  w: number;
  hb: number;
  ht: number;
  r: number;
  rb?: number;
  /** sideways offset of the section centre (thin side walls of a hollow body) */
  cx?: number;
  /** extra height of the middle of the top above the edges (a slightly raised bonnet / boot lid: the top is a gentle arch, not flat) */
  crown?: number;
}

/** Linear interpolation of a section table at `z`. */
function sectionAt(t: Section[], z: number): Section {
  if (z <= t[0].z) return { ...t[0], z };
  for (let i = 0; i < t.length - 1; i++) {
    const a = t[i];
    const b = t[i + 1];
    if (z <= b.z) {
      const k = (z - a.z) / (b.z - a.z);
      const l = (p: number, q: number) => p + (q - p) * k;
      return { z, w: l(a.w, b.w), hb: l(a.hb, b.hb), ht: l(a.ht, b.ht), r: l(a.r, b.r), rb: l(a.rb ?? a.r, b.rb ?? b.r), crown: l(a.crown ?? 0, b.crown ?? 0) };
    }
  }
  return { ...t[t.length - 1], z };
}

/**
 * Sedan: lower body (hood, wings, doors, deck) WITH the bumpers moulded in (2026-12-07 realistic pass: a compact family sedan like the
 * ones on Bangladeshi roads: short rounded nose, tall boot deck, body-colour bumpers). Nose +Z. Heights above the ground in metres.
 */
const SEDAN_LOWER: Section[] = [
  // boxier three-box classic (Roktim's photo): flat bonnet and boot, upright nose and tail, small corner radii
  { z: -2.2, w: 0.82, hb: 0.3, ht: 0.9, r: 0.06, rb: 0.07, crown: 0.004 },
  { z: -2.15, w: 0.86, hb: 0.26, ht: 0.95, r: 0.08, rb: 0.09, crown: 0.01 },
  { z: -2.03, w: 0.875, hb: 0.24, ht: 0.97, r: 0.1, rb: 0.1, crown: 0.018 },
  { z: -1.7, w: 0.88, hb: 0.23, ht: 0.975, r: 0.11, rb: 0.1, crown: 0.024 },
  { z: -1.1, w: 0.885, hb: 0.21, ht: 0.96, r: 0.12, rb: 0.1, crown: 0.012 },
  { z: -0.2, w: 0.885, hb: 0.2, ht: 0.93, r: 0.12, rb: 0.1 },
  { z: 0.8, w: 0.88, hb: 0.2, ht: 0.9, r: 0.11, rb: 0.1, crown: 0.012 },
  { z: 1.4, w: 0.875, hb: 0.22, ht: 0.86, r: 0.1, rb: 0.1, crown: 0.03 },
  { z: 1.85, w: 0.87, hb: 0.24, ht: 0.83, r: 0.09, rb: 0.1, crown: 0.026 },
  { z: 2.08, w: 0.86, hb: 0.27, ht: 0.8, r: 0.08, rb: 0.09, crown: 0.014 },
  { z: 2.2, w: 0.82, hb: 0.3, ht: 0.75, r: 0.06, rb: 0.08, crown: 0.004 },
];

/** Catmull-Rom resampling of a section table into `n` sections (smooth curved body instead of straight facets between the key sections). */
function smoothSections(t: Section[], n: number): Section[] {
  const keys = ['z', 'w', 'hb', 'ht', 'r'] as const;
  const get = (i: number, k: (typeof keys)[number] | 'rb' | 'crown'): number => {
    const c = t[Math.max(0, Math.min(t.length - 1, i))];
    return k === 'rb' ? (c.rb ?? c.r) : k === 'crown' ? (c.crown ?? 0) : c[k];
  };
  const out: Section[] = [];
  for (let q = 0; q < n; q++) {
    const u = (q / (n - 1)) * (t.length - 1);
    const i = Math.min(t.length - 2, Math.floor(u)), f = u - i;
    const cr = (k: (typeof keys)[number] | 'rb' | 'crown'): number => {
      const p0 = get(i - 1, k), p1 = get(i, k), p2 = get(i + 1, k), p3 = get(i + 2, k);
      return 0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
    };
    out.push({ z: cr('z'), w: cr('w'), hb: cr('hb'), ht: cr('ht'), r: cr('r'), rb: cr('rb'), crown: Math.max(0, cr('crown')) });
  }
  return out;
}

/** Sedan: greenhouse (glass). Narrower on top (tumblehome), sloping windscreen and rear window. */
const SEDAN_CABIN: Section[] = [
  { z: -1.3, w: 0.72, hb: 0.86, ht: 0.92, r: 0.02, rb: 0.02 },
  { z: -1.05, w: 0.72, hb: 0.86, ht: 1.24, r: 0.2, rb: 0.02 },
  { z: -0.7, w: 0.7, hb: 0.86, ht: 1.43, r: 0.22, rb: 0.02 },
  { z: -0.1, w: 0.7, hb: 0.86, ht: 1.45, r: 0.22, rb: 0.02 },
  { z: 0.3, w: 0.71, hb: 0.86, ht: 1.43, r: 0.22, rb: 0.02 },
  { z: 0.55, w: 0.73, hb: 0.86, ht: 1.18, r: 0.2, rb: 0.02 },
  { z: 0.85, w: 0.76, hb: 0.86, ht: 0.93, r: 0.02, rb: 0.02 },
];

/** Hypercar: lower body. Low wedge nose, wide rear haunches, tapered tail. Heights above the ground in metres. */
const HYPER_LOWER: Section[] = [
  { z: -2.25, w: 0.7, hb: 0.3, ht: 0.74, r: 0.12, rb: 0.08 },
  { z: -2.1, w: 0.84, hb: 0.26, ht: 0.88, r: 0.2, rb: 0.1 },
  { z: -1.6, w: 0.96, hb: 0.18, ht: 0.96, r: 0.22, rb: 0.1 },
  { z: -0.9, w: 0.94, hb: 0.16, ht: 0.86, r: 0.2, rb: 0.1 },
  { z: 0.1, w: 0.9, hb: 0.15, ht: 0.72, r: 0.18, rb: 0.08 },
  { z: 1.0, w: 0.93, hb: 0.16, ht: 0.8, r: 0.2, rb: 0.1 },
  { z: 1.45, w: 0.94, hb: 0.16, ht: 0.76, r: 0.2, rb: 0.1 },
  { z: 1.8, w: 0.9, hb: 0.16, ht: 0.62, r: 0.2, rb: 0.1 },
  { z: 2.1, w: 0.8, hb: 0.15, ht: 0.48, r: 0.18, rb: 0.08 },
  { z: 2.25, w: 0.66, hb: 0.17, ht: 0.4, r: 0.15, rb: 0.06 },
];

/** Hypercar: teardrop glass canopy, raked windscreen and a fastback rear window. */
const HYPER_CABIN: Section[] = [
  { z: -1.35, w: 0.55, hb: 0.84, ht: 0.9, r: 0.02, rb: 0.02 },
  { z: -1.05, w: 0.62, hb: 0.8, ht: 1.06, r: 0.25, rb: 0.02 },
  { z: -0.5, w: 0.68, hb: 0.7, ht: 1.14, r: 0.3, rb: 0.02 },
  { z: 0.1, w: 0.7, hb: 0.7, ht: 1.12, r: 0.3, rb: 0.02 },
  { z: 0.65, w: 0.7, hb: 0.7, ht: 0.98, r: 0.25, rb: 0.02 },
  { z: 1.05, w: 0.68, hb: 0.7, ht: 0.78, r: 0.02, rb: 0.02 },
];

/** EVHypar (hyper-GT SUV): low, wide body: long bonnet, wide rear haunches, wedge nose, kammback tail. Heights above the ground in metres. */
const EVH_SHELL: Section[] = [
  { z: -2.45, w: 0.78, hb: 0.38, ht: 1.0, r: 0.16, rb: 0.08 },
  { z: -2.36, w: 0.92, hb: 0.3, ht: 1.1, r: 0.2, rb: 0.1 },
  { z: -1.95, w: 1.0, hb: 0.22, ht: 1.16, r: 0.22, rb: 0.1 },
  { z: -1.2, w: 1.0, hb: 0.2, ht: 1.14, r: 0.2, rb: 0.1 },
  { z: -0.1, w: 0.97, hb: 0.2, ht: 1.08, r: 0.18, rb: 0.1 },
  { z: 0.9, w: 0.97, hb: 0.2, ht: 1.04, r: 0.18, rb: 0.1 },
  { z: 1.5, w: 0.99, hb: 0.2, ht: 0.98, r: 0.18, rb: 0.1 },
  { z: 2.05, w: 0.94, hb: 0.2, ht: 0.8, r: 0.17, rb: 0.09 },
  { z: 2.33, w: 0.84, hb: 0.22, ht: 0.64, r: 0.15, rb: 0.08 },
  { z: 2.45, w: 0.68, hb: 0.26, ht: 0.52, r: 0.13, rb: 0.06 },
];

/** EVHypar: long teardrop glasshouse: strongly raked windscreen and a sloping fastback tailgate window. */
const EVH_CABIN: Section[] = [
  { z: -2.0, w: 0.72, hb: 1.02, ht: 1.1, r: 0.02, rb: 0.02 },
  { z: -1.7, w: 0.8, hb: 1.02, ht: 1.36, r: 0.22, rb: 0.02 },
  { z: -0.9, w: 0.88, hb: 1.02, ht: 1.55, r: 0.28, rb: 0.02 },
  { z: 0.1, w: 0.89, hb: 1.02, ht: 1.57, r: 0.28, rb: 0.02 },
  { z: 0.85, w: 0.87, hb: 1.02, ht: 1.34, r: 0.22, rb: 0.02 },
  { z: 1.45, w: 0.82, hb: 1.02, ht: 1.02, r: 0.02, rb: 0.02 },
];

/** Suprim: low, wide wedge body with a long tail. Heights above the ground in metres. */
const SUP_SHELL: Section[] = [
  { z: -2.4, w: 0.72, hb: 0.3, ht: 0.78, r: 0.12, rb: 0.08 },
  { z: -2.25, w: 0.88, hb: 0.24, ht: 0.92, r: 0.2, rb: 0.1 },
  { z: -1.7, w: 0.99, hb: 0.18, ht: 0.99, r: 0.22, rb: 0.1 },
  { z: -0.9, w: 0.97, hb: 0.16, ht: 0.9, r: 0.2, rb: 0.1 },
  { z: 0.0, w: 0.93, hb: 0.15, ht: 0.76, r: 0.18, rb: 0.08 },
  { z: 0.9, w: 0.96, hb: 0.16, ht: 0.8, r: 0.2, rb: 0.1 },
  { z: 1.5, w: 0.96, hb: 0.16, ht: 0.72, r: 0.2, rb: 0.1 },
  { z: 2.0, w: 0.88, hb: 0.16, ht: 0.55, r: 0.18, rb: 0.08 },
  { z: 2.28, w: 0.74, hb: 0.17, ht: 0.42, r: 0.15, rb: 0.06 },
  { z: 2.4, w: 0.58, hb: 0.2, ht: 0.36, r: 0.12, rb: 0.05 },
];

/** Suprim: teardrop glass canopy. */
const SUP_CABIN: Section[] = [
  { z: -1.4, w: 0.58, hb: 0.84, ht: 0.9, r: 0.02, rb: 0.02 },
  { z: -1.1, w: 0.64, hb: 0.8, ht: 1.1, r: 0.25, rb: 0.02 },
  { z: -0.5, w: 0.7, hb: 0.72, ht: 1.2, r: 0.3, rb: 0.02 },
  { z: 0.2, w: 0.7, hb: 0.72, ht: 1.18, r: 0.3, rb: 0.02 },
  { z: 0.75, w: 0.7, hb: 0.72, ht: 1.0, r: 0.25, rb: 0.02 },
  { z: 1.15, w: 0.66, hb: 0.7, ht: 0.76, r: 0.02, rb: 0.02 },
];

/**
 * Jeep (2026-12-15 real-shape pass): narrow flat tub + a narrower bonnet that tapers to a flat upright grille. The wheels stand
 * outside the body under separate flat fenders. Keep the tub / cabin width in step with COCKPITS.jeep and PoliceLivery.
 */
/** Jeep (real Thar Roxx size): body wall half width 0.865 (1.73 m), black flares out to 0.935 (1.87 m), rocker 0.48, door sill 0.58, rim 1.12. */
const JEEP_W = 0.865;
const JEEP_FLARE = 0.935;
const JEEP_HT = 1.12;
const JEEP_ROCK = 0.48;
const JEEP_SILL = 0.58;
const JEEP_ARCH_GAP = 0.105; // wheel arch opening = tyre radius + this
const JEEP_FLARE_BAND = 0.085; // width of the flat flare face around the arch
const JEEP_FLARE_OUT = 0.125; // flare + skirt reach this far (radially) beyond the arch opening
let busSignTex: THREE.CanvasTexture | null = null;
let busSignMat: THREE.MeshBasicMaterial | null = null;
/** Lit destination board on the front of the bus (one shared texture). */
function busSign(): THREE.MeshBasicMaterial {
  if (busSignMat) return busSignMat;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#140b00';
  g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#ffb000';
  g.font = `700 34px ${UI_FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('EVCity  ·  সিটি সার্কুলার', 256, 34);
  busSignTex = new THREE.CanvasTexture(c);
  busSignTex.colorSpace = THREE.SRGBColorSpace;
  busSignMat = new THREE.MeshBasicMaterial({ map: busSignTex, toneMapped: false });
  return busSignMat;
}

/** Pickup: greenhouse (glass) with a raked windscreen. */
const PICK_CABIN: Section[] = [
  { z: -0.42, w: 0.86, hb: 1.3, ht: 1.88, r: 0.05, rb: 0.02 },
  { z: -0.3, w: 0.86, hb: 1.3, ht: 1.95, r: 0.08, rb: 0.02 },
  { z: 0.62, w: 0.86, hb: 1.3, ht: 1.95, r: 0.08, rb: 0.02 },
  { z: 1.0, w: 0.86, hb: 1.3, ht: 1.36, r: 0.02, rb: 0.02 },
];

/** Pickup: one smooth body from the cab back wall to the nose (doors, wings, bonnet). Heights above the ground. */
const PICK_LOWER: Section[] = [
  { z: -0.44, w: 0.9, hb: 0.52, ht: 1.33, r: 0.07, rb: 0.08 },
  { z: 0.5, w: 0.905, hb: 0.52, ht: 1.33, r: 0.07, rb: 0.08 },
  { z: 1.0, w: 0.905, hb: 0.52, ht: 1.33, r: 0.08, rb: 0.08 },
  { z: 1.6, w: 0.9, hb: 0.52, ht: 1.29, r: 0.1, rb: 0.08 },
  { z: 2.2, w: 0.895, hb: 0.54, ht: 1.22, r: 0.12, rb: 0.08 },
  { z: 2.5, w: 0.88, hb: 0.6, ht: 1.17, r: 0.14, rb: 0.08 },
  { z: 2.62, w: 0.84, hb: 0.7, ht: 1.12, r: 0.12, rb: 0.06 },
];

/** Cargo truck cab-over cab: painted lower shell, glass band, roof. */
const TRUCK_CAB_LOW: Section[] = [
  { z: 3.15, w: 1.25, hb: 1.0, ht: 1.8, r: 0.08, rb: 0.05 },
  { z: 4.95, w: 1.25, hb: 1.0, ht: 1.8, r: 0.08, rb: 0.05 },
  { z: 5.1, w: 1.2, hb: 1.05, ht: 1.78, r: 0.1, rb: 0.08 },
];
const TRUCK_CAB_GLASS: Section[] = [
  { z: 3.18, w: 1.22, hb: 1.8, ht: 2.88, r: 0.08, rb: 0.02 },
  { z: 4.92, w: 1.22, hb: 1.8, ht: 2.88, r: 0.08, rb: 0.02 },
  { z: 5.06, w: 1.2, hb: 1.8, ht: 2.3, r: 0.03, rb: 0.02 },
];
const TRUCK_CAB_ROOF: Section[] = [
  { z: 3.12, w: 1.27, hb: 2.86, ht: 3.0, r: 0.1, rb: 0.01 },
  { z: 4.85, w: 1.27, hb: 2.86, ht: 3.0, r: 0.1, rb: 0.01 },
  { z: 5.08, w: 1.2, hb: 2.8, ht: 2.92, r: 0.06, rb: 0.01 },
];

/**
 * Procedural low-poly vehicles (no model files). Faces +Z, left side is +X, origin = chassis centre.
 * Wheel order matches the Rapier wheels (see wheelDefs): for the 4-wheel cars 0 front-left, 1 front-right, 2 rear-left, 3 rear-right.
 * Sedan / jeep / bike / rickshaw / auto / bus / tank.
 */
export class VehicleModel {
  readonly root = new THREE.Group();
  readonly wheels: WheelNode[] = [];
  readonly parts: ModelPart[] = [];
  /** Tank only: turret (yaw), barrel (pitch) and the muzzle point (+Z is the firing direction). */
  turret: THREE.Group | null = null;
  barrel: THREE.Group | null = null;
  muzzle: THREE.Object3D | null = null;
  /** Driver's door, hinged at its front edge (sedan, jeep, bus). null on open vehicles (bike, rickshaw, auto, tank). */
  driverDoor: THREE.Group | null = null;
  /** Passenger's door on the other (+X) side, also cut from the body (2026-12-07: "door 2 pash theke khulbe"). null if there is none. */
  passengerDoor: THREE.Group | null = null;
  /** Jeep only: swing tailgate (hinged on the right seen from behind) and the lift-up rear glass. See setRearOpen. */
  tailgate: THREE.Group | null = null;
  rearGlass: THREE.Group | null = null;
  /** Jeep only: the two rear side doors (hinged at the front edge). */
  rearDoors: THREE.Group[] = [];
  private mats: AnyMat[] = [];
  private geos: THREE.BufferGeometry[] = [];
  private gy: number;
  /** Suprim: folding wings (open 0..1 -> swing out about the vertical axis) and the four VTOL thruster arms. */
  private wingG: { g: THREE.Group; sx: number }[] = [];
  private armG: { g: THREE.Group; sx: number; bar: THREE.Mesh; pod: THREE.Group; rotor: THREE.Group; disc: THREE.Mesh; glow: THREE.Mesh; glowM: THREE.MeshBasicMaterial; discM: THREE.MeshBasicMaterial }[] = [];
  private rotorAngle = 0;
  /** Real cockpit (dash, live speedometer, steering wheel, seats, windscreen, wipers) of the enclosed cars and the bus. */
  cockpit: Cockpit | null = null;
  /** Driver's-eye position (chassis-local) for vehicles whose eye is not a seated driver (the tank: commander's hatch above the turret). */
  eyeOverride: THREE.Vector3 | null = null;
  /** Live instrument displays of the bike / auto / rickshaw (they sit on the handlebar and turn with the fork). */
  private miniClusters: MiniCluster[] = [];
  private frameT = performance.now();
  /** Cabin materials that are lit from inside (they dim at night). */
  private cabinMats: THREE.MeshLambertMaterial[] = [];
  private cabinLevel = -1;
  /** Window glass: nearly clear in the driver's-eye view. */
  private glassMats: (THREE.MeshPhysicalMaterial | THREE.MeshLambertMaterial)[] = [];

  constructor(private spec: VehicleSpec) {
    this.gy = groundY(spec);
    switch (spec.look.kind) {
      case 'sedan': this.sedan(); break;
      case 'jeep': this.jeep(); break;
      case 'hypercar': this.hypercar(); break;
      case 'potato': this.potato(); break;
      case 'potatoz': this.potatoZ(); break;
      case 'evbike': this.evbike(); break;
      case 'evhypar': this.evhypar(); break;
      case 'suprim': this.suprim(); break;
      case 'rickshaw': this.rickshaw(); break;
      case 'auto': this.auto(); break;
      case 'bus': this.bus(); break;
      case 'tank': this.tank(); break;
      case 'tractor': this.tractor(); break;
      case 'combine': this.combine(); break;
      case 'pickup': this.pickup(); break;
      case 'truck': this.truck(); break;
    }
    if (spec.look.kind !== 'potatoz') this.wheelsAndSpare(); // Potato Z hangs the model's own wheels in potatoZ()
  }

  // ------------------------------------------------------------------ helpers
  private mat(c: number, extra: Partial<THREE.MeshLambertMaterialParameters> = {}): THREE.MeshLambertMaterial {
    const m = new THREE.MeshLambertMaterial({ color: c, ...extra });
    this.mats.push(m);
    return m;
  }

  /** Interior material: Lambert + a little emissive of its own colour, so faces that look DOWN (the roof lining) are not pitch black. */
  private cabin(c: number): THREE.MeshLambertMaterial {
    const m = this.mat(c, { emissive: c, emissiveIntensity: 0.42 });
    this.cabinMats.push(m);
    return m;
  }

  /** Physically based material (reflects the shared sky cube): paint, glass, chrome, rubber. */
  private pbr(c: number, extra: THREE.MeshPhysicalMaterialParameters = {}): THREE.MeshPhysicalMaterial {
    const m = new THREE.MeshPhysicalMaterial({ color: c, envMap: carEnv(), ...extra });
    this.mats.push(m);
    return m;
  }

  /** Metallic clear-coated car paint. */
  private carPaint(c: number): THREE.MeshPhysicalMaterial {
    return this.pbr(c, { metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1 });
  }

  /** Dark tinted, glossy window glass (you still see the people inside). */
  private carGlass(): THREE.MeshPhysicalMaterial {
    // clear glass with a light blue-grey tint (Roktim 2026-12-07: the dark glass looked like a solid wall: you must see the people inside)
    const m = this.pbr(0x8fa6b4, { metalness: 0, roughness: 0.02, transparent: true, opacity: 0.28, envMapIntensity: 0.9, depthWrite: false });
    m.userData.baseOpacity = 0.28;
    this.glassMats.push(m);
    return m;
  }

  /** Builds the real cockpit from COCKPITS[kind]. `driverOnly`: only the driver's seat (the bus has its own passenger seats). */
  private buildCockpit(driverOnly = false): void {
    const spec = this.spec;
    const d = COCKPITS[spec.look.kind];
    if (!d) return;
    const gy = this.gy;
    const hip = (s: { x: number; y: number; z: number }) => ({ x: s.x, h: s.y - gy, z: s.z });
    const s0 = spec.seat;
    const list = (driverOnly ? [s0] : [s0, ...(spec.seats ?? [])]).map(hip);
    const kit: CockpitKit = {
      root: this.root,
      gy,
      cabin: (c) => this.cabin(c),
      mat: (c, e) => this.mat(c, e),
      geo: (g) => {
        this.geos.push(g);
        return g;
      },
      part: (o) => {
        this.parts.push({ obj: o, stage: 4 });
      },
    };
    this.cockpit = new Cockpit(kit, d, { x: s0.x, h: s0.y - gy, z: s0.z, scale: s0.scale }, list);
    this.setCabinLight(0.42);
  }

  /** 0 = closed, 1 = fully open. The tailgate swings out first, then the glass lifts (the spare wheel would be in its way). */
  setRearOpen(k: number): void {
    const u = Math.max(0, Math.min(1, k));
    if (this.tailgate) this.tailgate.rotation.y = 1.6 * Math.min(1, u * 1.6);
    if (this.rearGlass) this.rearGlass.rotation.x = 1.25 * Math.max(0, (u - 0.5) * 2);
  }

  /** Cabin ambient (0 = dark, ~0.42 = day). Cheap: does nothing unless the level changed. */
  setCabinLight(level: number): void {
    if (Math.abs(level - this.cabinLevel) < 0.02) return;
    this.cabinLevel = level;
    for (const m of this.cabinMats) m.emissiveIntensity = level;
  }

  /** The driver's-eye view: window glass nearly clear, the cluster redraws. */
  setDriverView(on: boolean): void {
    for (const m of this.glassMats) {
      const base = (m.userData.baseOpacity as number | undefined) ?? m.opacity;
      m.userData.baseOpacity = base;
      m.opacity = on ? Math.min(base, 0.1) : base;
    }
    this.cockpit?.setActive(on);
    for (const m of this.miniClusters) m.setActive(on);
  }

  /** True when this model has a cockpit or a handlebar display that needs the live telemetry. */
  get hasLiveDials(): boolean {
    return this.cockpit !== null || this.miniClusters.length > 0;
  }

  /** Once per frame for the vehicle the player drives. */
  cockpitFrame(s: CockpitState): void {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.frameT) / 1000);
    this.frameT = now;
    this.cockpit?.update(s);
    for (const m of this.miniClusters) m.update(s, dt);
  }

  private addMini(g: THREE.Object3D, w: number, h: number, maxKmh: number, maxKw: number, x: number, y: number, z: number, rx: number): void {
    const mc = new MiniCluster(w, h, maxKmh, maxKw);
    mc.mesh.position.set(x, y, z);
    mc.mesh.rotation.order = 'YXZ';
    mc.mesh.rotation.set(rx, Math.PI, 0); // faces the rider (-z), tilted up
    g.add(mc.mesh);
    this.miniClusters.push(mc);
  }

  private chromeMat(): THREE.MeshPhysicalMaterial {
    return this.pbr(0xe4e8ec, { metalness: 1, roughness: 0.1, envMapIntensity: 1.2 });
  }

  private mesh(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = this.root): THREE.Mesh {
    this.geos.push(g);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /** Box, chassis-local height y. */
  private box(w: number, h: number, l: number, m: THREE.Material, x: number, y: number, z: number, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root): THREE.Mesh {
    const mesh = this.mesh(new THREE.BoxGeometry(w, h, l), m, x, y, z, parent);
    if (parent === this.root) this.parts.push({ obj: mesh, stage });
    return mesh;
  }

  /** Box, height y metres ABOVE THE GROUND. */
  private boxG(w: number, h: number, l: number, m: THREE.Material, x: number, y: number, z: number, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root): THREE.Mesh {
    return this.box(w, h, l, m, x, this.gy + y, z, stage, parent);
  }

  /** Rounded tyre (lathe profile, axis = Y). */
  private makeTyre(r: number, w: number, knobby = false, rimFrac = 0.62): THREE.BufferGeometry {
    const hw = w / 2;
    const rin = r * rimFrac;
    const prof = [
      [rin, -hw * 0.85], [r * 0.8, -hw], [r * 0.93, -hw * 0.93], [r * 0.985, -hw * 0.55], [r, -hw * 0.2],
      [r, hw * 0.2], [r * 0.985, hw * 0.55], [r * 0.93, hw * 0.93], [r * 0.8, hw], [rin, hw * 0.85],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const segs = knobby ? 40 : 28;
    const g = new THREE.LatheGeometry(prof, segs);
    if (knobby) {
      // mud-terrain tread: raised blocks in a staggered pattern (centre blocks on even segments, shoulder blocks on odd ones)
      const pos = g.getAttribute('position') as THREE.BufferAttribute;
      const n = prof.length;
      for (let i = 0; i < pos.count; i++) {
        const seg = Math.floor(i / n);
        const j = i % n;
        const y = pos.getY(i);
        const rad = Math.hypot(pos.getX(i), pos.getZ(i));
        if (rad < r * 0.9) continue;
        const shoulder = Math.abs(y) > hw * 0.45;
        const raised = shoulder ? seg % 2 === 1 : seg % 2 === 0;
        const k = raised ? 1.045 : 0.985;
        if (j >= 0 && j < n) {
          pos.setX(i, pos.getX(i) * k);
          pos.setZ(i, pos.getZ(i) * k);
        }
      }
      g.computeVertexNormals();
    }
    this.geos.push(g);
    return g;
  }

  // ------------------------------------------------------------------ lofted bodywork
  /** Rounded-rectangle ring of a section, counter-clockwise seen from +Z: [x, height above ground][]. */
  private ring(sec: Section, K = 4, crowned = false): [number, number][] {
    const hgt = Math.max(0.01, sec.ht - sec.hb);
    let rt = Math.max(0.005, Math.min(sec.r, sec.w - 0.005));
    let rb = Math.max(0.005, Math.min(sec.rb ?? sec.r, sec.w - 0.005));
    const k = Math.min(1, (hgt - 0.002) / (rt + rb));
    rt *= Math.max(0.05, k);
    rb *= Math.max(0.05, k);
    const w = sec.w;
    const pts: [number, number][] = [];
    const arc = (cx: number, cy: number, R: number, a0: number) => {
      for (let i = 0; i <= K; i++) {
        const a = a0 + ((Math.PI / 2) * i) / K;
        pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
      }
    };
    arc(w - rb, sec.hb + rb, rb, -Math.PI / 2);
    arc(w - rt, sec.ht - rt, rt, 0);
    if (crowned) {
      // gentle arch across the top (right -> left): the middle is `crown` higher than the edges
      const span = Math.max(0.01, w - rt);
      for (const u of [0.5, 0, -0.5]) pts.push([u * span, sec.ht + (sec.crown ?? 0) * (1 - u * u)]);
    }
    arc(-(w - rt), sec.ht - rt, rt, Math.PI / 2);
    arc(-(w - rb), sec.hb + rb, rb, Math.PI);
    if (sec.cx) for (const q of pts) q[0] += sec.cx;
    return pts;
  }

  /**
   * HOLLOW BODY (Roktim 2026-12-07: "bhitore akta mesh er moto"): a closed loft was a solid block up to the window line, so from outside the
   * cabin looked like a table top and the people inside could not be seen. The cabin part (z0 .. z1) is now an open shell: two thin side
   * walls (doors) and a floor; only the part in front of z1 (bonnet / nose) and behind z0 (boot) stay closed (their end caps are the
   * firewall and the rear bulkhead).
   */
  private hollowLoft(t: Section[], z0: number, z1: number, m: THREE.Material, stage: ModelPart['stage'] = 0, floorH = 0.08, gap: [number, number] | null = null, openRear = false): void {
    const front = [sectionAt(t, z1), ...t.filter((q) => q.z > z1 + 0.005)];
    const rear = [...t.filter((q) => q.z < z0 - 0.005), sectionAt(t, z0)];
    this.loft(front.length >= 2 ? front : [sectionAt(t, z1 - 0.04), sectionAt(t, z1)], m, stage);
    if (!openRear) this.loft(rear.length >= 2 ? rear : [sectionAt(t, z0), sectionAt(t, z0 + 0.04)], m, stage);
    const mid = [sectionAt(t, z0), ...t.filter((q) => q.z > z0 && q.z < z1), sectionAt(t, z1)];
    const th = 0.035;
    const wall = (sx: number, sec: Section[]): void => {
      if (sec.length < 2 || sec[sec.length - 1].z - sec[0].z < 0.01) return;
      this.loft(sec.map((q) => ({ z: q.z, w: th, cx: sx * (q.w - th), hb: q.hb, ht: q.ht, r: Math.min(0.03, q.r), rb: Math.min(0.03, q.rb ?? q.r) })), m, stage);
    };
    for (const sx of [1, -1]) {
      if (gap) {
        // the door openings on BOTH sides: the wall stops at the door's back edge and starts again at its front edge
        const [zb, zf] = gap;
        wall(sx, [...mid.filter((q) => q.z < zb), sectionAt(t, zb)]);
        wall(sx, [sectionAt(t, zf), ...mid.filter((q) => q.z > zf)]);
        // the sill below the door stays (you step over it)
        this.loft([sectionAt(t, zb), sectionAt(t, zf)].map((q) => ({ z: q.z, w: th, cx: sx * (q.w - th), hb: q.hb, ht: q.hb + 0.1, r: 0.01, rb: Math.min(0.03, q.rb ?? q.r) })), m, stage);
      } else wall(sx, mid);
    }
    this.loft(mid.map((q) => ({ z: q.z, w: q.w - 0.02, hb: q.hb, ht: q.hb + floorH, r: 0.02, rb: q.rb ?? q.r })), m, stage); // floor pan
  }

  /**
   * A smooth shell through the sections (rear -> front): rounded corners, smooth shading along the body, flat end caps.
   * The geometry is centred on its own middle so the piece spins around itself when it breaks off.
   */
  private loft(sections: Section[], m: THREE.Material, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root, base: number = this.gy, openBottom = false, noRearCap = false): THREE.Mesh {
    const crowned = sections.some((q) => (q.crown ?? 0) > 0);
    const rings = sections.map((sec) => this.ring(sec, 4, crowned));
    const N = rings[0].length;
    const S = sections.length;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < S; i++) for (let j = 0; j < N; j++) pos.push(rings[i][j][0], base + rings[i][j][1], sections[i].z);
    for (let i = 0; i < S - 1; i++) {
      for (let j = 0; j < N; j++) {
        if (openBottom && j === N - 1) continue; // glass greenhouse: no glass sheet across the cabin at the window line
        const a = i * N + j;
        const b = i * N + ((j + 1) % N);
        const c = (i + 1) * N + ((j + 1) % N);
        const d = (i + 1) * N + j;
        idx.push(a, b, c, a, c, d);
      }
    }
    // end caps with their own vertices (flat normals)
    const cap = (i: number, front: boolean) => {
      const v0 = pos.length / 3; // first vertex of this cap
      let cx = 0;
      let cy = 0;
      for (let j = 0; j < N; j++) {
        pos.push(rings[i][j][0], base + rings[i][j][1], sections[i].z);
        cx += rings[i][j][0] / N;
        cy += rings[i][j][1] / N;
      }
      pos.push(cx, base + cy, sections[i].z);
      const c = v0 + N;
      for (let j = 0; j < N; j++) {
        const a = v0 + j;
        const b = v0 + ((j + 1) % N);
        if (front) idx.push(c, a, b);
        else idx.push(c, b, a);
      }
    };
    if (!noRearCap) cap(0, false);
    cap(S - 1, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -c.z);
    const mesh = this.mesh(g, m, c.x, c.y, c.z, parent);
    if (parent === this.root) this.parts.push({ obj: mesh, stage });
    return mesh;
  }

  /** A round bar from point `a` to point `b` (both [x, y, z] in `parent` coordinates). */
  private tube(a: number[], b: number[], r: number, m: THREE.Material, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root): THREE.Mesh {
    const va = new THREE.Vector3(a[0], a[1], a[2]);
    const vb = new THREE.Vector3(b[0], b[1], b[2]);
    const mesh = this.mesh(new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 8), m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, parent);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
    mesh.castShadow = r > 0.02;
    if (parent === this.root) this.parts.push({ obj: mesh, stage });
    return mesh;
  }

  /**
   * A smooth round strip along the upper corner of a section table (pillars + roof rail of a greenhouse), side `sx`, through the sections at `zs`.
   * `drop` moves it down from the corner (a window frame under the pillar).
   */
  private cornerStrip(t: Section[], sx: number, zs: number[], r: number, m: THREE.Material, stage: ModelPart['stage'] = 0, drop = 0): THREE.Mesh {
    const pts = zs.map((z) => {
      const s = sectionAt(t, z);
      const rr = Math.min(s.r, s.ht - s.hb);
      return new THREE.Vector3(sx * (s.w - rr * 0.29 + 0.004), this.gy + s.ht - rr * 0.29 - drop, z);
    });
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), zs.length * 6, r, 8, false);
    const mesh = this.mesh(g, m, 0, 0, 0);
    this.parts.push({ obj: mesh, stage });
    return mesh;
  }

  private cyl(r: number, len: number, seg = 12): THREE.CylinderGeometry {
    return new THREE.CylinderGeometry(r, r, len, seg);
  }


  // ------------------------------------------------------------------ models
  /**
   * A smooth shell through the sections (rear -> front): rounded corners, smooth shading along the body, flat end caps.
   * The geometry is centred on its own middle so the piece spins around itself when it breaks off.
   */
  private uloft(sections: Section[], m: THREE.Material, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root, off: THREE.Vector3 = new THREE.Vector3()): THREE.Mesh {
    const rings = sections.map((sec) => this.ring(sec));
    const N = rings[0].length;
    const S = sections.length;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < S; i++) for (let j = 0; j < N; j++) pos.push(rings[i][j][0], this.gy + rings[i][j][1], sections[i].z);
    for (let i = 0; i < S - 1; i++) {
      for (let j = 0; j < N; j++) {
        const a = i * N + j;
        const b = i * N + ((j + 1) % N);
        const c = (i + 1) * N + ((j + 1) % N);
        const d = (i + 1) * N + j;
        idx.push(a, b, c, a, c, d);
      }
    }
    // end caps with their own vertices (flat normals)
    const cap = (i: number, front: boolean) => {
      const base = pos.length / 3;
      let cx = 0;
      let cy = 0;
      for (let j = 0; j < N; j++) {
        pos.push(rings[i][j][0], this.gy + rings[i][j][1], sections[i].z);
        cx += rings[i][j][0] / N;
        cy += rings[i][j][1] / N;
      }
      pos.push(cx, this.gy + cy, sections[i].z);
      const c = base + N;
      for (let j = 0; j < N; j++) {
        const a = base + j;
        const b = base + ((j + 1) % N);
        if (front) idx.push(c, a, b);
        else idx.push(c, b, a);
      }
    };
    cap(0, false);
    cap(S - 1, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -c.z);
    const mesh = this.mesh(g, m, c.x - off.x, c.y - off.y, c.z - off.z, parent);
    if (parent === this.root) this.parts.push({ obj: mesh, stage });
    return mesh;
  }

  // ------------------------------------------------------------------ part helpers (rickshaw / auto / bus / tank) (y = height above the ground on the root, local y inside a group)
  private yy(y: number, parent: THREE.Object3D): number {
    return parent === this.root ? this.gy + y : y;
  }

  private reg<T extends THREE.Object3D>(o: T, stage: ModelPart['stage'], parent: THREE.Object3D): T {
    if (parent === this.root) this.parts.push({ obj: o, stage });
    return o;
  }

  /** Rounded box (soft edges). */
  private rbox(w: number, h: number, l: number, rad: number, m: THREE.Material, x: number, y: number, z: number, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root): THREE.Mesh {
    const g = new RoundedBoxGeometry(w, h, l, 2, Math.max(0.002, Math.min(rad, Math.min(w, h, l) / 2 - 0.001)));
    return this.reg(this.mesh(g, m, x, this.yy(y, parent), z, parent), stage, parent);
  }

  /** Cylinder along an axis. */
  private ucyl(rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, axis: 'x' | 'y' | 'z' = 'y', stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root, seg = 14, open = false): THREE.Mesh {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    else if (axis === 'z') g.rotateX(Math.PI / 2);
    return this.reg(this.mesh(g, m, x, this.yy(y, parent), z, parent), stage, parent);
  }

  /** Round tube between two points (ground-height coordinates on the root, local inside a group). */
  private utube(a: [number, number, number], b: [number, number, number], r: number, m: THREE.Material, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root, seg = 8): THREE.Mesh {
    const A = new THREE.Vector3(a[0], this.yy(a[1], parent), a[2]);
    const B = new THREE.Vector3(b[0], this.yy(b[1], parent), b[2]);
    const d = B.clone().sub(A);
    const len = d.length();
    const g = new THREE.CylinderGeometry(r, r, len, seg);
    const mesh = this.mesh(g, m, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, parent);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return this.reg(mesh, stage, parent);
  }

  /** Half cylinder shell over a wheel (mudguard), axis = X, covers the top half. */
  private guard(r: number, width: number, m: THREE.Material, x: number, y: number, z: number, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root, arc = Math.PI): THREE.Mesh {
    const g = new THREE.CylinderGeometry(r, r, width, 18, 1, true, 0, arc);
    g.rotateZ(Math.PI / 2);
    return this.reg(this.mesh(g, m, x, this.yy(y, parent), z, parent), stage, parent);
  }

  /** Merge many small pieces (already in final coordinates, ground heights on the root) into one mesh. */
  private fuse(list: THREE.BufferGeometry[], m: THREE.Material, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root): THREE.Mesh {
    const off = parent === this.root ? this.gy : 0;
    const merged = mergeGeometries(
      list.map((g) => {
        g.translate(0, off, 0);
        return g;
      }),
      false,
    );
    list.forEach((g) => g.dispose());
    if (!merged) throw new Error('VehicleModel.fuse: merge failed');
    merged.computeBoundingBox();
    const c = merged.boundingBox!.getCenter(new THREE.Vector3());
    merged.translate(-c.x, -c.y, -c.z);
    return this.reg(this.mesh(merged, m, c.x, c.y, c.z, parent), stage, parent);
  }

  /**
   * A solid slab: the side outline `poly` ([z, height above ground][], wheel arches included) extruded sideways from x0 to x1
   * with a soft bevel. `hole` cuts an opening (the inside of a tank track).
   */
  private profile(poly: [number, number][], x0: number, x1: number, bevel: number, m: THREE.Material, stage: ModelPart['stage'] = 0, hole?: [number, number][]): THREE.Mesh {
    const shape = new THREE.Shape();
    poly.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
    if (hole) {
      const p = new THREE.Path();
      hole.forEach(([z, y], i) => (i ? p.lineTo(z, y) : p.moveTo(z, y)));
      shape.holes.push(p);
    }
    const depth = Math.max(0.002, x1 - x0 - 2 * bevel);
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8 });
    g.rotateY(-Math.PI / 2); // shape x -> world z, extrusion -> world x
    g.computeBoundingBox();
    g.translate(x0 - g.boundingBox!.min.x, this.gy, 0);
    g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -c.z);
    return this.reg(this.mesh(g, m, c.x, c.y, c.z), stage, this.root);
  }

  /** Points of a wheel arch seen from the side, left to right (+z), from the body bottom `yb` up over the wheel and down again. */
  private arch(zc: number, hc: number, R: number, yb: number, n = 12): [number, number][] {
    const dx = Math.sqrt(Math.max(0.0001, R * R - (yb - hc) * (yb - hc)));
    const a0 = Math.atan2(yb - hc, dx);
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const a = Math.PI - a0 - ((Math.PI - 2 * a0) * i) / n;
      pts.push([zc + R * Math.cos(a), hc + R * Math.sin(a)]);
    }
    return pts;
  }


  private sedan(): void {
    const spec = this.spec;
    const paint = this.carPaint(spec.look.body);
    const trim = this.pbr(spec.look.accent, { metalness: 0.1, roughness: 0.5 });
    const glass = this.carGlass();
    const dark = this.pbr(0x0f1114, { roughness: 0.6, metalness: 0.1 });
    const interior = this.cabin(0x2a2e34);
    const chrome = this.chromeMat();
    const plate = this.mat(0xe9e6d8);
    const lightF = this.pbr(0xeef5ff, { emissive: 0xaecdff, emissiveIntensity: 0.55, roughness: 0.04, metalness: 0 });
    const lightR = this.pbr(0xd01414, { emissive: 0xa00000, roughness: 0.15, metalness: 0 });
    const revL = this.pbr(0xf2f2f2, { roughness: 0.1, metalness: 0 });
    const amber = this.pbr(0xff8a1a, { emissive: 0x5a2400, roughness: 0.15, metalness: 0 });
    const tint = this.pbr(0x161c22, { roughness: 0.04, metalness: 0.3, transparent: true, opacity: 0.9, envMapIntensity: 1.6 });
    const H = (h: number) => this.gy + h; // height above ground -> chassis-local y

    // ---- shell: lower body + greenhouse (glass) + roof ----
    const sedanLow = smoothSections(SEDAN_LOWER, 34);
    this.sedanSkin(sedanLow); // ONE single-layer skin, wheel arches and door openings really cut (built like jeepSkin)
    this.loft(smoothSections(SEDAN_CABIN, 16), glass, 4, this.root, this.gy, true);
    // roof: a 10 cm thick hat over the top of the glass (a little wider than the glass = roof edge), with the header rails
    const roof: Section[] = [-1.12, -0.9, -0.7, -0.1, 0.3, 0.34].map((z) => {
      const g = sectionAt(SEDAN_CABIN, z);
      const ht = g.ht + 0.008;
      return { z, w: g.w + 0.006, hb: ht - 0.1, ht, r: g.r, rb: 0.01 };
    });
    this.loft(roof, paint, 3);
    // bonnet and boot lid are part of the shell itself now (ONE layer with a gentle crown: `crown` in SEDAN_LOWER), no panels stacked on top

    // ---- bumpers: moulded into the body (SEDAN_LOWER); only the black lower intake / rear diffuser and a rubbing strip are separate ----
    this.loft([{ z: 2.05, w: 0.6, hb: 0.26, ht: 0.37, r: 0.05 }, { z: 2.215, w: 0.58, hb: 0.28, ht: 0.36, r: 0.05 }], dark, 1); // lower air intake
    this.loft([{ z: -2.19, w: 0.62, hb: 0.3, ht: 0.38, r: 0.05 }, { z: -2.07, w: 0.66, hb: 0.27, ht: 0.38, r: 0.05 }], dark, 2); // rear diffuser
    // ---- pillars, mirrors ----
    for (const sx of [1, -1]) {
      this.cornerStrip(SEDAN_CABIN, sx, [0.82, 0.68, 0.5, 0.3, -0.1, -0.5, -0.8, -1.02, -1.22], 0.045, paint, 4); // A pillar, roof rail, C pillar
      this.cornerStrip(SEDAN_CABIN, sx, [0.8, 0.62, 0.42, 0.25, -0.1, -0.5, -0.8, -0.98, -1.18], 0.014, dark, 4, 0.035); // black window frame below it
      const b = this.box(0.03, 0.5, 0.09, dark, sx * 0.712, H(1.13), -0.23, 4); // B pillar (black, between the side windows)
      b.rotation.z = sx * 0.06;
      const mir = this.mesh(new THREE.SphereGeometry(0.08, 12, 8), paint, sx * 0.95, H(0.99), 0.6); // mirror housing (rounded)
      mir.scale.set(1.0, 0.65, 0.55);
      this.parts.push({ obj: mir, stage: 3 });
      this.box(0.12, 0.025, 0.04, dark, sx * 0.86, H(0.96), 0.62, 3); // mirror arm
    }

    // ---- door seams, handles (the wheel arches are real openings in sedanSkin now) ----
    for (const sx of [1, -1]) {
      for (const z of [0.52, -0.22, -0.96]) this.box(0.006, 0.52, 0.012, dark, sx * 0.892, H(0.62), z, 0);
      for (const z of [0.3, -0.45]) this.box(0.012, 0.03, 0.14, chrome, sx * 0.893, H(0.8), z, 0);
    }

    this.shapedDoor(sedanLow, -0.24, 0.62, paint, chrome, interior, glass, SEDAN_CABIN); // driver's door (right-hand drive), cut from the body

    // ---- realism extras: LED lamps, chrome window trim, skirts, spoiler lip, fog lamps, aerial ----
    const redBar = this.mat(0xe01010, { emissive: 0x8a0000 });
    for (const sx of [1, -1]) {
      this.box(0.02, 0.012, 1.8, chrome, sx * 0.735, H(0.905), -0.2, 0); // chrome window-base trim
      this.box(0.03, 0.07, 1.85, trim, sx * 0.9, H(0.27), -0.2, 0); // side skirts
    }
    this.box(0.56, 0.02, 0.02, redBar, 0, H(0.8), -2.215, 2); // thin bar joining the tail lamps
    const aerial = this.mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.42, 6), dark, 0.5, H(1.33), -0.95);
    this.parts.push({ obj: aerial, stage: 3 });

    // ---- lights, grille, plates, exhaust ----
    for (const sx of [1, -1]) {
      // CLASSIC FRONT (Roktim's photo 2026-12-07: the old Bangladeshi family saloon): twin round headlamps in chrome rings set into a full-width grille
      for (const lx of [0.43, 0.6]) {
        this.ucyl(0.078, 0.078, 0.05, chrome, sx * lx, 0.6, 2.215, 'z', 2, this.root, 18); // chrome ring
        this.ucyl(0.064, 0.064, 0.05, lightF, sx * lx, 0.6, 2.232, 'z', 2, this.root, 18); // lamp glass
      }
      this.box(0.12, 0.05, 0.05, amber, sx * 0.62, H(0.43), 2.235, 2); // indicator under the lamps, on the bumper
      // chrome bumper end caps (wrap round the corners)
      this.rbox(0.08, 0.1, 0.3, 0.03, chrome, sx * 0.8, 0.37, 2.12, 1);
      this.rbox(0.08, 0.1, 0.3, 0.03, chrome, sx * 0.79, 0.39, -2.1, 2);
      // tail lamp cluster (2026-12-07): black bezel, big red lens, a white reverse segment and an amber indicator, so it reads on any paint colour
      const bez = this.box(0.42, 0.17, 0.06, dark, sx * 0.53, H(0.8), -2.19, 2);
      bez.rotation.y = -sx * 0.2;
      const tl = this.box(0.39, 0.14, 0.06, lightR, sx * 0.535, H(0.805), -2.205, 2); // wraparound tail lamp
      tl.rotation.y = -sx * 0.2;
      const rev = this.box(0.09, 0.045, 0.02, revL, sx * 0.43, H(0.77), -2.245, 2); // reverse lamp
      rev.rotation.y = -sx * 0.2;
      const ind = this.box(0.09, 0.045, 0.02, amber, sx * 0.61, H(0.77), -2.225, 2); // indicator
      ind.rotation.y = -sx * 0.2;
      const tl2 = this.box(0.06, 0.13, 0.22, lightR, sx * 0.83, H(0.81), -2.04, 2); // its side part
      tl2.rotation.y = sx * 0.12;
      this.box(0.06, 0.04, 0.02, dark, sx * 0.28, H(0.36), -2.25, 2); // rear reflector / fog lamp housing
      this.box(0.05, 0.025, 0.02, lightR, sx * 0.28, H(0.36), -2.262, 2);
    }
    this.box(1.42, 0.2, 0.04, chrome, 0, H(0.6), 2.2, 2); // grille surround (chrome)
    this.box(0.56, 0.15, 0.03, dark, 0, H(0.6), 2.215, 2); // grille between the lamps
    for (const gy of [0.56, 0.6, 0.64]) this.box(0.54, 0.012, 0.02, chrome, 0, H(gy), 2.232, 2); // horizontal chrome bars
    this.rbox(1.56, 0.1, 0.1, 0.035, chrome, 0, 0.37, 2.24, 1); // chrome bumpers, front and rear
    this.rbox(1.52, 0.1, 0.1, 0.035, chrome, 0, 0.39, -2.235, 2);
    this.box(1.6, 0.03, 0.02, dark, 0, H(0.37), 2.293, 1); // rubber strip on the bumper
    this.box(0.36, 0.11, 0.012, plate, 0, H(0.28), 2.25, 1); // number plates (Bangladesh: white, two lines)
    this.box(0.4, 0.15, 0.02, dark, 0, H(0.58), -2.215, 2); // plate recess
    this.box(0.36, 0.11, 0.012, plate, 0, H(0.58), -2.23, 2);
    this.box(0.22, 0.022, 0.004, dark, 0, H(0.605), -2.238, 2); // plate text: two lines (BOGURA METRO / number)
    this.box(0.3, 0.032, 0.004, dark, 0, H(0.56), -2.238, 2);
    this.box(0.3, 0.025, 0.02, chrome, 0, H(0.69), -2.225, 2); // boot garnish with the badge
    // tinted rear screen (the side windows stay clear so the people inside are seen), with the third brake lamp on top
    const rs = this.rbox(1.3, 0.31, 0.012, 0.04, tint, 0, 1.08, -1.205, 4);
    rs.rotation.x = 0.55;
    this.box(0.3, 0.03, 0.03, lightR, 0, H(1.19), -1.135, 3);
    this.box(0.09, 0.06, 0.12, chrome, 0.5, H(0.29), -2.2, 2); // exhaust tip

    // ---- interior seen through the glass ----
    this.box(1.6, 0.02, 2.0, interior, 0, H(0.33), -0.2, 4); // carpet on the floor pan
    this.buildCockpit(); // dash, live speedometer, steering wheel, seats, windscreen, wipers, headliner, mirror

    // ---- real car inside: seat cushions, console, gear lever, hand brake, steering column, gauges, screen, vents, door trim, mirror, dome light ----
    const PT = (x: number, h: number, z: number): number[] => [x, H(h), z];
    this.box(0.2, 0.14, 0.6, interior, 0, H(0.97), 0.05, 4); // centre console
    this.tube(PT(0, 1.03, 0.2), PT(0, 1.17, 0.14), 0.012, chrome, 4); // gear lever
    this.box(0.04, 0.04, 0.04, dark, 0, H(1.18), 0.14, 4); // gear knob
    this.tube(PT(0.1, 1.04, -0.05), PT(0.1, 1.09, 0.1), 0.01, chrome, 4); // hand brake
    this.box(0.12, 0.01, 0.2, this.mat(0xffffff, { emissive: 0xdff0ff }), 0, H(1.335), -0.2, 4); // dome light
    for (const sx of [1, -1]) for (const z of [0.15, -0.65]) this.box(0.05, 0.06, 0.5, interior, sx * 0.7, H(0.97), z, 4); // door trim + armrest
    // ---- real car underneath: chassis rails, axles, differential, drive shaft, springs, fuel tank, exhaust ----
    const steelM = this.pbr(0x3b4046, { metalness: 0.7, roughness: 0.5 });
    for (const sx of [1, -1]) {
      this.tube(PT(sx * 0.4, 0.14, -1.9), PT(sx * 0.4, 0.14, 1.9), 0.04, steelM, 0); // chassis rail
      this.tube(PT(sx * 0.5, 0.2, -1.3), PT(sx * 0.5, 0.2, 1.4), 0.025, steelM, 0); // sill brace
    }
    for (const z of [-1.3, 0, 1.3]) this.tube(PT(-0.4, 0.14, z), PT(0.4, 0.14, z), 0.035, steelM, 0); // cross members
    for (const z of [-1.3, 1.3]) this.tube(PT(-0.8, 0.33, z), PT(0.8, 0.33, z), 0.03, steelM, 0); // axle
    const diff = this.mesh(new THREE.SphereGeometry(0.12, 12, 10), steelM, 0, H(0.33), -1.3);
    this.parts.push({ obj: diff, stage: 0 });
    this.tube(PT(0, 0.28, -1.2), PT(0, 0.28, 0.5), 0.03, steelM, 0); // drive shaft
    for (const d of wheelDefs(spec)) {
      const sx = d.x > 0 ? 1 : -1;
      this.tube(PT(sx * 0.7, 0.5, d.z), PT(sx * 0.7, 0.2, d.z), 0.04, dark, 0); // spring + damper
    }
    this.box(0.7, 0.13, 0.5, steelM, 0, H(0.165), -1.7, 1); // fuel tank
    this.tube(PT(0.5, 0.2, 0.6), PT(0.5, 0.2, -2.2), 0.035, chrome, 2); // exhaust pipe
    this.tube(PT(0.5, 0.18, -1.5), PT(0.5, 0.18, -2.0), 0.07, chrome, 2); // silencer
  }

  /**
   * Sedan lower body as ONE single-layer skin, built the way jeepSkin() is (Roktim 2026-12-16: "jeep k jevabe banano hoice, ata kew temon
   * halka, jekhane lagbe kata hobe"). Nose + bonnet and tail + boot lid are U-shaped ring lofts (open at the bottom, gentle crown); the
   * 4 wheel arches are REAL openings (the ring bottom follows the arch circle, so no stacked wall / floor / sticker); the side wall in the
   * middle is a single sheet with the driver-door opening cut out (only a sill is left). Single sheet, no thickness, no overlap.
   * Door, glass, roof, lamps, bumpers, grille stay separate parts. Heights are above the ground, z as in SEDAN_LOWER.
   */
  private sedanSkin(low: Section[]): void {
    const gy = this.gy;
    const hc = this.spec.wheelRadius;
    const ra = hc + 0.045; // arch opening radius around the wheel centre
    const TH0 = 0.17; // the arch circle is used from th = TH0 to PI - TH0
    const wd = wheelDefs(this.spec);
    const zF = Math.max(...wd.map((d) => d.z));
    const zR = Math.min(...wd.map((d) => d.z));
    const S = (z: number): Section => sectionAt(low, z);
    const archH = (z: number): number => {
      let h = 0;
      for (const zc of [zF, zR]) {
        const dz = z - zc;
        if (Math.abs(dz) <= ra * Math.cos(TH0) + 1e-6) h = Math.max(h, hc + Math.sqrt(ra * ra - dz * dz));
      }
      return h;
    };
    const bot = (z: number): number => Math.max(S(z).hb, archH(z));
    const ZB = -0.24; // driver door opening (same as shapedDoor)
    const ZFt = 0.62;
    const Z0 = -1.25; // boot / cabin join
    const Z1 = 0.82; // cabin / nose join
    const side = (m: THREE.MeshPhysicalMaterial): THREE.MeshPhysicalMaterial => {
      const c = m.clone();
      c.side = THREE.DoubleSide;
      this.mats.push(c);
      return c;
    };
    const skinM = side(this.carPaint(this.spec.look.body));
    const linerM = side(this.pbr(0x101214, { roughness: 0.85, metalness: 0 }));

    type Pt = [number, number, number];
    const build = (mat: THREE.Material, fill: (V: (x: number, h: number, z: number) => number, tri: (a: number, b: number, c: number) => void, fq: (a: Pt, b: Pt, c: Pt, d: Pt) => void) => void): void => {
      const P: number[] = [];
      const I: number[] = [];
      const V = (x: number, h: number, z: number): number => {
        P.push(x, gy + h, z);
        return P.length / 3 - 1;
      };
      const tri = (a: number, b: number, c: number): void => { I.push(a, b, c); };
      const fq = (a: Pt, b: Pt, c: Pt, d: Pt): void => {
        const i = [a, b, c, d].map((q) => V(q[0], q[1], q[2]));
        I.push(i[0], i[1], i[2], i[0], i[2], i[3]);
      };
      fill(V, tri, fq);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      g.computeBoundingBox();
      const c = g.boundingBox!.getCenter(new THREE.Vector3());
      g.translate(-c.x, -c.y, -c.z);
      const mesh = this.mesh(g, mat, c.x, c.y, c.z);
      this.parts.push({ obj: mesh, stage: 0 });
    };

    /** z samples from a to b, plus the arch circle points that fall inside (smooth arch edge) and a pair right outside the arch ends (crisp edge). */
    const zSamples = (a: number, b: number, extra: number[]): number[] => {
      const list = [a, b, ...extra];
      for (const zc of [zF, zR]) {
        for (let k = 0; k <= 16; k++) list.push(zc + ra * Math.cos(TH0 + ((Math.PI - 2 * TH0) * k) / 16));
        list.push(zc + ra * Math.cos(TH0) + 0.006, zc - ra * Math.cos(TH0) - 0.006);
      }
      const sorted = list.filter((z) => z >= a - 1e-9 && z <= b + 1e-9).sort((p, q) => p - q);
      const out: number[] = [];
      for (const z of sorted) if (!out.length || z - out[out.length - 1] > 0.003) out.push(z);
      out[0] = a;
      out[out.length - 1] = b;
      return out;
    };
    /** U ring (open at the bottom): tucked bottom edge, right wall, rounded corner, crowned top, left corner, left wall. Always 24 points. */
    const U = (z: number): [number, number][] => {
      const q = S(z);
      const w = q.w;
      const r = Math.min(q.r, 0.14);
      const b = bot(z);
      const wallTop = Math.max(q.ht - r, b + 0.08);
      const pts: [number, number][] = [[w - 0.05, b]];
      for (let i = 0; i <= 3; i++) pts.push([w, b + 0.05 + ((wallTop - b - 0.05) * i) / 3]);
      for (let k = 1; k <= 4; k++) { const a = (Math.PI / 2) * (k / 4); pts.push([w - r + r * Math.cos(a), wallTop + r * Math.sin(a)]); }
      for (let j = 1; j <= 5; j++) { const x = (w - r) * (1 - (2 * j) / 6); pts.push([x, wallTop + r + (q.crown ?? 0) * (1 - (x / (w - r)) ** 2)]); }
      for (let k = 0; k <= 4; k++) { const a = Math.PI / 2 + (Math.PI / 2) * (k / 4); pts.push([-(w - r) + r * Math.cos(a), wallTop + r * Math.sin(a)]); }
      for (let i = 3; i >= 0; i--) pts.push([-w, b + 0.05 + ((wallTop - b - 0.05) * i) / 3]);
      pts.push([-(w - 0.05), b]);
      return pts;
    };
    /** one side wall sheet profile (right side, bottom -> up -> inward). full = up to the belt line with a short inward lip; sill = only the sill under the door. */
    const W = (z: number, full: boolean): [number, number][] => {
      const q = S(z);
      const w = q.w;
      const b = bot(z);
      if (!full) {
        const t = q.hb + 0.1;
        return [[w - 0.05, b], [w, b + 0.05], [w, t - 0.02], [w - 0.04, t]];
      }
      const r = Math.min(q.r, 0.14);
      const wallTop = Math.max(q.ht - r, b + 0.08);
      const pts: [number, number][] = [[w - 0.05, b]];
      for (let i = 0; i <= 3; i++) pts.push([w, b + 0.05 + ((wallTop - b - 0.05) * i) / 3]);
      for (let k = 1; k <= 4; k++) { const a = (Math.PI / 2) * (k / 4); pts.push([w - r + r * Math.cos(a), wallTop + r * Math.sin(a)]); }
      pts.push([w - r - 0.1, q.ht]);
      return pts;
    };

    build(skinM, (V, tri, fq) => {
      const loftU = (zs: number[]): number[][] => {
        const rings = zs.map((z) => U(z));
        const ids = rings.map((rg, i) => rg.map(([x, h]) => V(x, h, zs[i])));
        for (let i = 0; i < zs.length - 1; i++) {
          for (let j = 0; j < rings[i].length - 1; j++) {
            const a = ids[i][j], b = ids[i][j + 1], c = ids[i + 1][j + 1], d = ids[i + 1][j];
            tri(a, b, c);
            tri(a, c, d);
          }
        }
        return ids;
      };
      const fan = (z: number, flip: boolean): void => {
        const v = U(z).map(([x, h]) => V(x, h, z));
        for (let k = 1; k < v.length - 1; k++) { if (flip) tri(v[0], v[k + 1], v[k]); else tri(v[0], v[k], v[k + 1]); }
      };
      /** flat underside between the arches (nothing where a wheel arch is open) */
      const pan = (zs: number[]): void => {
        for (let i = 0; i < zs.length - 1; i++) {
          const za = zs[i], zb = zs[i + 1];
          if (archH(za) > 0 || archH(zb) > 0) continue;
          const wa = S(za).w - 0.05, wb = S(zb).w - 0.05;
          fq([-wa, bot(za), za], [wa, bot(za), za], [wb, bot(zb), zb], [-wb, bot(zb), zb]);
        }
      };
      // nose + bonnet (closed top, crown), flat face at the front
      const nz = zSamples(Z1, 2.2, [1.4, 1.85, 2.08, 2.14]);
      loftU(nz);
      fan(Z1, true);
      fan(2.2, false);
      pan(nz);
      // boot + tail (closed top, crown), flat face at the back
      const rz = zSamples(-2.2, Z0, [-2.15, -2.03, -1.7, -1.5]);
      loftU(rz);
      fan(-2.2, true);
      fan(Z0, false);
      pan(rz);
      // middle: one side sheet per side, the door opening has only a sill; open top (the glass sits on it)
      const strip = (zs: number[], full: boolean, sx: number): void => {
        const rings = zs.map((z) => W(z, full));
        const ids = rings.map((rg, i) => rg.map(([x, h]) => V(sx * x, h, zs[i])));
        for (let i = 0; i < zs.length - 1; i++) {
          for (let j = 0; j < rings[i].length - 1; j++) {
            const a = ids[i][j], b = ids[i][j + 1], c = ids[i + 1][j + 1], d = ids[i + 1][j];
            tri(a, b, c);
            tri(a, c, d);
          }
        }
      };
      for (const sx of [1, -1]) {
        strip(zSamples(Z0, ZB, [-1.0, -0.6]), true, sx);
        strip([ZB, ZFt], false, sx);
        strip(zSamples(ZFt, Z1, []), true, sx);
      }
      // floor between the wheels
      const fy = S(0).hb + 0.1;
      fq([-0.66, fy, Z0], [0.66, fy, Z0], [0.66, fy, Z1], [-0.66, fy, Z1]);
    });

    // wheelhouse: a dark sheet from the arch edge on the wall in to the tyre side, so the arch is a real opening onto a real wheel well
    for (const zc of [zF, zR]) {
      for (const sx of [1, -1]) {
        build(linerM, (V, tri) => {
          const n = 16;
          const a: number[] = [];
          const b: number[] = [];
          for (let i = 0; i <= n; i++) {
            const th = TH0 + ((Math.PI - 2 * TH0) * i) / n;
            const z = zc + ra * Math.cos(th);
            const h = hc + ra * Math.sin(th);
            a.push(V(sx * S(z).w, h, z));
            b.push(V(sx * 0.62, h, z));
          }
          for (let i = 0; i < n; i++) { tri(a[i], b[i], b[i + 1]); tri(a[i], b[i + 1], a[i + 1]); }
        });
      }
    }
  }

  private jeep(): void {
    const spec = this.spec;
    const paint = this.carPaint(spec.look.body);
    const trim = this.pbr(spec.look.accent, { metalness: 0.1, roughness: 0.5 });
    const glass = this.carGlass();
    const dark = this.pbr(0x0f1114, { roughness: 0.6, metalness: 0.1 });
    const interior = this.cabin(0x2d3136);
    const chrome = this.chromeMat();
    const plate = this.mat(0xe9e6d8);
    const lamp = this.pbr(0xeef5ff, { emissive: 0xaecdff, emissiveIntensity: 0.6, roughness: 0.04, metalness: 0 });
    const tail = this.pbr(0xd01414, { emissive: 0x8a0000, roughness: 0.15, metalness: 0 });
    const amber = this.mat(0xff9a1a, { emissive: 0x552200 });
    const roofM = this.pbr(0x14171a, { metalness: 0.3, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.1 }); // gloss black roof (EVCity SUV)
    const rubber = this.pbr(0x101214, { roughness: 0.85, metalness: 0 });
    const steel = this.pbr(0x8b9298, { metalness: 0.9, roughness: 0.35 });
    const H = (h: number) => this.gy + h;

    // ---- shell, glass, roof, bonnet, bumpers ----
    // body shell = ONE single-layer skin (jeepSkin(), built after stretchRear); only the roof panel is made here
    this.loft(
      smoothSections([
        { z: -1.92, w: 0.815, hb: 1.755, ht: 1.867, r: 0.1, rb: 0.03 },
        { z: -1.88, w: 0.865, hb: 1.775, ht: 1.885, r: 0.13, rb: 0.04 },
        { z: -1.5, w: 0.87, hb: 1.775, ht: 1.885, r: 0.14, rb: 0.04 },
        { z: 0.3, w: 0.87, hb: 1.775, ht: 1.885, r: 0.14, rb: 0.04 },
        { z: 0.42, w: 0.87, hb: 1.735, ht: 1.857, r: 0.11, rb: 0.03 },
        { z: 0.5, w: 0.865, hb: 1.635, ht: 1.74, r: 0.06, rb: 0.02 },
      ], 24),
      roofM,
      3,
    ); // roof
    // flat steel bumpers: front one stands proud of the grille on the chassis horns
    this.rbox(1.84, 0.17, 0.2, 0.03, trim, 0, 0.57, 2.08, 1); // wide black front bumper (Roxx)
    this.rbox(0.82, 0.1, 0.15, 0.02, steel, 0, 0.43, 2.06, 1); // silver skid plate under it
    this.rbox(1.72, 0.17, 0.17, 0.035, trim, 0, 0.53, -2.065, 2); // rear bumper: rear face -2.25 (final), total length 4.43
    this.rbox(0.96, 0.016, 0.11, 0.008, dark, 0, 0.617, -2.075, 2); // rubber step pad on top
    for (const sx of [1, -1]) this.box(0.09, 0.1, 0.2, dark, sx * 0.42, H(0.54), 1.95, 1);

    const lensM = this.pbr(0x16212c, { emissive: 0x2a4666, emissiveIntensity: 0.6, roughness: 0.05, metalness: 0 }); // projector lens
    const lampG = new THREE.CylinderGeometry(0.115, 0.115, 0.05, 20);
    const lensG = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 20);
    const ringG = new THREE.TorusGeometry(0.1, 0.02, 8, 28); // LED ring (DRL)
    this.geos.push(lampG, lensG, ringG);
    for (const sx of [1, -1]) {
      // windscreen frame (raked with the glass), roof posts, door and tailgate seams, hinges, handles
      this.tube([sx * 0.855, H(1.12), 0.65], [sx * 0.85, H(1.857), 0.388], 0.056, paint, 4); // A pillar: thick
      this.box(0.08, 0.64, 0.14, paint, sx * 0.84, H(1.44), -1.82, 4); // rear corner post
      // window sill rubber: ONLY on the fixed body (rear quarter, B-pillar gap, jamb). The doors carry their own, so nothing floats when a door opens.
      this.box(0.05, 0.05, 0.9, dark, sx * 0.85, H(1.12), -1.41, 4); // rear quarter (pre-stretch z -1.86..-0.96)
      this.box(0.05, 0.05, 0.09, dark, sx * 0.85, H(1.12), 0.495, 4); // front jamb
      this.box(0.06, 0.05, 2.3, dark, sx * 0.85, H(1.755), -0.75, 4); // window header seal
      for (const z of [0.47, -0.49]) this.box(0.006, 0.6, 0.012, dark, sx * 0.867, H(0.8), z, 0);
      for (const h of [0.72, 0.98]) this.box(0.03, 0.045, 0.14, dark, sx * 0.873, H(h), 0.53, 3); // exposed door hinges
      // round headlamps set in the flat grille face, amber marker on the fender nose, square tail lamps
      const bez = this.mesh(lampG, dark, sx * 0.43, H(0.9), 1.91);
      bez.rotation.x = Math.PI / 2;
      const lens = this.mesh(lensG, lensM, sx * 0.43, H(0.9), 1.925);
      lens.rotation.x = Math.PI / 2;
      const rg = this.mesh(ringG, lamp, sx * 0.43, H(0.9), 1.945);
      this.parts.push({ obj: bez, stage: 2 }, { obj: lens, stage: 2 }, { obj: rg, stage: 2 });
      this.box(0.03, 0.07, 0.16, amber, sx * 0.868, H(0.9), 1.82, 2); // side marker on the fender
      // bonnet latches on the sides, tow shackles (the side step is built after the stretch: jeepSideSteps)
      this.box(0.03, 0.09, 0.07, dark, sx * 0.6, H(1.125), 1.45, 3);
      this.box(0.06, 0.11, 0.08, steel, sx * 0.5, H(0.56), 2.22, 1); // tow hook
    }
    this.tube([-0.855, H(1.862), 0.388], [0.855, H(1.862), 0.388], 0.042, paint, 4); // windscreen header
    this.tube([-0.855, H(1.13), 0.655], [0.855, H(1.13), 0.655], 0.03, paint, 4); // windscreen base
    // EVCity grille: black panel with six upright slots (Thar Roxx)
    const grille = new THREE.Group();
    grille.position.set(0, H(0.82), 1.895);
    grille.rotation.x = -0.07;
    this.root.add(grille);
    this.parts.push({ obj: grille, stage: 2 });
    this.rbox(0.56, 0.4, 0.014, 0.01, dark, 0, 0.005, 0.014, 2, grille); // black grille panel
    for (let k = -2; k <= 2; k++) this.rbox(0.022, 0.34, 0.02, 0.008, paint, k * 0.085, 0.005, 0.028, 2, grille); // 5 fins -> 6 black slots, black frame round them
    this.logo('mark', false, 0.09, 0.09, 0, 0.255, 0.032, 0, 2, grille);
    this.box(0.34, 0.1, 0.012, plate, 0, H(0.53), -2.156, 2); // rear plate

    // ---- rear recovery plate, fog lamps on the bumper ----
    this.box(0.5, 0.05, 0.2, steel, 0, H(0.42), -2.06, 2); // rear recovery plate
    const fogG = new THREE.CylinderGeometry(0.06, 0.055, 0.06, 14);
    this.geos.push(fogG);
    for (const sx of [1, -1]) {
      const fg = this.mesh(fogG, lamp, sx * 0.67, H(0.56), 2.19);
      fg.rotation.x = Math.PI / 2;
      this.parts.push({ obj: fg, stage: 2 });
    }
    // underbody: ladder chassis, axles, diffs, transfer case, shafts, tank, exhaust, dampers
    const PT = (x: number, h: number, z: number): number[] => [x, H(h), z];
    const steelM = this.pbr(0x3a3f45, { metalness: 0.5, roughness: 0.55 });
    const castM = this.pbr(0x6d737a, { metalness: 0.85, roughness: 0.4 });
    const tankM = this.pbr(0x1f2226, { metalness: 0.2, roughness: 0.8 });
    const underM = this.pbr(0x2a2d31, { metalness: 0.1, roughness: 0.9 });
    for (const sx of [1, -1]) {
      this.tube(PT(sx * 0.42, 0.3, -1.95), PT(sx * 0.42, 0.3, 1.95), 0.05, steelM, 0); // ladder rail
      this.tube(PT(sx * 0.65, 0.68, 1.2), PT(sx * 0.65, 0.42, 1.2), 0.02, dark, 0); // front damper
      this.tube(PT(sx * 0.65, 0.68, -1.25), PT(sx * 0.65, 0.42, -1.25), 0.02, dark, 0); // rear damper
      this.tube(PT(sx * 0.35, 0.42, 1.2), PT(sx * 0.35, 0.32, 0.85), 0.02, steelM, 0); // trailing arm
    }
    for (const z of [-1.5, -0.4, 0.5, 1.5]) this.tube(PT(-0.42, 0.3, z), PT(0.42, 0.3, z), 0.04, steelM, 0); // cross members
    for (const z of [-1.25, 1.2]) {
      this.tube(PT(-0.78, 0.42, z), PT(0.78, 0.42, z), 0.07, castM, 0); // live axle housing
      this.mesh(new THREE.SphereGeometry(0.17, 14, 10), castM, 0, H(0.4), z).scale.set(1.1, 0.9, 0.95); // diff pumpkin
      this.box(0.1, 0.1, 0.12, castM, 0, H(0.4), z + Math.sign(z) * 0.14, 0); // diff cover
      for (const sx of [1, -1]) this.tube(PT(sx * 0.65, 0.34, z), PT(sx * 0.3, 0.3, z - Math.sign(z) * 0.0), 0.02, steelM, 0);
    }
    this.box(0.4, 0.2, 0.5, steelM, 0, H(0.28), 1.3, 0); // engine sump / oil pan
    this.box(0.3, 0.2, 0.5, steelM, 0, H(0.3), 0.3, 0); // gearbox + transfer case
    this.tube(PT(0, 0.36, 0.05), PT(0, 0.4, 1.1), 0.032, steelM, 0); // front prop shaft
    this.tube(PT(0, 0.36, 0.0), PT(0, 0.4, -1.1), 0.032, steelM, 0); // rear prop shaft
    const tk = this.mesh(new RoundedBoxGeometry(0.7, 0.2, 0.5, 3, 0.07), tankM, -0.22, H(0.3), -1.62); // fuel tank (moulded plastic)
    this.geos.push(tk.geometry); this.parts.push({ obj: tk, stage: 0 });
    for (const z of [-1.42, -1.82]) this.box(0.76, 0.215, 0.035, steelM, -0.22, H(0.3), z, 0); // tank straps
    this.tube(PT(0.34, 0.24, 1.0), PT(0.34, 0.24, -1.95), 0.032, chrome, 0); // exhaust pipe
    this.tube(PT(0.34, 0.24, -1.4), PT(0.34, 0.24, -1.85), 0.075, chrome, 0); // silencer


    // coil springs (Step 8): one per wheel, just inboard of the wheel and beside the axle (towards the middle of the car), with a damper next to it
    const springM = this.pbr(0xd9531e, { metalness: 0.45, roughness: 0.4 });
    const bumpM = this.pbr(0x111214, { roughness: 0.95, metalness: 0 });
    const coil = this.coilGeo(0.058, 0.0115, 6.5, 0.17);
    const seatG = new THREE.CylinderGeometry(0.078, 0.078, 0.012, 16);
    const stopG = new THREE.CylinderGeometry(0.026, 0.03, 0.06, 10);
    this.geos.push(coil, seatG, stopG);
    for (const sx of [1, -1]) for (const z of [1.2, -1.25]) {
      const zs = z - Math.sign(z) * 0.17; // beside the axle, towards the middle of the car
      const sp = this.mesh(coil, springM, sx * 0.52, H(0.4), zs);
      const lo = this.mesh(seatG, castM, sx * 0.52, H(0.394), zs); // lower seat
      const hi = this.mesh(seatG, castM, sx * 0.52, H(0.576), zs); // upper seat (under the floor)
      const bs = this.mesh(stopG, bumpM, sx * 0.52, H(0.54), zs); // rubber bump stop inside the spring
      this.parts.push({ obj: sp, stage: 0 }, { obj: lo, stage: 0 }, { obj: hi, stage: 0 }, { obj: bs, stage: 0 });
      this.tube(PT(sx * 0.52, 0.394, zs), PT(sx * 0.52, 0.42, z), 0.018, castM, 0); // spring bracket on the axle
      this.tube(PT(sx * 0.52, 0.576, zs), PT(sx * 0.42, 0.3, zs), 0.016, steelM, 0); // upper mount to the ladder rail
    }
    // links: two trailing arms on the rear axle, anti-roll bar on the front
    for (const sx of [1, -1]) this.tube(PT(sx * 0.36, 0.4, -1.25), PT(sx * 0.36, 0.33, -0.55), 0.02, steelM, 0); // rear trailing arm
    this.tube(PT(-0.62, 0.36, 0.95), PT(0.62, 0.36, 0.95), 0.015, steelM, 0); // front anti-roll bar
    for (const sx of [1, -1]) this.tube(PT(sx * 0.62, 0.36, 0.95), PT(sx * 0.66, 0.4, 1.2), 0.012, steelM, 0); // its end links
    this.box(0.7, 0.012, 3.7, underM, 0, H(0.394), -0.1, 0); // underbody pan (between the rails, so springs and rails show from below)
    // ---- v3: brakes, steering, floor ribs + tunnel, cowl, tail lamps, rear frame ----
    const discG = new THREE.CylinderGeometry(0.19, 0.19, 0.025, 22); const hubG2 = new THREE.CylinderGeometry(0.085, 0.085, 0.16, 12);
    this.geos.push(discG, hubG2);
    for (const sx of [1, -1]) for (const z of [1.2, -1.25]) {
      const dsc = this.mesh(discG, castM, sx * 0.7, H(0.42), z); dsc.rotation.z = Math.PI / 2;
      const hb = this.mesh(hubG2, castM, sx * 0.72, H(0.42), z); hb.rotation.z = Math.PI / 2;
      this.parts.push({ obj: dsc, stage: 0 }, { obj: hb, stage: 0 });
      this.box(0.07, 0.13, 0.12, amber, sx * 0.66, H(0.3), z + 0.13, 0); // caliper (low on the disc, under the body)
    }
    this.tube(PT(-0.6, 0.36, 1.45), PT(0.6, 0.36, 1.45), 0.018, castM, 0); // tie rod
    this.tube(PT(0.5, 0.36, 1.45), PT(0.3, 0.33, 0.9), 0.018, castM, 0); // drag link
    this.tube(PT(-0.6, 0.38, -0.95), PT(0.55, 0.3, -0.95), 0.016, steelM, 0); // panhard rod
    this.box(0.3, 0.04, 3.3, underM, 0, H(0.385), -0.2, 0); // transmission tunnel
    for (const z of [-1.75, -1.0, -0.25, 0.5]) this.box(1.3, 0.03, 0.06, underM, 0, H(0.385), z, 0); // floor ribs
    for (const sx of [1, -1]) this.box(0.07, 0.07, 1.9, underM, sx * 0.8, H(0.37), -0.25, 0); // sill boxes
    this.box(1.0, 0.02, 0.1, dark, 0, H(1.135), 0.72, 3); // cowl vent
    for (const sx of [1, -1]) {
      this.box(0.1, 0.03, 0.06, dark, sx * 0.3, H(1.14), 0.68, 3); // bonnet hinge
      this.tailLamp(sx, tail, amber, lamp, dark);
      this.box(0.1, 0.05, 0.02, tail, sx * 0.72, H(0.54), -2.16, 2); // bumper reflector
      this.box(0.05, 0.09, 0.1, steel, sx * 0.45, H(0.54), -2.165, 2); // rear D-ring
      this.box(0.05, 0.65, 0.05, dark, sx * 0.835, H(1.43), -1.92, 3); // rear window frame side
    }
    this.box(1.69, 0.09, 0.05, dark, 0, H(1.745), -1.92, 3); // rear window frame top
    this.box(1.69, 0.05, 0.05, dark, 0, H(1.13), -1.92, 3); // rear window frame bottom
    this.box(0.5, 0.035, 0.05, tail, 0, H(1.68), -1.945, 3); // high-mount brake light
    // ---- swing tailgate with the spare wheel (hinge at -x), lift-up rear glass (hinge on top) ----
    const gate = new THREE.Group();
    gate.position.set(-0.56, 0, -1.93);
    this.root.add(gate);
    this.parts.push({ obj: gate, stage: 2 });
    this.tailgate = gate;
    this.rbox(1.11, 0.62, 0.07, 0.03, paint, 0.56, H(0.8), 0, 2, gate);
    this.rbox(0.18, 0.04, 0.05, 0.012, dark, 0.95, H(0.98), -0.05, 2, gate); // handle
    for (const h of [0.62, 0.98]) this.rbox(0.2, 0.05, 0.04, 0.012, dark, 0.06, H(h), -0.045, 2, gate); // hinges
    const spare = new THREE.Group();
    spare.position.set(0.56, H(0.97), -0.12);
    spare.rotation.x = Math.PI / 2; // tyre axis Y -> Z
    const st = this.mesh(this.makeTyre(0.394, 0.255, true), rubber, 0, 0, 0, spare); // same 255/65 R18 as the road wheels
    st.castShadow = true;
    gate.add(spare);
    this.hexCover(gate, paint, dark, steel, 0.56, H(0.97), -0.12 - 0.1275); // hexagon cover on the tyre's rear face

    const flap = new THREE.Group();
    flap.position.set(0, H(1.76), -1.92);
    this.root.add(flap);
    this.parts.push({ obj: flap, stage: 4 });
    this.rearGlass = flap;
    this.rbox(1.59, 0.6, 0.012, 0.005, glass, 0, -0.31, 0, 4, flap);
    for (const y of [-0.015, -0.605]) this.rbox(1.61, 0.035, 0.03, 0.01, dark, 0, y, 0, 4, flap);
    for (const sx of [1, -1]) this.rbox(0.035, 0.62, 0.03, 0.01, dark, sx * 0.79, -0.31, 0, 4, flap);
    this.rbox(0.4, 0.014, 0.014, 0.005, dark, 0.1, -0.5, -0.02, 4, flap).rotation.z = 0.2; // wiper

    // ---- 4-door: stretch everything behind z = -0.5 by 0.4 m (long pieces get longer, rear pieces move back) ----
    this.stretchRear(-0.5, 0.4);
    this.stretchRear(-1.7, -0.3); // real Roxx tail: the rear overhang is short (tail z = -2.07)
    // fixed glass: windscreen and the rear quarter windows (the door windows are on the doors)
    this.box(1.65, 0.74, 0.008, glass, 0, H(1.495), 0.522, 4).rotation.x = -0.35; // windscreen glass (smaller: thick pillars)
    for (const sx of [1, -1]) {
      this.box(0.008, 0.58, 0.25, glass, sx * 0.847, H(1.425), -1.64, 4); // small rear quarter window
      this.box(0.06, 0.64, 0.09, dark, sx * 0.845, H(1.44), -1.43, 4); // C pillar: black
      this.box(0.06, 0.64, 0.06, dark, sx * 0.845, H(1.44), -0.5, 4); // B pillar: black, slim (made AFTER the stretch, else it turns into a 0.5 m slab)
      this.box(0.006, 0.012, 0.5, dark, sx * 0.867, H(1.04), -1.7, 0); // shoulder groove (rear quarter only, not across the door opening)
    }
    this.jeepSkin();
    this.jeepFrontDoors(paint, trim, dark, chrome);
    this.rearDoor(-1, paint, dark);
    this.rearDoor(1, paint, dark);
    this.jeepSideSteps(trim, dark, steel);

    // ---- interior seen through the glass ----
    this.box(1.38, 0.012, 2.5, interior, 0, H(0.586), -0.78, 4); // floor carpet (on top of the body floor)
    this.buildCockpit(); // dash, live speedometer, steering wheel, seats, windscreen, wipers, headliner, mirror
  }

  /** Wheel-arch numbers shared by the Jeep skin and the rear door (final coordinates, heights above the ground). */
  private jeepArch(): { hc: number; ra: number; ro: number; zF: number; zR: number; zCut: number; archH: (z: number) => number; bot: (z: number) => number; cutH: (z: number) => number } {
    const d = wheelDefs(this.spec);
    const hc = this.spec.wheelRadius;
    const ra = hc + JEEP_ARCH_GAP; // arch opening radius around the wheel centre
    const ro = ra + JEEP_FLARE_OUT; // door lower-back corner follows this circle (outside the flare)
    const zF = d[0].z;
    const zR = d[2].z;
    const archH = (z: number): number => {
      let h = 0;
      for (const zc of [zF, zR]) {
        const dz = z - zc;
        if (Math.abs(dz) < ra) h = Math.max(h, hc + Math.sqrt(ra * ra - dz * dz));
      }
      return h;
    };
    const bot = (z: number): number => {
      let b = JEEP_ROCK;
      const z0 = zF + ra;
      if (z > z0) {
        const k = Math.min(1, (z - z0) / (1.9 - z0));
        b += 0.08 * k * k * (3 - 2 * k); // approach angle: the nose lifts a little
      }
      return Math.max(b, archH(z));
    };
    const cutH = (z: number): number => {
      const dz = z - zR;
      return Math.abs(dz) < ro ? hc + Math.sqrt(ro * ro - dz * dz) : 0;
    };
    const zCut = zR + Math.sqrt(ro * ro - (JEEP_SILL - hc) ** 2); // where the cut circle meets the door sill line
    return { hc, ra, ro, zF, zR, zCut, archH, bot, cutH };
  }

  /**
   * Jeep body as ONE single-layer skin (Roktim 2026-12-15: "body 1 layer er triangle diye, real body-r moto"), real Thar Roxx size
   * (body wall 1.73 m, black flares make it 1.87 m, 255/65 R18 tyres in the arches). Tub, bonnet, nose face and the wheel-arch openings are
   * one continuous surface (single sheet, no thickness, no overlap); the 4 flares are single curved sheets that start on the wall.
   * Only what must move or is another material stays separate: doors, tailgate, glass, roof panel, lamps, grille slots, bumpers, flare lips.
   * Built in FINAL coordinates (after stretchRear): front axle z = +1.2, rear axle z = -1.65, tail z = -2.07, nose z = 1.9.
   */
  private jeepSkin(): void {
    const gy = this.gy;
    const { hc, ra, zF, zR, zCut, archH, bot, cutH } = this.jeepArch();
    const W = JEEP_W;
    const FL = JEEP_FLARE;
    const HT = JEEP_HT; // tub rim height
    const ROCK = JEEP_ROCK; // rocker (bottom of the body side)
    const SILL = JEEP_SILL; // floor / door sill height
    const IN = W - 0.1; // inner face of the sill
    const side = (m: THREE.MeshPhysicalMaterial): THREE.MeshPhysicalMaterial => {
      const c = m.clone();
      c.side = THREE.DoubleSide;
      this.mats.push(c);
      return c;
    };
    const skinM = side(this.carPaint(this.spec.look.body));
    const lipM = side(this.pbr(0x101214, { roughness: 0.85, metalness: 0 }));

    type Pt = [number, number, number]; // x, height above ground, z
    const build = (mat: THREE.Material, stage: ModelPart['stage'], fill: (V: (x: number, h: number, z: number) => number, tri: (a: number, b: number, c: number) => void, fq: (a: Pt, b: Pt, c: Pt, d: Pt) => void) => void): void => {
      const P: number[] = [];
      const I: number[] = [];
      const V = (x: number, h: number, z: number): number => {
        P.push(x, gy + h, z);
        return P.length / 3 - 1;
      };
      const tri = (a: number, b: number, c: number): void => { I.push(a, b, c); };
      const fq = (a: Pt, b: Pt, c: Pt, d: Pt): void => { // flat quad with its own vertices (sharp edges)
        const i = [a, b, c, d].map((q) => V(q[0], q[1], q[2]));
        I.push(i[0], i[1], i[2], i[0], i[2], i[3]);
      };
      fill(V, tri, fq);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      g.computeBoundingBox();
      const c = g.boundingBox!.getCenter(new THREE.Vector3());
      g.translate(-c.x, -c.y, -c.z);
      const mesh = this.mesh(g, mat, c.x, c.y, c.z);
      this.parts.push({ obj: mesh, stage });
    };

    const lerpTab = (tab: [number, number][], z: number): number => {
      if (z <= tab[0][0]) return tab[0][1];
      for (let i = 0; i < tab.length - 1; i++) {
        if (z <= tab[i + 1][0]) return tab[i][1] + ((tab[i + 1][1] - tab[i][1]) * (z - tab[i][0])) / (tab[i + 1][0] - tab[i][0]);
      }
      return tab[tab.length - 1][1];
    };
    /** z samples between a and b, plus the points of the wheel-arch circle that fall inside (so the arch edge is smooth). */
    const zSamples = (a: number, b: number, extra: number[]): number[] => {
      const list = [a, b, ...extra];
      for (const zc of [zF, zR]) {
        for (let k = 0; k <= 24; k++) {
          const th = 0.17 + ((Math.PI - 0.34) * k) / 24;
          list.push(zc + ra * Math.cos(th));
        }
      }
      const s = list.filter((z) => z >= a - 1e-9 && z <= b + 1e-9).sort((p, q) => p - q);
      const out: number[] = [];
      for (const z of s) if (!out.length || z - out[out.length - 1] > 0.004) out.push(z);
      out[0] = a;
      out[out.length - 1] = b;
      return out;
    };
    /** U-shaped ring (open at the bottom): right wall up, rounded corner, crowned top, left corner, left wall down. Always 23 points. */
    const U = (z: number, w: number, ht: number): [number, number][] => {
      const r = 0.07;
      const b = bot(z);
      const pts: [number, number][] = [];
      const Nw = 4;
      for (let i = 0; i <= Nw; i++) pts.push([w, b + ((ht - r - b) * i) / Nw]);
      for (let k = 1; k <= 4; k++) { const a = (Math.PI / 2) * (k / 4); pts.push([w - r + r * Math.cos(a), ht - r + r * Math.sin(a)]); }
      for (let j = 1; j <= 5; j++) { const x = (w - r) * (1 - (2 * j) / 6); pts.push([x, ht + 0.012 * (1 - (x / (w - r)) ** 2)]); }
      for (let k = 0; k <= 4; k++) { const a = Math.PI / 2 + (Math.PI / 2) * (k / 4); pts.push([-(w - r) + r * Math.cos(a), ht - r + r * Math.sin(a)]); }
      for (let i = Nw - 1; i >= 0; i--) pts.push([-w, b + ((ht - r - b) * i) / Nw]);
      return pts;
    };

    // ---------------- the tub: nose + open cabin + rear box, one skin ----------------
    build(skinM, 0, (V, tri, fq) => {
      const loftU = (zs: number[], wf: (z: number) => number, hf: (z: number) => number): { rings: [number, number][][]; ids: number[][] } => {
        const rings = zs.map((z) => U(z, wf(z), hf(z)));
        const ids = rings.map((r, i) => r.map(([x, h]) => V(x, h, zs[i])));
        for (let i = 0; i < zs.length - 1; i++) {
          for (let j = 0; j < rings[i].length - 1; j++) {
            const a = ids[i][j], b = ids[i][j + 1], c = ids[i + 1][j + 1], d = ids[i + 1][j];
            tri(a, b, c);
            tri(a, c, d);
          }
        }
        return { rings, ids };
      };
      const fan = (poly: [number, number][], z: number, flip: boolean): void => {
        const v = poly.map(([x, h]) => V(x, h, z));
        for (let k = 1; k < v.length - 1; k++) { if (flip) tri(v[0], v[k + 1], v[k]); else tri(v[0], v[k], v[k + 1]); }
      };

      // nose: firewall at z = 0.5, bonnet + fenders (arch openings cut in the side), flat upright grille face at z = 1.9
      const noseTop: [number, number][] = [[0.5, 1.12], [0.62, 1.14], [0.8, 1.135], [1.3, 1.115], [1.7, 1.095], [1.8, 1.08], [1.9, 1.05]];
      const wNose = (z: number): number => (z <= 1.75 ? W : W + ((0.85 - W) * (z - 1.75)) / 0.15);
      const nz = zSamples(0.5, 1.9, [0.58, 1.78]);
      const nose = loftU(nz, wNose, (z) => lerpTab(noseTop, z));
      fan(nose.rings[0], 0.5, true);
      fan(nose.rings[nose.rings.length - 1], 1.9, false);

      // rear box (behind the rear door): closed top, arch opening, a gate-sized hole in the tail for the tailgate
      const TAIL = -2.07;
      const wRear = (z: number): number => (z >= -2 ? W : 0.835 + ((W - 0.835) * (z - TAIL)) / 0.07);
      const hRear = (z: number): number => (z >= -2 ? HT : 1.09 + ((HT - 1.09) * (z - TAIL)) / 0.07);
      const rz = zSamples(TAIL, -1.36, [-2.04, -2.0]);
      const rear = loftU(rz, wRear, hRear);
      // bulkhead behind the rear seat
      fq([-IN, SILL, -1.36], [IN, SILL, -1.36], [IN, HT, -1.36], [-IN, HT, -1.36]);
      // tail face: two side panels (the tailgate fills the middle)
      const GATE = 0.56;
      const tr = rear.rings[0];
      const botT = bot(TAIL);
      const hAt = (x: number): number => hRear(TAIL) + 0.012 * (1 - (x / (wRear(TAIL) - 0.07)) ** 2);
      for (const sx of [1, -1]) {
        fq([sx * GATE, ROCK, TAIL], [sx * 0.74, ROCK, TAIL], [sx * 0.74, hAt(0.74), TAIL], [sx * GATE, hAt(GATE), TAIL]);
        const outer: [number, number][] = [[0.74, botT], ...tr.filter((p) => p[0] >= 0.74).map((p): [number, number] => [p[0], p[1]]), [0.74, hAt(0.74)]];
        fan(outer.map(([x, h]): [number, number] => [sx * x, h]), TAIL, sx > 0);
      }

      // open cabin: side walls with the door openings, rocker, sill, floor
      const zbR = -1.36; // rear door back edge
      const cutZ: number[] = [];
      for (let z = zbR; z < zCut; z += 0.02) cutZ.push(z);
      cutZ.push(zCut);
      const rdz = zSamples(zbR, -0.52, cutZ);
      const wall = (za: number, zb: number, ba: number, bb: number, ta: number, tb: number): void => {
        if (ta <= ba + 1e-4 && tb <= bb + 1e-4) return;
        for (const sx of [1, -1]) {
          const x = sx * W;
          fq([x, ba, za], [x, bb, zb], [x, Math.max(tb, bb), zb], [x, Math.max(ta, ba), za]);
        }
      };
      const sillFaces = (za: number, zb: number, top: number): void => {
        if (bot(za) > ROCK + 1e-4 || bot(zb) > ROCK + 1e-4) return;
        for (const sx of [1, -1]) {
          fq([sx * W, ROCK, za], [sx * W, ROCK, zb], [sx * IN, ROCK, zb], [sx * IN, ROCK, za]); // rocker underside
          fq([sx * IN, ROCK, za], [sx * IN, ROCK, zb], [sx * IN, top, zb], [sx * IN, top, za]); // inner face
        }
      };
      for (let i = 0; i < rdz.length - 1; i++) { // rear door opening: the wall only under the door and its cut corner
        const za = rdz[i], zb = rdz[i + 1];
        const ta = Math.max(SILL, cutH(za)), tb = Math.max(SILL, cutH(zb));
        wall(za, zb, bot(za), bot(zb), ta, tb);
        sillFaces(za, zb, SILL);
      }
      wall(-0.52, -0.48, ROCK, ROCK, HT, HT); // B pillar jamb: full wall
      sillFaces(-0.52, -0.48, HT);
      wall(-0.48, 0.45, ROCK, ROCK, SILL, SILL); // under the front door
      sillFaces(-0.48, 0.45, SILL);
      wall(0.45, 0.5, ROCK, ROCK, HT, HT); // A pillar jamb
      sillFaces(0.45, 0.5, HT);
      fq([-IN, SILL, zbR], [IN, SILL, zbR], [IN, SILL, 0.5], [-IN, SILL, 0.5]); // floor
    });

    // ---------------- four flares + wheelhouse: single curved sheets starting on the body wall ----------------
    for (const zc of [zF, zR]) {
      for (const sx of [1, -1]) {
        const n = 40;
        const th = (i: number): number => 0.173 + ((Math.PI - 0.346) * i) / (n - 1);
        const pts = (rad: number, x: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [sx * x, hc + rad * Math.sin(th(i)), zc + rad * Math.cos(th(i))]).filter((p) => p[2] >= -2.095);
        const strip = (A: Pt[], B: Pt[]): void => {
          const m = Math.min(A.length, B.length);
          build(lipM, 2, (V, tri) => {
            const a = A.slice(0, m).map((p) => V(p[0], p[1], p[2]));
            const b = B.slice(0, m).map((p) => V(p[0], p[1], p[2]));
            for (let i = 0; i < m - 1; i++) { tri(a[i], b[i], b[i + 1]); tri(a[i], b[i + 1], a[i + 1]); }
          });
        };
        strip(pts(ra, FL), pts(ra + JEEP_FLARE_BAND, FL)); // flare face
        strip(pts(ra + JEEP_FLARE_BAND, FL), pts(ra + JEEP_FLARE_OUT - 0.005, W)); // flare skirt down to the wall
        strip(pts(ra, FL), pts(ra, 0.6)); // wheelhouse return (inside the arch)
      }
    }
    void archH;
  }

  /** Lengthens the body built so far: every vertex (and group) behind `cut` moves back by `by`. */
  private stretchRear(cut: number, by: number): void {
    const v = new THREE.Vector3();
    for (const o of this.root.children) {
      if (!(o instanceof THREE.Mesh)) {
        if (o.position.z < cut) o.position.z -= by;
        continue;
      }
      o.updateMatrix();
      const g = (o.geometry as THREE.BufferGeometry).clone();
      const inv = o.matrix.clone().invert();
      const p = g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrix);
        if (v.z < cut) v.z -= by;
        v.applyMatrix4(inv);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeBoundingBox();
      g.computeBoundingSphere();
      this.geos.push(g);
      o.geometry = g;
    }
  }

  /**
   * ONE door panel as a single-layer skin (Roktim 2026-12-15, Step 5: "door ekhono mota box-moto, ek layer skin kora hoy ni").
   * Outer face (gentle crown + one shoulder crease), rolled edge, short flange and a flat inner panel are ONE continuous surface:
   * no stacked outer slab / inner slab / box. Built into `hinge` (hinge axis at x = sx * W, z = zHinge); `top` and `bot(z)` are heights above the ground.
   * rad = silhouette corner radii [rear-bottom, front-bottom, front-top, rear-top] (0 = only the edge roll).
   */
  private jeepDoorSkin(sx: 1 | -1, zRear: number, zHinge: number, bot: (z: number) => number, top: number, rad: [number, number, number, number], mat: THREE.Material, hinge: THREE.Group): void {
    const r1 = 0.03; // outer edge roll
    const r2 = 0.02; // inner edge roll
    const D = 0.07; // door thickness (real doors are about 7-9 cm)
    const zA = zRear + 0.004; // small shut-line gap at the rear edge
    const zB = zHinge - 0.004; // and at the hinge edge
    const Hd = top - JEEP_SILL;
    const Wf = zB - zA - 2 * r1; // the flat face is the silhouette shrunk by the edge roll
    const Hf = Hd - 2 * r1;
    const nz = 34;
    const nh = 24;
    const P: number[] = [];
    const I: number[] = [];
    const Xs: number[] = []; // door space: X = outward distance from the body wall plane, kept per vertex for the inner-face test
    const Ys: number[] = [];
    const Zs: number[] = [];
    const add = (X: number, h: number, z: number): number => {
      P.push(sx * X, this.gy + h, z - zHinge);
      Xs.push(X);
      Ys.push(h);
      Zs.push(z);
      return Xs.length - 1;
    };
    const tri = (a: number, b: number, c: number): void => {
      if (sx > 0) I.push(a, b, c);
      else I.push(a, c, b); // mirrored side: keep the same outward facing
    };
    const corner: [number, number, number][] = [[0, 0, rad[0]], [Wf, 0, rad[1]], [Wf, Hf, rad[2]], [0, Hf, rad[3]]];
    const round = (a: number, b: number): [number, number] => {
      for (const [ca, cb, r] of corner) {
        if (r <= 0) continue;
        const sa = ca === 0 ? 1 : -1;
        const sb = cb === 0 ? 1 : -1;
        const ex = r - (a - ca) * sa; // vector from the arc centre towards the corner
        const ey = r - (b - cb) * sb;
        if (ex > 0 && ey > 0) {
          const len = Math.hypot(ex, ey);
          const k = Math.max(ex, ey) / len; // concentric squares -> concentric circles: a quarter disc
          return [ca + sa * (r - ex * k), cb + sb * (r - ey * k)];
        }
      }
      return [a, b];
    };
    const offAt = (v: number, h: number): number => 0.003 + 0.003 * Math.sin(Math.PI * v) + 0.006 * Math.exp(-(((h - 0.95) / 0.03) ** 2)); // crown + shoulder crease

    // outer face
    const ids: number[][] = [];
    for (let i = 0; i < nz; i++) {
      const col: number[] = [];
      for (let j = 0; j < nh; j++) {
        const [pa, pb] = round((Wf * i) / (nz - 1), (Hf * j) / (nh - 1));
        const z = zA + r1 + pa;
        const v = (r1 + pb) / Hd;
        const bz = bot(z);
        const h = bz + v * (top - bz);
        col.push(add(offAt(v, h), h, z));
      }
      ids.push(col);
    }
    for (let i = 0; i < nz - 1; i++) {
      for (let j = 0; j < nh - 1; j++) {
        const A = ids[i][j], B = ids[i + 1][j], C = ids[i + 1][j + 1], Dd = ids[i][j + 1];
        tri(A, C, B);
        tri(A, Dd, C);
      }
    }

    // perimeter of the face, counter-clockwise seen in (z, height)
    const loop: number[] = [];
    for (let i = 0; i < nz; i++) loop.push(ids[i][0]);
    for (let j = 1; j < nh; j++) loop.push(ids[nz - 1][j]);
    for (let i = nz - 2; i >= 0; i--) loop.push(ids[i][nh - 1]);
    for (let j = nh - 2; j >= 1; j--) loop.push(ids[0][j]);
    const L = loop.length;
    const out: [number, number][] = loop.map((_, k) => {
      const a = loop[(k + L - 1) % L], b = loop[(k + 1) % L];
      const tz = Zs[b] - Zs[a], th = Ys[b] - Ys[a];
      const len = Math.hypot(tz, th) || 1;
      return [th / len, -tz / len]; // outward normal in the (z, height) plane
    });
    const prof: [number, number][] = []; // [outward, depth]
    for (let j = 1; j <= 3; j++) { const a = (Math.PI / 2) * (j / 3); prof.push([r1 * Math.sin(a), r1 * (1 - Math.cos(a))]); } // outer roll (convex)
    prof.push([r1, D - r2]); // flange
    for (let j = 1; j <= 3; j++) { const b = (Math.PI / 2) * (j / 3); prof.push([r1 - r2 * (1 - Math.cos(b)), D - r2 + r2 * Math.sin(b)]); } // inner roll
    let prev = loop;
    for (const [o, d] of prof) {
      const ring = loop.map((id, k) => add(Xs[id] - d, Ys[id] + o * out[k][1], Zs[id] + o * out[k][0]));
      for (let k = 0; k < L; k++) {
        const k1 = (k + 1) % L;
        tri(prev[k], prev[k1], ring[k1]);
        tri(prev[k], ring[k1], ring[k]);
      }
      prev = ring;
    }
    // inner panel: flat, one polygon from the last ring
    const poly = prev.map((id) => new THREE.Vector2(Zs[id], Ys[id]));
    for (const t of THREE.ShapeUtils.triangulateShape(poly, [])) {
      const [a, b, c] = t.map((q) => prev[q]);
      const nx = (Ys[b] - Ys[a]) * (Zs[c] - Zs[a]) - (Zs[b] - Zs[a]) * (Ys[c] - Ys[a]);
      if (nx > 0) tri(a, c, b); // inner panel faces the cabin (-X)
      else tri(a, b, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    this.mesh(g, mat, 0, 0, 0, hinge);
  }

  /** Flat window glass: ONE sheet (no thickness) polygon `poly` of [z, height] at door-space X, in a hinge group. */
  private jeepDoorGlass(sx: 1 | -1, zHinge: number, poly: [number, number][], X: number, hinge: THREE.Group): void {
    const m = this.carGlass();
    m.side = THREE.DoubleSide;
    const P: number[] = [];
    for (const [z, h] of poly) P.push(sx * X, this.gy + h, z - zHinge);
    const I: number[] = [];
    for (let k = 1; k < poly.length - 1; k++) I.push(0, k, k + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    this.mesh(g, m, 0, 0, 0, hinge).castShadow = false;
  }

  /** Jeep front doors (driver's on the right, passenger's on the left): single-layer skin, one glass sheet, window frame, handles, hinged at the front edge. */
  private jeepFrontDoors(paint: THREE.Material, trim: THREE.Material, dark: THREE.Material, chrome: THREE.Material): void {
    const W = JEEP_W;
    const zb = -0.48;
    const zf = 0.45;
    const H = (h: number): number => this.gy + h;
    for (const sx of [-1, 1] as const) {
      const hinge = new THREE.Group();
      hinge.position.set(sx * W, 0, zf);
      this.root.add(hinge);
      this.jeepDoorSkin(sx, zb, zf, () => JEEP_SILL, JEEP_HT, [0.03, 0.03, 0.03, 0.03], paint, hinge);
      const hx = sx * W;
      const P = (x: number, h: number, z: number): [number, number, number] => [sx * x - hx, H(h), z - zf];
      // window frame that opens with the door
      const frame = [P(0.852, 1.13, -0.46), P(0.852, 1.70, -0.46), P(0.852, 1.74, -0.41), P(0.852, 1.74, 0.36), P(0.852, 1.70, 0.41), P(0.855, 1.13, 0.45)];
      for (let i = 0; i < frame.length - 1; i++) this.utube(frame[i], frame[i + 1], 0.034, paint, 0, hinge);
      this.utube(P(0.865, 1.14, -0.46), P(0.865, 1.14, 0.45), 0.018, dark, 0, hinge); // window sill rubber
      this.jeepDoorGlass(sx, zf, [[-0.43, 1.12], [-0.43, 1.675], [-0.385, 1.71], [0.345, 1.71], [0.385, 1.675], [0.415, 1.12]], -0.013, hinge);
      this.utube(P(0.865, 1.16, 0.38), P(1.025, 1.28, 0.38), 0.018, trim, 0, hinge); // mirror arm
      this.rbox(0.09, 0.2, 0.13, 0.035, trim, sx * 1.065 - hx, H(1.33), -0.07, 0, hinge); // mirror
      this.logo('wordmark', false, 0.66, 0.165, sx * 0.0095, H(0.79), -0.48, sx * (Math.PI / 2), 0, hinge);
      this.rbox(0.022, 0.035, 0.15, 0.01, trim, sx * 0.0163, H(1.0), -0.744, 0, hinge); // outside handle
      this.rbox(0.02, 0.03, 0.1, 0.008, dark, sx * -0.077, H(1.02), -0.7, 0, hinge); // inside release
      // inside of the door: armrest, map pocket and a pull strap sit on the inner panel (body paint, like a real Jeep)
      this.rbox(0.09, 0.06, 0.5, 0.02, dark, ...P(0.752, 0.88, -0.05), 0, hinge);
      this.rbox(0.06, 0.15, 0.5, 0.02, dark, ...P(0.768, 0.68, -0.03), 0, hinge);
      this.rbox(0.03, 0.03, 0.2, 0.01, chrome, ...P(0.78, 0.99, -0.12), 0, hinge);
      this.parts.push({ obj: hinge, stage: 2 });
      if (sx < 0) this.driverDoor = hinge;
      else this.passengerDoor = hinge;
    }
  }

  /** Helical coil spring (axis = Y, from y = 0 to `h`): a thin tube wound `turns` times at radius R. */
  private coilGeo(R: number, wire: number, turns: number, h: number): THREE.BufferGeometry {
    const n = Math.round(turns * 18);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(R * Math.cos(a), t * h, R * Math.sin(a)));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, wire, 6, false);
  }

  /**
   * Thar Roxx tail lamp (Step 7): dark bezel, amber indicator on top, red lens with the C-shaped LED signature (open towards the middle of the car),
   * white reverse lamp at the bottom. Pre-stretch coordinates (like the rest of the jeep body), the lens faces -Z.
   */
  private tailLamp(sx: number, tail: THREE.Material, amber: THREE.Material, lamp: THREE.Material, dark: THREE.Material): void {
    const led = this.pbr(0xff4a3a, { emissive: 0xff2010, emissiveIntensity: 1, roughness: 0.2, metalness: 0 });
    const x = sx * 0.66;
    this.rbox(0.17, 0.42, 0.03, 0.03, dark, x, 0.9, -1.985, 2); // bezel
    this.rbox(0.135, 0.07, 0.016, 0.012, amber, x, 1.06, -1.998, 2); // indicator
    this.rbox(0.135, 0.22, 0.016, 0.014, tail, x, 0.905, -1.998, 2); // tail / brake lens
    this.rbox(0.135, 0.07, 0.016, 0.012, lamp, x, 0.75, -1.998, 2); // reverse
    this.rbox(0.014, 0.17, 0.008, 0.003, led, x + sx * 0.048, 0.905, -2.0045, 2); // C: outer bar
    for (const dh of [0.078, -0.078]) this.rbox(0.09, 0.014, 0.008, 0.003, led, x + sx * 0.01, 0.905 + dh, -2.0045, 2); // C: top and bottom arms
  }

  /**
   * Spare-wheel cover (Step 6): hexagon, points left and right. Body-colour frame, dark inner panel, six bolts at the corners and the EVCity badge.
   * Built into the tailgate group `g`; `z0` = rear face of the spare tyre; the cover faces -Z.
   */
  private hexCover(g: THREE.Group, paint: THREE.Material, dark: THREE.Material, bolt: THREE.Material, x: number, y: number, z0: number): void {
    const hex = (R: number, depth: number, bevel: number): THREE.BufferGeometry => {
      const sh = new THREE.Shape();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        if (i) sh.lineTo(R * Math.cos(a), R * Math.sin(a));
        else sh.moveTo(R * Math.cos(a), R * Math.sin(a));
      }
      sh.closePath();
      const e = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
      e.rotateY(Math.PI); // extrusion towards -Z
      return e;
    };
    this.mesh(hex(0.28, 0.016, 0.006), paint, x, y, z0, g); // frame
    this.mesh(hex(0.222, 0.008, 0.004), dark, x, y, z0 - 0.018, g); // inner panel
    const boltG = new THREE.CylinderGeometry(0.012, 0.012, 0.008, 8);
    boltG.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      this.mesh(boltG, bolt, x + 0.254 * Math.cos(a), y + 0.254 * Math.sin(a), z0 - 0.026, g);
    }
    this.logo('badge', true, 0.3, 0.3, x, y, z0 - 0.032, Math.PI, 3, g);
  }

  /** Jeep rear side door: single-layer skin whose lower back corner is cut round the rear wheel flare (circle round the axle); hinged at the front edge. */
  private rearDoor(sx: 1 | -1, paint: THREE.Material, dark: THREE.Material): void {
    const zf = -0.52;
    const zb = -1.36;
    const W = JEEP_W;
    const { cutH } = this.jeepArch();
    const hinge = new THREE.Group();
    hinge.position.set(sx * W, 0, zf);
    this.root.add(hinge);
    this.jeepDoorSkin(sx, zb, zf, (z) => Math.max(JEEP_SILL, cutH(z)), JEEP_HT, [0, 0.03, 0.03, 0.03], paint, hinge);
    const P = (x: number, h: number, z: number): [number, number, number] => [sx * (x - W), this.gy + h, z - zf];
    const fx = W - 0.013;
    const frame = [P(fx, 1.12, zb), P(fx, 1.70, zb), P(fx, 1.74, zb + 0.05), P(fx, 1.74, zf - 0.05), P(fx, 1.70, zf), P(fx, 1.12, zf)];
    for (let i = 0; i < frame.length - 1; i++) this.utube(frame[i], frame[i + 1], 0.034, paint, 0, hinge);
    this.utube(P(W, 1.14, zb), P(W, 1.14, zf), 0.018, dark, 0, hinge);
    this.jeepDoorGlass(sx, zf, [[zb + 0.03, 1.12], [zb + 0.03, 1.675], [zb + 0.08, 1.71], [zf - 0.08, 1.71], [zf - 0.03, 1.675], [zf - 0.03, 1.12]], -0.013, hinge);
    this.rbox(0.022, 0.035, 0.13, 0.01, dark, sx * 0.0163, this.gy + 0.99, -0.68, 0, hinge); // outside handle
    this.rbox(0.09, 0.06, 0.34, 0.02, dark, ...P(0.752, 0.93, -0.76), 0, hinge); // inside armrest
    this.rbox(0.06, 0.13, 0.3, 0.02, dark, ...P(0.768, 0.7, -0.72), 0, hinge); // inside map pocket
    this.parts.push({ obj: hinge, stage: 2 });
    this.rearDoors.push(hinge);
  }

  /**
   * Side steps (Roxx): one long black tread under the doors between the two wheel flares, rounded ends, anti-slip ribs, stub plates to the rocker
   * and tube brackets to the ladder frame. Built in final coordinates (after stretchRear), so it does not get stretched.
   */
  private jeepSideSteps(trim: THREE.Material, dark: THREE.Material, steel: THREE.Material): void {
    const { hc, ra, zF, zR } = this.jeepArch();
    const ro = ra + JEEP_FLARE_OUT + 0.01; // keep clear of the flare skirt
    const top = 0.46;
    const dh = top - hc;
    const z0 = zR + Math.sqrt(ro * ro - dh * dh); // rear end: just in front of the rear flare
    const z1 = zF - Math.sqrt(ro * ro - dh * dh); // front end: just behind the front flare
    const len = z1 - z0;
    const zc = (z0 + z1) / 2;
    const xc = 0.885;
    for (const sx of [1, -1]) {
      this.rbox(0.125, 0.036, len, 0.016, trim, sx * xc, top - 0.018, zc, 3); // tread
      const n = 13;
      for (let k = 0; k < n; k++) this.rbox(0.1, 0.008, 0.035, 0.003, dark, sx * xc, top + 0.001, z0 + 0.06 + ((len - 0.12) * k) / (n - 1), 3); // anti-slip ribs
      for (const f of [0.14, 0.5, 0.86]) {
        const z = z0 + len * f;
        this.rbox(0.05, 0.03, 0.12, 0.008, dark, sx * 0.84, top + 0.0, z, 3); // stub plate up to the rocker
        this.tube([sx * 0.86, this.gy + top - 0.04, z], [sx * 0.47, this.gy + 0.31, z], 0.012, steel, 3); // bracket to the frame rail
      }
    }
  }

  /** EVCity Volt GT: low, wide electric hypercar. Gloss graphite paint, glass canopy, teal LED signature, active rear wing, diffuser. */
  private hypercar(): void {
    const spec = this.spec;
    const paint = this.carPaint(spec.look.body);
    const carbon = this.pbr(spec.look.accent, { metalness: 0.4, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
    const glass = this.carGlass();
    const dark = this.pbr(0x090b0d, { roughness: 0.55, metalness: 0.1 });
    const interior = this.cabin(0x23272c);
    const chrome = this.chromeMat();
    const plate = this.mat(0xe9e6d8);
    const lamp = this.pbr(0xeef7ff, { emissive: 0xaecdff, emissiveIntensity: 0.7, roughness: 0.04, metalness: 0 });
    const redBar = this.mat(0xe01010, { emissive: 0xa00000 });
    const teal = this.mat(EV_TEAL, { emissive: 0x12a98f });
    const H = (h: number) => this.gy + h;

    // ---- shell: lower body, glass canopy, carbon roof, bonnet ----
    this.hollowLoft(HYPER_LOWER, -1.0, 0.7, paint, 0, 0.1, [-0.15, 0.66]);
    this.loft(HYPER_CABIN, glass, 4, this.root, this.gy, true);
    const roof: Section[] = [-1.0, -0.5, 0.1, 0.17].map((z) => {
      const g = sectionAt(HYPER_CABIN, z);
      const ht = g.ht + 0.008;
      return { z, w: g.w * 0.62, hb: ht - 0.06, ht, r: 0.12, rb: 0.01 };
    });
    this.loft(roof, carbon, 3);
    const hood = [1.15, 1.45, 1.8, 2.05].map((z): Section => {
      const sct = sectionAt(HYPER_LOWER, z);
      return { z, w: sct.w - 0.2, hb: sct.ht + 0.012 - 0.03, ht: sct.ht + 0.012, r: 0.015 };
    });
    this.loft(hood, carbon, 3); // carbon bonnet insert

    // ---- aero: front splitter, side blades, rear diffuser, active wing ----
    this.box(1.6, 0.035, 0.42, carbon, 0, H(0.17), 2.08, 1); // splitter
    for (const sx of [1, -1]) {
      this.box(0.03, 0.2, 1.4, carbon, sx * 0.95, H(0.26), 0.0, 0); // side blades
      this.box(0.015, 0.06, 0.5, dark, sx * 0.925, H(0.55), -0.85, 0); // side air intakes behind the doors
      this.box(0.015, 0.06, 0.5, dark, sx * 0.925, H(0.64), -0.85, 0);
      this.box(0.05, 0.27, 0.34, carbon, sx * 0.78, H(1.14), -1.98, 3); // wing endplates
      this.box(0.04, 0.2, 0.06, carbon, sx * 0.42, H(1.02), -1.98, 3); // wing uprights
      const wr = this.box(0.12, 0.05, 0.1, carbon, sx * 0.68, H(0.6), 2.0, 1); // front canard
      wr.rotation.z = sx * 0.2;
    }
    this.box(1.6, 0.035, 0.44, carbon, 0, H(1.2), -1.98, 3); // rear wing
    this.box(1.2, 0.2, 0.16, carbon, 0, H(0.28), -2.18, 2); // diffuser
    for (let k = -3; k <= 3; k++) this.box(0.014, 0.14, 0.2, dark, k * 0.16, H(0.27), -2.22, 2); // diffuser fins

    // ---- lights: LED blade headlamps with teal DRL, light-bar tail, plates ----
    for (const sx of [1, -1]) {
      const hl = this.box(0.52, 0.03, 0.2, lamp, sx * 0.52, H(0.525), 1.95, 2);
      hl.rotation.set(0.34, sx * 0.25, 0);
      const drl = this.box(0.5, 0.012, 0.025, teal, sx * 0.52, H(0.545), 2.06, 2);
      drl.rotation.set(0.34, sx * 0.25, 0);
    }
    this.box(1.4, 0.035, 0.03, redBar, 0, H(0.82), -2.12, 2); // tail light bar
    for (const sx of [1, -1]) this.box(0.22, 0.05, 0.03, redBar, sx * 0.62, H(0.7), -2.14, 2);
    this.box(0.5, 0.05, 0.02, dark, 0, H(0.36), 2.2, 1); // front intake
    this.box(0.34, 0.08, 0.012, plate, 0, H(0.33), -2.24, 2); // rear plate
    this.logo('mark', true, 0.16, 0.16, 0, H(0.45), 2.22, 0, 2); // EVCity mark on the nose
    for (const sx of [1, -1]) this.logo('wordmark', true, 0.6, 0.165, sx * 0.947, H(0.43), 0.1, sx * (Math.PI / 2), 0);
    for (const sx of [1, -1]) this.box(0.012, 0.014, 2.4, teal, sx * 0.945, H(0.27), 0, 0); // teal sill line

    // ---- mirrors, door seams, handles, wheel arches ----
    for (const sx of [1, -1]) {
      this.box(0.16, 0.06, 0.1, carbon, sx * 0.84, H(0.8), 0.78, 3); // mirror
      this.box(0.04, 0.03, 0.05, carbon, sx * 0.76, H(0.76), 0.78, 3);
      this.box(0.006, 0.4, 0.012, dark, sx * 0.915, H(0.5), 0.75, 0); // door seam
      this.box(0.006, 0.4, 0.012, dark, sx * 0.915, H(0.5), -0.1, 0);
      this.box(0.012, 0.025, 0.12, chrome, sx * 0.918, H(0.62), -0.02, 0); // handle
    }
    const archG = new THREE.CircleGeometry(0.4, 24, 0, Math.PI);
    this.geos.push(archG);
    for (const d of wheelDefs(spec)) {
      const arch = new THREE.Mesh(archG, dark);
      const sx = d.x > 0 ? 1 : -1;
      arch.position.set(sx * (d.z > 0 ? 0.946 : 0.966), H(spec.wheelRadius), d.z);
      arch.rotation.y = sx * (Math.PI / 2);
      this.root.add(arch);
    }
    this.shapedDoor(HYPER_LOWER, -0.15, 0.66, paint, chrome, dark, glass, HYPER_CABIN); // driver's door (right-hand drive)

    // ---- interior seen through the glass ----
    this.box(1.2, 0.02, 1.5, interior, 0, H(0.27), -0.2, 4); // floor carpet
    this.buildCockpit(); // dash, live speedometer, steering wheel, bucket seats, windscreen
  }

  /** glTF material of the Potato Z model -> game material (colours in the file are linear, like THREE.Color's working space). */
  private pzMaterial(d: PZMat): THREE.Material {
    let m: THREE.MeshStandardMaterial;
    if (d.k === 'paint') {
      m = this.carPaint(this.spec.look.body); // the body paint: the N-menu viewer repaints it by this colour
    } else if (d.k === 'glass') {
      m = this.carGlass(); // the windscreen: nearly clear in the driver's-eye view
    } else if (d.k === 'lens') {
      m = this.pbr(0xffffff, { metalness: 0, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.32, depthWrite: false });
      m.color.setRGB(d.e[0], d.e[1], d.e[2]);
    } else if (d.k === 'emit') {
      m = this.pbr(0xffffff, { metalness: 0, roughness: d.r });
      m.color.setRGB(d.c[0], d.c[1], d.c[2]);
      m.emissive.setRGB(d.e[0], d.e[1], d.e[2]);
      m.emissiveIntensity = THREE.MathUtils.clamp(0.3 + 0.08 * d.es, 0.9, 1.4); // the file's strength (5..25) is for a bloom renderer: keep it a soft glow
    } else {
      m = this.pbr(0xffffff, { metalness: d.m, roughness: d.r, clearcoat: d.cc, clearcoatRoughness: 0.2 });
      m.color.setRGB(d.c[0], d.c[1], d.c[2]);
    }
    m.side = THREE.DoubleSide; // every material of the model is double sided
    return m;
  }

  private pzGeometry(d: PZMesh, dy: number): THREE.BufferGeometry {
    const q = decodePZ(d, dy);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(q.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(q.nrm, 3));
    g.setIndex(new THREE.BufferAttribute(q.idx, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    this.geos.push(g);
    return g;
  }

  /**
   * EVCity POTATO Z (2026-12-17): the Blender model Untitled.glb (tools/potatoz/make_potatoz_data.py -> PotatoZData.ts).
   * The data is already in the game frame (nose = +Z, ground = 0) and merged per (damage stage, material), so every piece is a plain child of the
   * root and can come off on its own. The four wheels are the model's own (tyre, rim, disc, caliper) inside the game's suspension / steering / spin groups.
   * The model's seats, dash, wheel and screens are static (no game cockpit: COCKPITS has no potatoz), the driver's eye is `eyeOverride`.
   */
  private potatoZ(): void {
    const spec = this.spec;
    const mats = PZ_MATS.map((d) => this.pzMaterial(d));
    const isGlass = (i: number): boolean => PZ_MATS[i].k === 'glass' || PZ_MATS[i].k === 'lens';

    // ---- body (original frame y = height above the ground -> chassis-local: + this.gy) ----
    for (const d of PZ_BODY) {
      const mesh = new THREE.Mesh(this.pzGeometry(d, this.gy), mats[d.m]);
      mesh.castShadow = !isGlass(d.m);
      mesh.receiveShadow = true;
      this.root.add(mesh);
      this.parts.push({ obj: mesh, stage: d.s ?? 0 });
    }

    // ---- wheels: one set of geometry shared by all four (the model's wheel axle is local Y; the game's is X) ----
    const wheelGeos = PZ_WHEEL.map((d) => this.pzGeometry(d, 0));
    for (const d of wheelDefs(spec)) {
      const pivot = new THREE.Group();
      pivot.position.set(d.x, spec.connY - spec.susp.rest, d.z);
      const steer = new THREE.Group();
      const spin = new THREE.Group();
      const hub = new THREE.Group();
      hub.rotation.z = d.x > 0 ? -Math.PI / 2 : Math.PI / 2; // local +Y (the outer face of the rim) -> outwards (+X on the left, -X on the right)
      PZ_WHEEL.forEach((w, i) => {
        const m = new THREE.Mesh(wheelGeos[i], mats[w.m]);
        m.castShadow = true;
        hub.add(m);
      });
      spin.add(hub);
      steer.add(spin);
      pivot.add(steer);
      this.root.add(pivot);
      this.wheels.push({ pivot, steer, spin });
    }

    // ---- driver's eye: on the right seat, just above the model's headrest line, a little ahead of the hips ----
    this.eyeOverride = new THREE.Vector3(spec.seat.x, this.gy + 1.5, spec.seat.z + 0.1);
  }

  /**
   * EVCity Potato CAR (Sovereign Monolith): 5.56 m electric luxury saloon. Ported from the showroom model potatoCarModel.ts (PotatoShape.ts = its body,
   * canopy and buttress geometry, unchanged). Everything is built in the ORIGINAL frame (x = nose, y up from the ground, z across) and then baked into
   * the game frame (nose = +Z, ground = chassis-local gy), so every piece is a plain child of the root and can come off on its own when damaged.
   * Not ported on purpose: the showroom's own wheels (the game's wheels do suspension / steering / spin), puddle light, pop-out handles, active wing
   * animation, the lounge seats (the game cockpit builds the seats, dash and live speedometer from spec.seat / seats). Wing + handles sit in rest position.
   */
  private potato(): void {
    const spec = this.spec;
    const P = new THREE.Group();
    P.rotation.y = -Math.PI / 2; // original +x (nose) -> game +z
    P.position.y = this.gy; // original y = height above the ground
    const stages: Map<THREE.Mesh, ModelPart['stage']> = new Map();
    const put = <T extends THREE.Mesh>(m: T, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = P): T => {
      stages.set(m, stage);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const box = (w: number, h: number, l: number, m: THREE.Material, x: number, y: number, z: number, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = P): THREE.Mesh =>
      put(new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m), stage, parent).translateX(x).translateY(y).translateZ(z);
    const tube = (pts: THREE.Vector3[], seg: number, r: number, rs: number, m: THREE.Material, stage: ModelPart['stage'] = 0): THREE.Mesh =>
      put(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rs), m), stage);

    // ---- materials ----
    const paint = this.carPaint(spec.look.body);
    const trim = this.pbr(spec.look.accent, { metalness: 0.85, roughness: 0.3, clearcoat: 0.35 }); // satin bronze-champagne trim
    const carbon = this.pbr(0x1a1c20, { metalness: 0.4, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
    const dark = this.pbr(0x111318, { roughness: 0.58, metalness: 0.3, side: THREE.DoubleSide });
    const glass = this.pbr(0x0b1118, { metalness: 0.25, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.55, envMapIntensity: 1.4, depthWrite: false });
    glass.userData.baseOpacity = 0.55;
    this.glassMats.push(glass);
    const bladeLamp = this.mat(0xffffff, { emissive: 0xfff5e4, emissiveIntensity: 0.9 });
    const rearLamp = this.mat(0x450508, { emissive: 0xff1e24, emissiveIntensity: 1.2 });
    const amber = this.mat(0xffc87a, { emissive: 0xffb347, emissiveIntensity: 0.8 });
    const glow = this.cabin(0xffdfad);
    const plate = this.mat(0xe9e6d8);

    // ---- 1. coachwork + 2. panoramic canopy (glass + painted roof rails) + 3. buttresses + dorsal spine ----
    put(new THREE.Mesh(loft(stations(160, -POTATO_HL, POTATO_HL), 64, bodyPt, () => 0, 1), paint), 0);
    put(new THREE.Mesh(buildCanopyGeometry(), [glass, paint]), 0);
    for (const side of [1, -1] as const) {
      const b = buildFlyingButtress(side, paint);
      put(b, 3);
    }
    const spine = Array.from({ length: 16 }, (_, i) => {
      const x = -2.0 + (i / 15) * 2.8;
      return new THREE.Vector3(x, roofC(x) + 0.008, 0);
    });
    tube(spine, 32, 0.015, 8, trim, 3);

    // ---- 4. what you see through the canopy: floor, centre console, ambient strip (seats / dash / yoke come from the game cockpit) ----
    box(2.35, 0.06, 1.32, dark, -0.4, 0.56, 0, 4);
    box(1.95, 0.22, 0.18, dark, -0.48, 0.72, 0, 4);
    box(1.85, 0.016, 0.2, glow, -0.48, 0.835, 0, 4);

    // ---- 5. front: kinetic louver intake, carbon splitter, wrap-around split-blade headlamps, nose crest ----
    box(0.16, 0.2, 1.18, dark, 2.69, 0.35, 0, 1);
    box(0.05, 0.22, 1.22, trim, 2.74, 0.35, 0, 1);
    box(0.06, 0.17, 1.15, dark, 2.745, 0.35, 0, 1);
    for (let i = 0; i < 5; i++) box(0.068, 0.009, 1.12 - Math.abs(i - 2) * 0.04, trim, 2.755, 0.29 + i * 0.03, 0, 1);
    box(0.28, 0.026, 1.56, carbon, 2.69, 0.215, 0, 1);
    for (const side of [1, -1] as const) {
      box(0.24, 0.065, 0.02, carbon, 2.65, 0.24, side * 0.78, 1);
      const up: THREE.Vector3[] = [];
      const lo: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) {
        const u = k / 10;
        const x = THREE.MathUtils.lerp(2.745, 2.38, u);
        const tU = side > 0 ? THREE.MathUtils.lerp(0.62, 0.35, u) : Math.PI - THREE.MathUtils.lerp(0.62, 0.35, u);
        const tL = side > 0 ? THREE.MathUtils.lerp(0.32, 0.14, u) : Math.PI - THREE.MathUtils.lerp(0.32, 0.14, u);
        const [yU, zU] = bodyPt(x, Math.cos(tU), Math.sin(tU));
        const [yL, zL] = bodyPt(x, Math.cos(tL), Math.sin(tL));
        up.push(new THREE.Vector3(x + 0.008, yU + 0.005, zU + side * 0.006));
        lo.push(new THREE.Vector3(x + 0.008, yL - 0.005, zL + side * 0.006));
      }
      tube(up, 24, 0.011, 8, bladeLamp, 2);
      tube(lo, 24, 0.008, 8, amber, 2);
      const proj = put(new THREE.Mesh(new THREE.SphereGeometry(0.036, 18, 12), bladeLamp), 2);
      proj.scale.set(0.6, 0.65, 1.35);
      proj.position.set(2.67, 0.56, side * 0.56);
    }
    const bez = put(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.018, 28), trim), 1);
    bez.rotation.z = -Math.PI / 2 + 0.42;
    bez.position.set(2.605, 0.695, 0);
    const halo = put(new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.005, 8, 28), amber), 1);
    halo.rotation.y = Math.PI / 2;
    halo.rotation.x = 0.42;
    halo.position.set(2.61, 0.698, 0);
    const crest = put(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.022, 28), this.mat(EV_TEAL, { emissive: 0x12a98f, emissiveIntensity: 0.6 })), 1);
    crest.rotation.z = -Math.PI / 2 + 0.42;
    crest.position.set(2.608, 0.697, 0);

    // ---- 6. rear: light ribbon, quarter fins, boat-tail wing (rest position), diffuser, exhausts, plate ----
    const rib: THREE.Vector3[] = [];
    for (let i = -14; i <= 14; i++) {
      const zn = i / 14;
      rib.push(new THREE.Vector3(-2.76 + 0.24 * zn * zn, 0.855 - 0.025 * zn * zn, zn * 0.72));
    }
    tube(rib.map((p) => p.clone().add(new THREE.Vector3(0.01, 0, 0))), 40, 0.018, 10, dark, 2);
    tube(rib, 40, 0.013, 10, rearLamp, 2);
    for (const side of [1, -1] as const) {
      for (let f = 0; f < 3; f++) {
        const fin = box(0.14, 0.01, 0.04, rearLamp, -2.62 + f * 0.04, 0.79 - f * 0.028, side * 0.72, 2);
        fin.rotation.y = side * 0.34;
      }
    }
    const wing = new THREE.Group();
    wing.position.set(-2.46, 0.99, 0);
    P.add(wing);
    box(0.28, 0.024, 1.38, carbon, 0, 0, 0, 3, wing);
    box(0.02, 0.016, 1.39, trim, -0.14, 0.005, 0, 3, wing);
    box(0.06, 0.16, 0.022, trim, 0.02, -0.075, 0.42, 3, wing);
    box(0.06, 0.16, 0.022, trim, 0.02, -0.075, -0.42, 3, wing);
    box(0.24, 0.13, 1.32, carbon, -2.64, 0.25, 0, 2);
    for (let s = -2; s <= 2; s++) box(0.26, 0.11, 0.016, carbon, -2.66, 0.23, s * 0.16, 2);
    for (const side of [1, -1] as const) {
      box(0.12, 0.065, 0.22, trim, -2.69, 0.265, side * 0.5, 2);
      box(0.13, 0.044, 0.18, dark, -2.695, 0.265, side * 0.5, 2);
    }
    box(0.018, 0.115, 0.42, plate, -2.765, 0.54, 0, 2);

    // ---- 7. sides: sill blades, door shut lines, handles (flush), camera pods ----
    for (const side of [1, -1] as const) {
      const sill = Array.from({ length: 24 }, (_, i) => {
        const x = -1.16 + (i / 23) * 2.38;
        const [, z] = bodyPt(x, side, 0);
        return new THREE.Vector3(x, 0.23, z * 0.94 + side * 0.014);
      });
      tube(sill, 36, 0.016, 8, trim, 0);
      tube(sill.map((p) => new THREE.Vector3(p.x, p.y + 0.022, p.z + side * 0.004)), 36, 0.0045, 6, amber, 0);
      for (const x0 of [0.85, -0.18, -1.12]) {
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 10; k++) {
          const t = side > 0 ? THREE.MathUtils.lerp(-0.45, 0.55, k / 10) : Math.PI - THREE.MathUtils.lerp(-0.45, 0.55, k / 10);
          const [y, z] = bodyPt(x0, Math.cos(t), Math.sin(t));
          pts.push(new THREE.Vector3(x0, y, z + side * 0.003));
        }
        tube(pts, 20, 0.0035, 6, dark, 0);
      }
      for (const hx of [0.16, -0.76]) {
        const [, hz] = bodyPt(hx, side, 0.25);
        box(0.16, 0.024, 0.022, trim, hx, 0.81, hz + side * 0.004, 3);
      }
      const stalk = box(0.055, 0.018, 0.14, carbon, 0.88, 0.99, side * 0.92, 3);
      stalk.rotation.y = -side * 0.25;
      box(0.13, 0.036, 0.085, paint, 0.85, 1.005, side * 1.02, 3);
      box(0.11, 0.009, 0.018, amber, 0.86, 1.005, side * 1.064, 3);
    }

    // ---- 8. wheel-arch liners (the wheels themselves are the game's) ----
    for (const wx of POTATO_WHEEL_X) {
      for (const side of [1, -1] as const) {
        const liner = put(new THREE.Mesh(new THREE.CylinderGeometry(0.475, 0.475, 0.42, 40, 1, true), dark), 0);
        liner.rotation.x = Math.PI / 2;
        liner.position.set(wx, POTATO_WR, side * (POTATO_WHEEL_Z - 0.04));
      }
    }

    // ---- bake: apply the original -> game transform to every mesh and hang it directly on the root (so each can be a damage part) ----
    P.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    P.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
    });
    for (const m of meshes) {
      const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
      m.geometry.dispose();
      m.geometry = g;
      m.removeFromParent();
      m.position.set(0, 0, 0);
      m.rotation.set(0, 0, 0);
      m.scale.set(1, 1, 1);
      m.updateMatrix();
      this.geos.push(g);
      this.root.add(m);
      this.parts.push({ obj: m, stage: stages.get(m) ?? 0 });
    }

    // ---- interior: the game cockpit (dash, live speedometer, yoke-style wheel, 4 lounge seats, windscreen) ----
    this.buildCockpit();
  }

  /** Painted text decal (flat plane a hair off the body). "EV" is teal, the rest white. w:h = 4:1. */
  private label(text: string, w: number, x: number, y: number, z: number, rotY: number, stage: ModelPart['stage'] = 0): void {
    if (typeof document === 'undefined') return;
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 128;
    const g = cv.getContext('2d');
    if (!g) return;
    g.font = '900 88px "Arial Black", Arial, sans-serif';
    g.textBaseline = 'middle';
    const ev = text.startsWith('EV') ? 'EV' : '';
    const rest = text.slice(ev.length);
    const total = g.measureText(text).width;
    let px = (512 - total) / 2;
    if (ev) {
      g.fillStyle = '#1fd1b0';
      g.fillText(ev, px, 66);
      px += g.measureText(ev).width;
    }
    g.fillStyle = '#f2f6f8';
    g.fillText(rest, px, 66);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = this.mat(0xffffff, { map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = this.mesh(new THREE.PlaneGeometry(w, w / 4), m, x, y, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = false;
    this.parts.push({ obj: mesh, stage });
  }

  /**
   * EVCity EVHypar: electric hyper-GT SUV (not a jeep any more). Low and wide with a sloping fastback roof and a panoramic glass roof, a full-width
   * teal LED nose signature and slim blade headlamps, closed EV nose with a splitter, flared haunches, flush door handles, blade mirrors, a full-width
   * red tail light bar, an active ducktail spoiler and a finned rear diffuser. Deep green metallic paint, teal accents, bright aero alloys.
   */
  private evhypar(): void {
    const spec = this.spec;
    const paint = this.carPaint(spec.look.body);
    const carbon = this.pbr(spec.look.accent, { metalness: 0.4, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
    const rubber = this.pbr(0x101214, { roughness: 0.85, metalness: 0 });
    const glass = this.carGlass();
    const roofGlass = this.pbr(0x070d14, { metalness: 0.2, roughness: 0.03, transparent: true, opacity: 0.8, envMapIntensity: 1.8 });
    const dark = this.pbr(0x0b0d10, { roughness: 0.6, metalness: 0.1 });
    const interior = this.cabin(0x2a2e34);
    const chrome = this.chromeMat();
    const plate = this.mat(0xe9e6d8);
    const lamp = this.pbr(0xeef5ff, { emissive: 0xaecdff, emissiveIntensity: 0.7, roughness: 0.04, metalness: 0 });
    const redBar = this.mat(0xe01010, { emissive: 0xa00000 });
    const teal = this.mat(EV_TEAL, { emissive: 0x12a98f });
    const H = (h: number) => this.gy + h;
    const side = (z: number) => sectionAt(EVH_SHELL, z).w; // body half width at z

    // ---- shell, glass, roof, panoramic roof glass, bonnet ----
    this.hollowLoft(EVH_SHELL, -1.6, 0.9, paint, 0, 0.1, [-0.1, 0.86]);
    this.loft(EVH_CABIN, glass, 4, this.root, this.gy, true);
    const roof: Section[] = [-1.5, -0.9, -0.1, 0.5, 0.95].map((z) => {
      const gl = sectionAt(EVH_CABIN, z);
      return { z, w: gl.w + 0.006, hb: gl.ht - 0.15, ht: gl.ht + 0.035, r: 0.12, rb: 0.01 };
    });
    this.loft(roof, paint, 3);
    this.box(0.98, 0.03, 1.1, roofGlass, 0, H(1.6), -0.45, 3); // panoramic glass roof
    const hood = [0.95, 1.35, 1.8, 2.2].map((z): Section => {
      const sct = sectionAt(EVH_SHELL, z);
      return { z, w: sct.w - 0.12, hb: sct.ht + 0.012 - 0.03, ht: sct.ht + 0.012, r: 0.03 };
    });
    this.loft(hood, paint, 3);
    const slope = Math.atan2(0.18, 0.55); // bonnet falls away to the nose
    for (const sx of [1, -1]) {
      const v = this.box(0.26, 0.008, 0.5, dark, sx * 0.3, H(0.972), 1.62, 3); // power-dome vents
      v.rotation.x = slope;
    }
    this.box(0.03, 0.008, 0.95, teal, 0, H(0.99), 1.5, 3).rotation.x = slope * 0.55; // centre line on the bonnet

    // ---- front: closed EV nose, splitter, LED signature, blade headlamps ----
    this.box(1.7, 0.03, 0.4, carbon, 0, H(0.165), 2.27, 1); // splitter
    this.box(0.6, 0.13, 0.012, dark, 0, H(0.36), 2.456, 1); // lower intake
    for (const sx of [1, -1]) this.box(0.2, 0.09, 0.012, dark, sx * 0.55, H(0.34), 2.4, 1).rotation.y = sx * 0.55; // corner air curtains
    const lead = Math.atan2(0.16, 0.28); // nose top surface falls away
    this.box(1.5, 0.016, 0.03, teal, 0, H(0.665), 2.31, 2).rotation.x = lead; // full-width LED strip over the nose
    for (const sx of [1, -1]) {
      const hl = this.box(0.5, 0.024, 0.17, lamp, sx * 0.56, H(sectionAt(EVH_SHELL, 2.2).ht + 0.016), 2.2, 2); // slim blade headlamp, sits on the nose
      hl.rotation.set(lead, -sx * 0.16, 0);
      const drl = this.box(0.48, 0.014, 0.024, teal, sx * 0.56, H(sectionAt(EVH_SHELL, 2.12).ht + 0.026), 2.12, 2); // DRL above it
      drl.rotation.set(lead, -sx * 0.16, 0);
    }
    this.logo('mark', true, 0.16, 0.16, 0, H(0.42), 2.463, 0, 2);

    // ---- sides: sills, door lines, flush handles, flared haunches, arches, blade mirrors ----
    const flareG = new THREE.TorusGeometry(0.52, 0.04, 8, 18, Math.PI);
    const archG = new THREE.CircleGeometry(0.5, 24, 0, Math.PI);
    this.geos.push(flareG, archG);
    for (const sx of [1, -1]) {
      this.box(0.05, 0.08, 2.1, carbon, sx * 0.99, H(0.25), -0.1, 0); // side skirt
      this.box(0.012, 0.014, 2.3, teal, sx * 1.0, H(0.33), -0.1, 0); // teal sill line
      for (const z of [0.9, -0.1, -1.12]) this.box(0.006, 0.56, 0.012, dark, sx * (side(z) + 0.004), H(0.6), z, 0); // door shut lines
      for (const z of [0.22, -0.8]) this.box(0.012, 0.025, 0.17, chrome, sx * (side(z) + 0.006), H(0.86), z, 0); // flush handles
      this.box(0.012, 0.016, 2.5, carbon, sx * (side(-0.1) + 0.006), H(0.98), -0.15, 3); // shoulder character line
      this.box(0.01, 0.2, 0.62, dark, sx * (side(-1.6) + 0.004), H(0.78), -1.6, 3); // rear haunch air scoop
      for (let k = 0; k < 4; k++) this.box(0.014, 0.012, 0.58, carbon, sx * (side(-1.6) + 0.008), H(0.72 + k * 0.048), -1.6, 3); // louvres
      this.box(0.02, 0.4, 0.1, dark, sx * 0.9, H(1.33), -0.1, 4); // blacked-out B pillar
      this.box(0.14, 0.07, 0.17, paint, sx * 1.06, H(1.1), 0.9, 3); // blade mirror
      this.box(0.13, 0.03, 0.05, dark, sx * 0.99, H(1.07), 0.92, 3);
      this.label('EVHypar', 0.62, sx * (side(-0.6) + 0.004), H(0.7), -0.6, sx * (Math.PI / 2), 0);
      for (const z of [1.5, -1.5]) {
        const fl = this.mesh(flareG, rubber, sx * (side(z) + 0.004), H(spec.wheelRadius), z);
        fl.rotation.y = Math.PI / 2;
        const arch = new THREE.Mesh(archG, dark);
        arch.position.set(sx * (side(z) + 0.003), H(spec.wheelRadius), z);
        arch.rotation.y = sx * (Math.PI / 2);
        this.root.add(arch);
      }
    }
    this.shapedDoor(EVH_SHELL, -0.1, 0.86, paint, chrome, dark, glass, EVH_CABIN); // driver's door (right-hand drive)

    // ---- rear: LED light bar, ducktail spoiler, diffuser, plate ----
    this.box(1.5, 0.045, 0.016, redBar, 0, H(0.92), -2.456, 2); // full-width tail light bar
    for (const sx of [1, -1]) this.box(0.1, 0.2, 0.016, redBar, sx * 0.67, H(0.82), -2.456, 2); // blade end lamps
    this.box(0.46, 0.1, 0.012, plate, 0, H(0.52), -2.458, 2);
    this.label('EVHYPAR', 0.7, 0, H(0.72), -2.458, Math.PI, 0);
    const duck = this.box(1.72, 0.04, 0.36, paint, 0, H(1.14), -2.24, 3); // active ducktail spoiler
    duck.rotation.x = 0.14;
    for (const sx of [1, -1]) this.box(0.04, 0.1, 0.1, carbon, sx * 0.5, H(1.1), -2.2, 3); // spoiler hinges
    this.box(1.2, 0.12, 0.14, carbon, 0, H(0.3), -2.4, 2); // diffuser
    for (let k = -3; k <= 3; k++) this.box(0.014, 0.12, 0.16, dark, k * 0.16, H(0.28), -2.42, 2); // diffuser fins
    const rr = this.box(0.9, 0.03, 0.15, carbon, 0, H(1.43), -1.52, 3); // roof-end spoiler
    rr.rotation.x = 0.1;

    // ---- interior seen through the glass ----
    this.box(1.7, 0.02, 2.5, interior, 0, H(0.3), -0.55, 4); // floor carpet
    this.buildCockpit(); // dash, live speedometer, steering wheel, sport seats, windscreen, wipers, mirror
  }

  /**
   * EVCity SUPRIM (one vehicle, three worlds). Silver low coupe with blue LED lines. Two folding wings lie along the rear deck and swing
   * out to the sides in flight mode; four VTOL thruster arms (ducted rotor + blue exhaust) slide out of the fenders. `setFlightPose` animates them.
   */
  private suprim(): void {
    const spec = this.spec;
    const paint = this.carPaint(spec.look.body);
    const carbon = this.pbr(spec.look.accent, { metalness: 0.4, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
    const dark = this.pbr(0x0b0d10, { roughness: 0.6, metalness: 0.1 });
    const glass = this.carGlass();
    const interior = this.cabin(0x23272c);
    const chrome = this.chromeMat();
    const plate = this.mat(0xe9e6d8);
    const lamp = this.pbr(0xeef5ff, { emissive: 0xaecdff, emissiveIntensity: 0.8, roughness: 0.04, metalness: 0 });
    const redBar = this.mat(0xe01010, { emissive: 0xa00000 });
    const BLUE = 0x2a9bff;
    const blue = this.mat(BLUE, { emissive: 0x1a6fe0 });
    const H = (h: number) => this.gy + h;
    const side = (z: number) => sectionAt(SUP_SHELL, z).w;

    // ---- shell, canopy, roof, bonnet ----
    this.hollowLoft(SUP_SHELL, -1.05, 0.75, paint, 0, 0.1, [-0.25, 0.72]);
    this.loft(SUP_CABIN, glass, 4, this.root, this.gy, true);
    const roof: Section[] = [-1.0, -0.5, 0.2, 0.27].map((z) => {
      const gl = sectionAt(SUP_CABIN, z);
      return { z, w: gl.w * 0.55, hb: gl.ht - 0.12, ht: gl.ht + 0.03, r: 0.1, rb: 0.01 };
    });
    this.loft(roof, carbon, 3);
    const slope = Math.atan2(0.3, 0.7);
    for (const sx of [1, -1]) this.box(0.24, 0.008, 0.6, dark, sx * 0.34, H(0.742), 1.5, 3).rotation.x = slope * 0.4; // bonnet vents
    this.box(0.03, 0.008, 1.0, blue, 0, H(0.76), 1.45, 3).rotation.x = slope * 0.35; // blue centre line

    // ---- front: splitter, intake, LED signature, blade headlamps ----
    this.box(1.7, 0.03, 0.4, carbon, 0, H(0.17), 2.25, 1);
    this.box(0.7, 0.1, 0.012, dark, 0, H(0.3), 2.402, 1);
    const lead = Math.atan2(0.14, 0.3);
    this.box(1.4, 0.016, 0.03, blue, 0, H(0.37), 2.33, 2).rotation.x = lead;
    for (const sx of [1, -1]) {
      const hl = this.box(0.48, 0.022, 0.16, lamp, sx * 0.5, H(0.43), 2.15, 2);
      hl.rotation.set(lead, -sx * 0.18, 0);
      const drl = this.box(0.46, 0.012, 0.022, blue, sx * 0.5, H(0.445), 2.06, 2);
      drl.rotation.set(lead, -sx * 0.18, 0);
    }
    this.logo('mark', true, 0.2, 0.2, 0, H(0.3), 2.409, 0, 2); // EVCity mark on the nose
    this.logoFlat('mark', false, 0.34, 0.34, 0, H(0.655) + 0.004, 1.72, -Math.PI / 2 + 0.33, 0, 3); // big EVCity mark on the bonnet

    // ---- sides: sills, blue lines, flared haunches, blade mirrors ----
    const flareG = new THREE.TorusGeometry(0.5, 0.04, 8, 18, Math.PI);
    const archG = new THREE.CircleGeometry(0.48, 24, 0, Math.PI);
    this.geos.push(flareG, archG);
    const rubber = this.pbr(0x101214, { roughness: 0.85, metalness: 0 });
    for (const sx of [1, -1]) {
      this.box(0.05, 0.07, 2.2, carbon, sx * 0.97, H(0.24), -0.1, 0);
      this.box(0.012, 0.016, 2.8, blue, sx * (side(0) + 0.006), H(0.36), -0.1, 0); // blue body line
      for (const z of [0.95, -0.15]) this.box(0.006, 0.45, 0.012, dark, sx * (side(z) + 0.004), H(0.52), z, 0); // door lines
      this.box(0.012, 0.025, 0.17, chrome, sx * (side(0.3) + 0.006), H(0.62), 0.3, 0); // flush handle
      this.box(0.13, 0.06, 0.16, paint, sx * 1.04, H(0.88), 0.85, 3); // blade mirror
      this.label('EVCity Suprim', 0.78, sx * (side(-0.9) + 0.004), H(0.55), -0.9, sx * (Math.PI / 2), 0);
      this.logo('wordmark', false, 0.6, 0.15, sx * (side(0.4) + 0.006), H(0.52), 0.4, sx * (Math.PI / 2), 0); // EVCity logo on the doors
      for (const z of [1.5, -1.5]) {
        const fl = this.mesh(flareG, rubber, sx * (side(z) + 0.004), H(spec.wheelRadius), z);
        fl.rotation.y = Math.PI / 2;
        const arch = new THREE.Mesh(archG, dark);
        arch.position.set(sx * (side(z) + 0.003), H(spec.wheelRadius), z);
        arch.rotation.y = sx * (Math.PI / 2);
        this.root.add(arch);
      }
    }
    this.shapedDoor(SUP_SHELL, -0.25, 0.72, paint, chrome, dark, glass, SUP_CABIN); // driver's door (right-hand drive)

    // ---- rear: light bar, ducktail, diffuser ----
    this.box(1.5, 0.04, 0.016, redBar, 0, H(0.8), -2.402, 2);
    this.box(0.46, 0.1, 0.012, plate, 0, H(0.5), -2.404, 2);
    this.label('SUPRIM', 0.62, 0, H(0.66), -2.404, Math.PI, 0);
    this.logo('mark', true, 0.22, 0.22, 0, H(0.9), -2.405, Math.PI, 2); // EVCity mark on the tail
    this.logoFlat('mark', false, 0.3, 0.3, 0, H(0.99) + 0.004, -1.9, -Math.PI / 2, Math.PI, 3); // EVCity mark on the rear deck
    this.box(1.6, 0.035, 0.34, paint, 0, H(1.0), -2.2, 3).rotation.x = 0.12;
    this.box(1.15, 0.1, 0.14, carbon, 0, H(0.3), -2.36, 2);
    for (let k = -3; k <= 3; k++) this.box(0.014, 0.1, 0.16, dark, k * 0.16, H(0.28), -2.38, 2);

    // ---- blue underglow (always on) ----
    const glowM = new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending });
    this.mats.push(glowM as unknown as AnyMat);
    const under = this.mesh(new THREE.PlaneGeometry(1.8, 4.4), glowM, 0, H(0.1), 0);
    under.rotation.x = -Math.PI / 2;
    under.castShadow = false;
    under.receiveShadow = false;

    // ---- interior seen through the canopy ----
    this.box(1.5, 0.02, 2.2, interior, 0, H(0.45), -0.3, 4);
    this.buildCockpit(); // dash, live speedometer, steering wheel, bucket seats, windscreen

    // ---- FOLDING WINGS: lie along the rear deck (closed), swing out sideways (open). Pivot on the shoulder behind the canopy ----
    const wingM = this.pbr(spec.look.body, { metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide });
    const span = 2.5;
    const shape = new THREE.Shape();
    // x = span (outwards), y = -chord (towards +Z in the end): leading edge at y = 0 is the rear edge... swept-back trapezoid
    shape.moveTo(0, 0);
    shape.lineTo(span, -0.22);
    shape.lineTo(span, -0.5);
    shape.lineTo(0, -0.78);
    shape.closePath();
    const wingG = new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: false });
    wingG.rotateX(-Math.PI / 2); // shape y -> -z... (x, z, -y): chord ends up on +Z
    this.geos.push(wingG);
    const tipG = new THREE.BoxGeometry(span * 0.96, 0.012, 0.025);
    this.geos.push(tipG);
    for (const sx of [1, -1]) {
      const g = new THREE.Group();
      g.position.set(sx * 0.8, H(0.98), -0.7);
      const m = new THREE.Mesh(wingG, wingM);
      m.scale.x = sx;
      m.castShadow = true;
      const tip = new THREE.Mesh(tipG, blue.clone());
      this.mats.push(tip.material as AnyMat);
      tip.position.set(sx * span * 0.5, 0.03, 0.78 * 0.5);
      g.add(m, tip);
      this.root.add(g);
      this.wingG.push({ g, sx });
      g.rotation.y = sx * (Math.PI / 2); // folded
    }

    // ---- VTOL THRUSTER ARMS: slide out of the four corners ----
    const armM = this.pbr(0x8e97a2, { metalness: 0.8, roughness: 0.35 });
    const ringG = new THREE.TorusGeometry(0.52, 0.045, 8, 28);
    const bladeG = new THREE.BoxGeometry(1.0, 0.012, 0.09);
    const discG = new THREE.CircleGeometry(0.5, 28);
    const hubG2 = new THREE.CylinderGeometry(0.09, 0.09, 0.1, 12);
    const glowG = new THREE.ConeGeometry(0.4, 1.6, 14, 1, true);
    glowG.translate(0, -0.8, 0); // apex at the pod, opening downwards
    this.geos.push(ringG, bladeG, discG, hubG2, glowG);
    const barG = new THREE.BoxGeometry(1, 0.07, 0.1);
    this.geos.push(barG);
    const L = 1.15;
    for (const sx of [1, -1]) {
      for (const z of [1.55, -1.55]) {
        const g = new THREE.Group();
        g.position.set(sx * 0.8, H(z > 0 ? 0.78 : 0.74), z); // arm root on the body; the pod rises above wheel / body height when it deploys
        const bar = new THREE.Mesh(barG, armM);
        bar.castShadow = true;
        const pod = new THREE.Group();
        const ring = new THREE.Mesh(ringG, armM);
        ring.rotation.x = Math.PI / 2;
        const rotor = new THREE.Group();
        rotor.add(new THREE.Mesh(bladeG, carbon), new THREE.Mesh(hubG2, chrome));
        const b2 = new THREE.Mesh(bladeG, carbon);
        b2.rotation.y = Math.PI / 2;
        rotor.add(b2);
        rotor.position.y = 0.04;
        const discM = new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
        const disc = new THREE.Mesh(discG, discM);
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.045;
        const glowMat = new THREE.MeshBasicMaterial({ color: 0x57b8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
        const glow = new THREE.Mesh(glowG, glowMat);
        glow.position.y = -0.02;
        pod.add(ring, rotor); // no light cone / glow disc: the rotors are plain drone rotors
        void disc; void glow;
        this.mats.push(discM as unknown as AnyMat, glowMat as unknown as AnyMat);
        g.add(bar, pod);
        this.root.add(g);
        this.armG.push({ g, sx, bar, pod, rotor, disc, glow, glowM: glowMat, discM });
        pod.visible = false;
        bar.visible = false;
        void L;
      }
    }
    this.setFlightPose(0, 0, 0);
  }

  /** Suprim animation: `open` 0..1 = wings out + thruster arms extended, `thrust` 0..1 = rotors spinning, exhaust glowing. */
  setFlightPose(open: number, thrust: number, dt: number): void {
    if (!this.wingG.length) return;
    const e = open * open * (3 - 2 * open); // smooth
    // wings: completely hidden while folded (normal car look), swing out when deploying
    for (const w of this.wingG) {
      w.g.visible = e > 0.015;
      w.g.rotation.y = w.sx * (Math.PI / 2) * (1 - e);
    }
    // The two crossed blades look identical every 90 deg (1.57 rad): at 96 rad/s and 60 fps the step per frame is ~1.6 rad, so the
    // rotor looked frozen (wagon-wheel effect). The step per frame is capped well below 45 deg, so it always visibly turns forward.
    this.rotorAngle += Math.min(dt * (8 + thrust * 90), 0.5);
    const L = 1.15;
    const RISE = 0.5; // the drone pods end up this far above their arm roots (above the wheels / body line)
    for (const a of this.armG) {
      const ext = Math.max(0.001, e) * L;
      const rise = e * RISE;
      const vis = e > 0.02;
      const len = Math.hypot(ext, rise);
      a.bar.visible = vis;
      a.pod.visible = vis;
      a.bar.scale.x = len;
      a.bar.position.set((a.sx * ext) / 2, rise / 2, 0);
      a.bar.rotation.z = a.sx * Math.atan2(rise, ext);
      a.pod.position.set(a.sx * ext, rise, 0);
      a.pod.scale.setScalar(Math.max(0.01, e));
      a.rotor.rotation.y = this.rotorAngle * (a.sx > 0 ? 1 : -1);
      a.discM.opacity = 0;
      a.glowM.opacity = 0;
      a.glow.visible = false;
      a.disc.visible = false;
      a.rotor.visible = true;
    }
  }

  private evbike(): void {
    const body = this.carPaint(this.spec.look.body);
    const carbon = this.pbr(this.spec.look.accent, { metalness: 0.4, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
    const chrome = this.chromeMat();
    const teal = this.mat(EV_TEAL, { emissive: 0x12a98f });
    const lamp = this.pbr(0xeaffff, { emissive: 0x2ee6c8, emissiveIntensity: 0.8, roughness: 0.05, metalness: 0 });
    const tail = this.mat(0xe01010, { emissive: 0xa00000 });
    const glass = this.pbr(0x10202c, { metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.5, envMapIntensity: 1.5 });
    const wr = this.spec.wheelRadius; // wheel centre height above the ground
    // ---- real motorcycle underneath: trellis frame, inline-four engine, chain drive, exhaust, swing arm, shock ----
    const gy = this.gy;
    const W = this.spec.wheelbaseHalf; // front axle z; the rear axle is at -W
    const P = (x: number, h: number, z: number): number[] => [x, gy + h, z]; // [x, height above ground, z]
    const alu = this.pbr(0x8c939a, { metalness: 0.8, roughness: 0.35 });
    const engineM = this.pbr(0x3a3f45, { metalness: 0.6, roughness: 0.45 });
    const fin = this.pbr(0x23272b, { metalness: 0.5, roughness: 0.5 });
    const exhaustM = this.pbr(0xc4c8ce, { metalness: 0.85, roughness: 0.25 });
    const exhaustTip = this.pbr(0x1d1f22, { metalness: 0.6, roughness: 0.4 });
    const chainM = this.pbr(0x2a2d31, { metalness: 0.7, roughness: 0.4 });
    const black = this.mat(0x0e1012);
    const amber = this.mat(0xffa21a, { emissive: 0x553300 });
    const spring = this.mat(0xd02020);
    const dial = this.mat(0x9fffe9, { emissive: 0x27c9a6 });
    const pivotZ = -0.38;
    const pivotH = 0.5;
    // trellis frame: twin spars from the steering head to the swing-arm pivot, lower cradle, rear sub-frame, cross members
    this.tube(P(0, 0.92, 0.46), P(0, 0.76, 0.52), 0.036, alu, 0); // steering head tube (raked)
    for (const sx of [1, -1]) {
      this.tube(P(sx * 0.1, 0.86, 0.46), P(sx * 0.118, 0.64, -0.14), 0.026, alu, 0); // main spar (upper)
      this.tube(P(sx * 0.118, 0.64, -0.14), P(sx * 0.125, pivotH + 0.04, pivotZ + 0.02), 0.028, alu, 0); // spar down to the pivot
      this.tube(P(sx * 0.1, 0.78, 0.44), P(sx * 0.115, 0.5, 0.0), 0.014, alu, 0); // trellis diagonal
      this.tube(P(sx * 0.11, 0.5, 0.32), P(sx * 0.125, 0.36, -0.12), 0.02, alu, 0); // lower cradle
      this.tube(P(sx * 0.105, 0.66, -0.12), P(sx * 0.085, 0.74, -0.86), 0.017, alu, 0); // rear sub-frame (seat rail)
      this.tube(P(sx * 0.125, pivotH + 0.04, pivotZ), P(sx * 0.09, 0.72, -0.62), 0.013, alu, 0); // sub-frame brace
      this.boxG(0.012, 0.18, 0.1, alu, sx * 0.108, 0.47, 0.02, 0); // engine mount plate
    }
    this.tube(P(0.1, 0.66, -0.12), P(-0.1, 0.66, -0.12), 0.015, alu, 0); // cross member behind the tank
    this.tube(P(0.11, 0.5, 0.32), P(-0.11, 0.5, 0.32), 0.015, alu, 0); // front engine cross tube
    this.tube(P(0.125, pivotH, pivotZ), P(-0.125, pivotH, pivotZ), 0.022, alu, 0); // swing-arm pivot shaft
    // engine: crankcase + gearbox, four finned cylinders leaning forward, head cover, radiator, airbox
    this.boxG(0.21, 0.2, 0.36, engineM, 0, 0.42, -0.12, 3);
    for (let n = 0; n < 4; n++) {
      const cx = -0.078 + n * 0.052;
      this.boxG(0.048, 0.18, 0.12, engineM, cx, 0.58, 0.0, 3).rotation.x = -0.35;
      for (let f = 0; f < 3; f++) this.boxG(0.052, 0.008, 0.15, fin, cx, 0.52 + f * 0.04, 0.02 + f * 0.012, 3).rotation.x = -0.35;
    }
    this.boxG(0.22, 0.04, 0.13, fin, 0, 0.68, 0.07, 3).rotation.x = -0.35; // head cover
    this.boxG(0.2, 0.17, 0.04, alu, 0, 0.5, 0.22, 2); // radiator
    this.boxG(0.17, 0.09, 0.22, black, 0, 0.77, 0.12, 3); // airbox
    this.boxG(0.08, 0.1, 0.1, chrome, 0.118, 0.42, -0.12, 3); // clutch cover
    // swing arm with a cross brace, chain drive (left), rear caliper
    for (const sx of [1, -1]) this.tube(P(sx * 0.125, pivotH, pivotZ), P(sx * 0.12, wr, -W), 0.032, alu, 0);
    this.tube(P(0.123, 0.4, -0.55), P(-0.123, 0.4, -0.55), 0.02, alu, 0); // swing-arm brace
    const sprocketF = this.mesh(this.cyl(0.04, 0.012, 14), chainM, 0.14, gy + 0.38, -0.3, this.root);
    sprocketF.rotation.z = Math.PI / 2;
    const sprocketR = this.mesh(this.cyl(0.1, 0.012, 20), chainM, 0.105, gy + wr, -W, this.root);
    sprocketR.rotation.z = Math.PI / 2;
    this.tube([0.14, gy + 0.42, -0.3], [0.105, gy + wr + 0.1, -W], 0.006, chainM, 0); // upper chain run
    this.tube([0.14, gy + 0.34, -0.3], [0.105, gy + wr - 0.1, -W], 0.006, chainM, 0); // lower chain run
    this.boxG(0.04, 0.08, 0.07, black, -0.1, wr + 0.05, -W + 0.12, 0); // rear brake caliper
    // rear shock with a red spring
    this.tube(P(0, 0.74, -0.42), P(0, 0.42, pivotZ - 0.06), 0.022, chrome, 3);
    this.tube(P(0, 0.64, -0.41), P(0, 0.5, pivotZ - 0.05), 0.04, spring, 3);
    // exhaust: 4 headers -> collector under the belly -> silencer on the right, rising to the tail
    for (let n = 0; n < 4; n++) {
      const hx = -0.078 + n * 0.052;
      this.tube(P(hx, 0.57, 0.06), P(hx * 0.4, 0.32, 0.02), 0.012, exhaustM, 3);
    }
    this.tube(P(0, 0.32, 0.02), P(0.1, 0.28, -0.42), 0.034, exhaustM, 3);
    this.tube(P(0.1, 0.28, -0.42), P(0.18, 0.56, -1.0), 0.05, exhaustM, 3);
    this.mesh(this.cyl(0.042, 0.03, 14), exhaustTip, 0.18, gy + 0.56, -1.01, this.root).rotation.x = Math.PI / 2 - 0.55;
    // fuel cap, foot controls, side stand, indicators
    this.boxG(0.07, 0.008, 0.07, chrome, 0, 0.965, 0.22, 3);
    for (const sx of [1, -1]) {
      this.tube(P(sx * 0.12, 0.5, -0.32), P(sx * 0.19, 0.34, -0.22), 0.014, alu, 0); // foot-peg bracket
      this.tube(P(sx * 0.15, 0.34, -0.22), P(sx * 0.25, 0.34, -0.22), 0.013, chrome, 0);
      this.boxG(0.015, 0.03, 0.06, amber, sx * 0.19, 0.78, 0.42, 2); // indicator
    }
    this.tube(P(-0.18, 0.34, -0.22), P(-0.18, 0.34, -0.06), 0.01, chrome, 0); // gear shifter
    this.tube(P(0.22, 0.32, -0.3), P(0.22, 0.32, -0.5), 0.01, chrome, 0); // rear brake pedal
    this.tube(P(-0.14, 0.4, -0.32), P(-0.28, 0.07, -0.22), 0.011, black, 0); // side stand
    // ---- NEW BODYWORK (2026-12-07, Roktim: "sundor design kore motor cycle"): a sculpted superbike: smooth tank with knee cut-outs, full
    // side fairing that wraps the engine and ends in a belly pan, a sharp up-swept tail with a pillion cowl, two-tone paint, carbon trim ----
    const stripe = this.carPaint(0x0f6f63); // deep teal second colour
    this.loft(smoothSections([
      { z: -0.16, w: 0.1, hb: 0.7, ht: 0.86, r: 0.05 },
      { z: -0.02, w: 0.15, hb: 0.66, ht: 0.95, r: 0.07 },
      { z: 0.18, w: 0.175, hb: 0.64, ht: 1.0, r: 0.08 },
      { z: 0.4, w: 0.15, hb: 0.66, ht: 0.97, r: 0.07 },
      { z: 0.52, w: 0.1, hb: 0.72, ht: 0.92, r: 0.05 },
    ], 14), body, 2); // fuel tank
    this.loft(smoothSections([
      { z: -0.26, w: 0.1, hb: 0.5, ht: 0.66, r: 0.04 },
      { z: -0.06, w: 0.17, hb: 0.34, ht: 0.74, r: 0.07 },
      { z: 0.2, w: 0.2, hb: 0.3, ht: 0.8, r: 0.08 },
      { z: 0.42, w: 0.19, hb: 0.4, ht: 0.86, r: 0.07 },
      { z: 0.56, w: 0.17, hb: 0.6, ht: 0.9, r: 0.06 },
    ], 16), body, 2); // side fairing around the engine
    this.loft(smoothSections([
      { z: -0.22, w: 0.12, hb: 0.15, ht: 0.3, r: 0.05 },
      { z: 0.05, w: 0.17, hb: 0.13, ht: 0.3, r: 0.07 },
      { z: 0.36, w: 0.15, hb: 0.2, ht: 0.34, r: 0.06 },
    ], 10), carbon, 2); // belly pan
    this.loft(smoothSections([
      { z: -1.04, w: 0.035, hb: 0.86, ht: 0.92, r: 0.017 },
      { z: -0.86, w: 0.085, hb: 0.79, ht: 0.93, r: 0.04 },
      { z: -0.6, w: 0.12, hb: 0.72, ht: 0.9, r: 0.05 },
      { z: -0.34, w: 0.14, hb: 0.66, ht: 0.84, r: 0.06 },
      { z: -0.18, w: 0.13, hb: 0.66, ht: 0.8, r: 0.05 },
    ], 14), body, 3); // up-swept tail
    for (const sx of [1, -1]) {
      this.loft(smoothSections([
        { z: -0.98, w: 0.01, hb: 0.84, ht: 0.87, r: 0.004, cx: sx * 0.05 },
        { z: -0.7, w: 0.012, hb: 0.77, ht: 0.81, r: 0.005, cx: sx * 0.11 },
        { z: -0.4, w: 0.012, hb: 0.7, ht: 0.74, r: 0.005, cx: sx * 0.137 },
      ], 8), stripe, 3); // teal flash along the tail
      this.loft([
        { z: -0.05, w: 0.012, hb: 0.36, ht: 0.42, r: 0.005, cx: sx * 0.19 },
        { z: 0.25, w: 0.012, hb: 0.3, ht: 0.38, r: 0.005, cx: sx * 0.216 },
        { z: 0.42, w: 0.012, hb: 0.38, ht: 0.46, r: 0.005, cx: sx * 0.2 },
      ], stripe, 2); // teal flash along the lower fairing
      this.rbox(0.012, 0.1, 0.16, 0.01, carbon, sx * 0.214, 0.6, 0.28, 2); // side vent
    }
    this.rbox(0.25, 0.075, 0.46, 0.03, carbon, 0, 0.86, -0.3, 4); // rider's seat (rounded, stitched black)
    this.rbox(0.16, 0.06, 0.24, 0.025, carbon, 0, 0.93, -0.74, 4); // pillion seat
    this.rbox(0.2, 0.012, 0.05, 0.005, chrome, 0, 0.9, -0.1, 4); // tank-seat trim
    this.boxG(0.18, 0.025, 0.02, tail, 0, 0.78, -1.01, 3); // tail light bar
    for (const sx of [1, -1]) {
      this.logo('wordmark', false, 0.3, 0.075, sx * 0.205, this.gy + 0.66, 0.05, sx * (Math.PI / 2), 2); // on the fairing
    }
    // ---- fork, clip-on bars, nose fairing, screen, LED lamps, winglets, mirrors (all turn with the front wheel) ----
    this.frontFork = (g: THREE.Group) => {
      const y = (h: number) => h - wr; // height above ground -> local to the wheel centre
      for (const sx of [1, -1]) {
        this.mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 10), carbon, sx * 0.09, 0.44, 0, g); // upside-down fork: thick upper tube
        this.mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.34, 10), chrome, sx * 0.09, 0.15, 0, g); // slim lower tube
        this.mesh(new THREE.BoxGeometry(0.035, 0.09, 0.07), carbon, sx * 0.095, 0.09, -0.05, g); // brake caliper
        this.mesh(new THREE.BoxGeometry(0.24, 0.03, 0.03), carbon, sx * 0.18, y(0.82), -0.12, g); // clip-on bar
        this.mesh(new THREE.BoxGeometry(0.012, 0.06, 0.012), carbon, sx * 0.22, y(0.93), -0.1, g); // mirror stem
        this.mesh(new THREE.BoxGeometry(0.07, 0.04, 0.03), carbon, sx * 0.23, y(0.96), -0.1, g); // mirror
        const wing = this.mesh(new THREE.BoxGeometry(0.1, 0.01, 0.12), carbon, sx * 0.17, y(0.8), 0.14, g); // aero winglet
        wing.rotation.z = sx * 0.12;
        const hl = this.mesh(new THREE.BoxGeometry(0.075, 0.022, 0.06), lamp, sx * 0.06, y(0.89), 0.35, g); // slim LED headlamp (angry eye)
        hl.rotation.z = sx * 0.22;
        const drl = this.mesh(new THREE.BoxGeometry(0.06, 0.008, 0.03), teal, sx * 0.07, y(0.865), 0.355, g); // teal DRL under it
        drl.rotation.z = sx * 0.35;
      }
      this.mesh(new THREE.BoxGeometry(0.13, 0.03, 0.42), carbon, 0, y(0.7), 0.02, g); // front mudguard
      // smooth front fairing: wide at the tank, a sharp beak over the wheel; a tall tinted screen on top; a ram-air intake in the nose
      this.loft(smoothSections([
        { z: -0.2, w: 0.2, hb: 0.6, ht: 1.0, r: 0.08 },
        { z: -0.02, w: 0.2, hb: 0.64, ht: 1.0, r: 0.08 },
        { z: 0.16, w: 0.17, hb: 0.7, ht: 0.97, r: 0.07 },
        { z: 0.3, w: 0.12, hb: 0.76, ht: 0.93, r: 0.05 },
        { z: 0.4, w: 0.05, hb: 0.82, ht: 0.89, r: 0.022 },
      ], 14), body, 0, g, -wr);
      this.loft(smoothSections([
        { z: -0.16, w: 0.15, hb: 0.98, ht: 1.15, r: 0.06 },
        { z: -0.02, w: 0.145, hb: 0.97, ht: 1.08, r: 0.05 },
        { z: 0.12, w: 0.12, hb: 0.95, ht: 0.99, r: 0.015 },
      ], 8), glass, 0, g, -wr); // wind screen
      this.mesh(new THREE.BoxGeometry(0.05, 0.035, 0.03), black, 0, y(0.84), 0.39, g); // ram-air intake
      this.mesh(new THREE.BoxGeometry(0.1, 0.03, 0.006), dial, 0, y(0.97), -0.02, g).rotation.x = -0.5; // display frame
      this.addMini(g, 0.095, 0.05, 220, 150, 0, y(0.975), -0.034, -0.5); // live speedometer / power display
      this.logo('mark', false, 0.08, 0.08, 0, y(0.86), 0.458, 0, 0, g); // EVCity mark on the nose
      for (const sx of [1, -1]) this.logo('wordmark', false, 0.26, 0.065, sx * 0.152, y(0.87), 0.1, sx * (Math.PI / 2), 0, g);
    };
  }

  /** Dhaka cycle-rickshaw: bicycle front half, painted tin carriage with a folding hood, spoked wheels. */
  private rickshaw(): void {
    const body = this.mat(this.spec.look.body);
    const gold = this.mat(this.spec.look.accent);
    const dark = this.mat(0x1c1c1e);
    const steel = this.mat(0xb9bec4);
    const leather = this.mat(0x2a1d16);
    const cloth = this.mat(0xb8352a, { side: THREE.DoubleSide });
    const cushion = this.mat(0xc8402e);
    const teal = this.mat(EV_TEAL, { emissive: 0x0d6f5d });
    const lampM = this.mat(0xfff4c0, { emissive: 0x806a20 });
    const tailM = this.mat(0xd01818, { emissive: 0x4d0505 });
    const art = [0xe84a3a, 0xf2c230, 0x2fb36b, 0xf4f1e8, 0x7a3aa8].map((c) => this.mat(c));

    // ---- bicycle half: frame, crank, saddle ----
    this.utube([0, 0.97, 0.86], [0, 0.9, 0.3], 0.022, dark, 0); // top tube
    this.utube([0, 0.95, 0.84], [0, 0.4, 0.5], 0.026, dark, 0); // down tube
    this.utube([0, 0.4, 0.5], [0, 0.9, 0.3], 0.02, dark, 0); // seat tube
    this.utube([0, 0.4, 0.5], [0, 0.42, -0.6], 0.02, dark, 0); // main beam into the carriage
    this.ucyl(0.035, 0.035, 0.2, steel, 0, 0.4, 0.5, 'x', 4, this.root, 10); // bottom bracket
    this.ucyl(0.1, 0.1, 0.012, steel, 0.075, 0.4, 0.5, 'x', 4, this.root, 18); // chain ring
    this.rbox(0.012, 0.03, 1.1, 0.004, dark, 0.075, 0.41, -0.05, 4); // chain
    for (const [s, y] of [[1, 1], [-1, -1]] as const) {
      this.utube([s * 0.1, 0.4, 0.5], [s * 0.1, 0.4 + y * 0.17, 0.5 + 0.0], 0.012, steel, 4, this.root, 5);
      this.rbox(0.1, 0.02, 0.07, 0.008, dark, s * 0.14, 0.4 + y * 0.17, 0.5, 4); // pedals
    }
    this.utube([0, 0.9, 0.3], [0, 0.72, 0.32], 0.016, steel, 4); // seat post
    this.rbox(0.18, 0.06, 0.28, 0.025, leather, 0, 0.93, 0.36, 4); // saddle
    this.rbox(0.07, 0.07, 0.07, 0.02, dark, 0, 0.88, 0.4, 4);

    // ---- carriage: floor, tin seat, painted back panel, low sides, folding hood ----
    this.utube([0.3, 0.45, 0.4], [0.3, 0.45, -1.08], 0.018, dark, 0); // chassis rails
    this.utube([-0.3, 0.45, 0.4], [-0.3, 0.45, -1.08], 0.018, dark, 0);
    this.ucyl(0.02, 0.02, 1.08, steel, 0, 0.34, -0.55, 'x', 0, this.root, 8); // rear axle
    for (const s of [-1, 1]) this.rbox(0.03, 0.025, 0.55, 0.008, steel, s * 0.3, 0.4, -0.55, 1); // rear leaf springs
    this.utube([-0.34, 0.75, -0.12], [0.34, 0.75, -0.12], 0.01, steel, 3); // passenger grab bar
    this.utube([-0.4, 0.46, 0.2], [0.4, 0.46, 0.2], 0.012, steel, 2); // foot rest bar
    this.rbox(0.96, 0.04, 1.12, 0.015, gold, 0, 0.46, -0.52, 1); // floor
    this.rbox(0.9, 0.04, 0.2, 0.015, gold, 0, 0.5, 0.12, 2); // foot board
    this.rbox(0.78, 0.14, 0.52, 0.05, cushion, 0, 0.57, -0.55, 2); // seat cushion
    const back = this.rbox(0.8, 0.52, 0.09, 0.04, cushion, 0, 0.9, -0.82, 2); // padded back
    back.rotation.x = -0.14;
    this.rbox(0.92, 0.62, 0.04, 0.02, body, 0, 0.9, -0.97, 2); // tin back panel
    for (const [w, h, x, y] of [[0.92, 0.035, 0, 1.2], [0.92, 0.035, 0, 0.6], [0.035, 0.62, 0.455, 0.9], [0.035, 0.62, -0.455, 0.9]] as const) this.rbox(w, h, 0.05, 0.01, gold, x, y, -0.97, 2);
    for (let i = 0; i < 5; i++) {
      const d = this.ucyl(i === 2 ? 0.1 : 0.06, i === 2 ? 0.1 : 0.06, 0.012, art[i], -0.3 + i * 0.15, 0.9 + (i % 2 ? 0.14 : -0.14) * (i === 2 ? 0 : 1), -0.995, 'z', 2, this.root, 14);
      d.castShadow = false;
    }
    this.logo('wordmark', true, 0.42, 0.115, 0, this.gy + 0.74, -0.998, Math.PI, 2);
    for (const s of [-1, 1]) {
      this.rbox(0.04, 0.3, 0.98, 0.015, body, s * 0.47, 0.64, -0.5, 2);
      this.rbox(0.045, 0.03, 1.0, 0.01, gold, s * 0.47, 0.8, -0.5, 2);
      this.rbox(0.045, 0.03, 1.0, 0.01, teal, s * 0.47, 0.5, -0.5, 3);
      this.guard(0.4, 0.07, body, s * 0.52, 0.34, -0.55, 2); // rear mudguards
      this.utube([s * 0.5, 0.74, -0.18], [s * 0.5, 0.97, -0.18], 0.012, dark, 3); // hood struts
      this.utube([s * 0.5, 0.74, -0.9], [s * 0.5, 0.97, -0.9], 0.012, dark, 3);
    }
    // folding hood: canvas over three bows
    const hoodG = new THREE.CylinderGeometry(0.53, 0.53, 0.82, 16, 1, true, Math.PI / 2, Math.PI);
    hoodG.rotateX(Math.PI / 2);
    this.reg(this.mesh(hoodG, cloth, 0, this.gy + 0.97, -0.55), 3, this.root);
    for (const z of [-0.14, -0.55, -0.96]) {
      const bow = new THREE.TorusGeometry(0.53, 0.014, 5, 18, Math.PI);
      this.reg(this.mesh(bow, dark, 0, this.gy + 0.97, z), 3, this.root);
    }
    // lights, plate
    for (const s of [-1, 1]) this.rbox(0.06, 0.04, 0.03, 0.01, tailM, s * 0.38, 0.5, -1.1, 3);
    this.rbox(0.2, 0.1, 0.02, 0.008, this.mat(0xf1d34a), 0, 0.42, -1.1, 3);

    // ---- front fork, mudguard, handlebar, lamp (turns with the wheel; local y = height above the wheel centre) ----
    this.frontFork = (g: THREE.Group) => {
      for (const s of [-1, 1]) this.utube([s * 0.05, 0, 0], [s * 0.03, 0.6, -0.07], 0.014, dark, 4, g);
      this.ucyl(0.02, 0.02, 0.12, dark, 0, 0.62, -0.07, 'x', 4, g, 8); // crown
      this.utube([0, 0.62, -0.07], [0, 0.76, -0.14], 0.016, steel, 4, g); // stem
      this.ucyl(0.011, 0.011, 0.58, steel, 0, 0.77, -0.14, 'x', 4, g, 8); // bars
      for (const s of [-1, 1]) {
        this.utube([s * 0.29, 0.77, -0.14], [s * 0.31, 0.73, -0.27], 0.011, steel, 4, g, 6);
        this.ucyl(0.016, 0.016, 0.1, dark, s * 0.31, 0.73, -0.3, 'z', 4, g, 8);
        this.utube([s * 0.27, 0.78, -0.16], [s * 0.2, 0.78, -0.1], 0.006, dark, 4, g, 5);
      }
      const bell = this.mesh(new THREE.SphereGeometry(0.035, 10, 8), steel, 0.13, 0.82, -0.12, g);
      this.reg(bell, 4, g);
      this.addMini(g, 0.1, 0.05, 40, 5, 0, 0.84, -0.17, -0.7); // live speedometer on the stem
      this.guard(0.385, 0.075, body, 0, 0.0, 0, 4, g, Math.PI * 0.82); // front mudguard
      this.rbox(0.1, 0.07, 0.06, 0.025, lampM, 0, 0.55, 0.06, 4, g); // headlamp
      this.rbox(0.1, 0.012, 0.062, 0.004, teal, 0, 0.6, 0.06, 4, g);
    };
  }

  /** CNG auto-rickshaw (Bajaj style): green rounded cowl, black hood, wire-mesh side doors, handlebar steering, wheel-arch side panels. */
  private auto(): void {
    const green = this.mat(this.spec.look.body);
    const dgreen = this.mat(new THREE.Color(this.spec.look.body).multiplyScalar(0.72).getHex());
    const black = this.mat(0x1b1e22);
    const hood = this.mat(0x16181b);
    const chrome = this.mat(0xcfd5da);
    const teal = this.mat(EV_TEAL, { emissive: 0x0d6f5d });
    const glass = this.mat(0x1a2b38, { transparent: true, opacity: 0.4 });
    glass.userData.baseOpacity = 0.4;
    this.glassMats.push(glass);
    const lens = this.mat(0xfff4c0, { emissive: 0x806a20 });
    const amber = this.mat(0xffa21a, { emissive: 0x6a3d00 });
    const tail = this.mat(0xd01818, { emissive: 0x4d0505 });
    const seatM = this.mat(0x23272c);
    const plate = this.mat(0xf1d34a);
    const WZ = -0.8;

    // ---- shell: floor pan, side panels with wheel arches, front cowl, rear engine cover ----
    this.rbox(1.12, 0.1, 2.0, 0.03, black, 0, 0.4, -0.38, 0);
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? 0.57 : -0.71;
      const poly: [number, number][] = [[-1.28, 0.44], ...this.arch(WZ, 0.28, 0.4, 0.44), [0.42, 0.44], [0.42, 0.88], [-1.28, 0.88]];
      this.profile(poly, x0, x0 + 0.14, 0.02, green, 0);
    }
    this.uloft([
      { z: 0.28, w: 0.7, hb: 0.42, ht: 0.94, r: 0.12 },
      { z: 0.5, w: 0.72, hb: 0.44, ht: 1.02, r: 0.14 },
      { z: 0.9, w: 0.6, hb: 0.5, ht: 1.04, r: 0.2 },
      { z: 1.15, w: 0.44, hb: 0.62, ht: 0.98, r: 0.2 },
      { z: 1.38, w: 0.24, hb: 0.64, ht: 0.8, r: 0.14 },
    ], green, 0);
    this.rbox(1.34, 0.64, 0.44, 0.1, green, 0, 0.7, -1.2, 0); // rear engine cover
    this.rbox(1.26, 0.18, 0.1, 0.05, dgreen, 0, 0.5, -1.45, 2); // rear apron
    this.guard(0.33, 0.2, green, 0, 0.29, 1.15, 2); // front mudguard
    this.rbox(0.56, 0.05, 0.05, 0.02, chrome, 0, 0.62, 1.42, 1); // front bumper bar
    this.rbox(0.24, 0.14, 0.03, 0.02, black, 0, 0.78, 1.38, 3); // face plate
    this.ucyl(0.1, 0.1, 0.07, chrome, 0, 0.93, 1.34, 'z', 3, this.root, 16); // headlamp bezel
    this.ucyl(0.085, 0.085, 0.075, lens, 0, 0.93, 1.345, 'z', 3, this.root, 16);
    for (const s of [-1, 1]) {
      this.rbox(0.07, 0.07, 0.05, 0.02, amber, s * 0.34, 0.86, 1.08, 3); // indicators
      this.rbox(0.07, 0.1, 0.04, 0.02, tail, s * 0.58, 0.72, -1.43, 3);
      this.rbox(0.07, 0.07, 0.05, 0.02, amber, s * 0.7, 0.76, -1.34, 3);
    }
    this.rbox(0.34, 0.14, 0.02, 0.01, plate, 0, 0.44, -1.47, 3);
    this.logo('wordmark', true, 0.74, 0.2, 0.706, this.gy + 0.65, -0.35, Math.PI / 2, 2);
    this.logo('wordmark', true, 0.74, 0.2, -0.706, this.gy + 0.65, -0.35, -Math.PI / 2, 2);
    this.logo('mark', true, 0.2, 0.2, 0, this.gy + 0.7, -1.482, Math.PI, 2);
    for (const s of [-1, 1]) this.rbox(0.012, 0.035, 1.5, 0.005, teal, s * 0.713, 0.8, -0.45, 3);
    for (const s of [-1, 1]) this.rbox(0.14, 0.03, 1.0, 0.012, black, s * 0.68, 0.3, -0.1, 3); // step board

    // ---- canopy: black hood, posts, raked windscreen, rear window ----
    this.uloft([
      { z: -1.42, w: 0.6, hb: 1.55, ht: 1.66, r: 0.1 },
      { z: -1.25, w: 0.76, hb: 1.62, ht: 1.74, r: 0.14 },
      { z: -0.4, w: 0.8, hb: 1.66, ht: 1.79, r: 0.14 },
      { z: 0.15, w: 0.78, hb: 1.62, ht: 1.75, r: 0.14 },
      { z: 0.5, w: 0.72, hb: 1.5, ht: 1.64, r: 0.14 },
    ], hood, 3);
    for (const s of [-1, 1]) {
      this.utube([s * 0.7, 1.0, 0.62], [s * 0.67, 1.62, 0.32], 0.022, black, 4); // A posts
      this.utube([s * 0.68, 0.88, -1.3], [s * 0.68, 1.62, -1.3], 0.022, black, 4); // rear posts
      this.utube([s * 0.7, 1.5, 0.3], [s * 0.7, 1.5, -1.3], 0.014, black, 4); // door top rail
      this.utube([s * 0.7, 0.9, 0.3], [s * 0.7, 0.9, -1.3], 0.014, black, 4);
      // wire-mesh side doors
      const bars: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 14; i++) bars.push(new THREE.BoxGeometry(0.01, 0.6, 0.01).translate(s * 0.7, 1.2, 0.26 - i * 0.116));
      for (const y of [1.05, 1.2, 1.35]) bars.push(new THREE.BoxGeometry(0.008, 0.008, 1.52).translate(s * 0.7, y, -0.5));
      this.fuse(bars, black, 4);
    }
    const ws = this.rbox(1.32, 0.7, 0.03, 0.02, glass, 0, 1.33, 0.46, 4);
    ws.rotation.x = -0.46;
    this.rbox(1.2, 0.6, 0.03, 0.02, glass, 0, 1.2, -1.42, 4); // rear window
    const wiper = this.rbox(0.5, 0.012, 0.015, 0.005, black, 0.2, 1.1, 0.56, 4);
    wiper.rotation.z = 0.15;
    for (const s of [-1, 1]) {
      this.utube([s * 0.7, 1.14, 0.56], [s * 0.82, 1.2, 0.5], 0.01, black, 4); // mirrors
      this.ucyl(0.07, 0.07, 0.02, chrome, s * 0.85, 1.2, 0.5, 'z', 4, this.root, 12);
    }

    // ---- seats ----
    this.rbox(0.5, 0.12, 0.42, 0.04, seatM, 0, 0.55, 0.0, 4); // driver
    this.rbox(0.5, 0.42, 0.08, 0.03, seatM, 0, 0.82, -0.24, 4);
    this.rbox(1.18, 0.12, 0.52, 0.04, seatM, 0, 0.52, -0.85, 4); // rear bench
    this.rbox(1.18, 0.5, 0.09, 0.04, seatM, 0, 0.85, -1.12, 4);
    this.rbox(1.18, 0.07, 0.07, 0.02, chrome, 0, 1.12, -1.12, 4); // grab bar

    // ---- handlebar + fork (turns with the front wheel; local y = height above the wheel centre) ----
    this.frontFork = (g: THREE.Group) => {
      this.utube([0, 0, 0], [0, 0.78, -0.56], 0.03, chrome, 4, g);
      this.rbox(0.18, 0.1, 0.16, 0.03, black, 0, 0.8, -0.56, 4, g); // head cowl
      this.addMini(g, 0.17, 0.085, 80, 40, 0, 0.855, -0.6, -0.6); // live speedometer on the cowl
      this.ucyl(0.014, 0.014, 0.66, black, 0, 0.84, -0.56, 'x', 4, g, 8);
      for (const s of [-1, 1]) {
        this.ucyl(0.022, 0.022, 0.12, black, s * 0.33, 0.84, -0.56, 'x', 4, g, 8); // grips
        this.utube([s * 0.3, 0.84, -0.56], [s * 0.3, 0.88, -0.45], 0.008, black, 4, g, 5); // levers
      }
    };
  }

  /** EVCity electric city bus (like the one in the brand picture): pearl-white body, black glass, teal light strips, real wheel arches. */
  private bus(): void {
    const white = this.mat(this.spec.look.body); // pearl white by default (traffic buses get silver tints)
    const silver = this.mat(0xaab3b8);
    const dark = this.mat(0x12171b);
    const trim = this.mat(0x2b3238);
    const teal = this.mat(EV_TEAL, { emissive: 0x0d6f5d });
    // CLEAR GLASS (2026-12-07, Roktim: "bus er seat gula akhono dekha jai na"): light, see-through glass like the cars
    const glass = this.mat(0x8fa6b4, { transparent: true, opacity: 0.26, depthWrite: false });
    glass.userData.baseOpacity = 0.26;
    this.glassMats.push(glass);
    const lampW = this.mat(0xf2fbff, { emissive: 0xa9dcff });
    const tail = this.mat(0xd01818, { emissive: 0x4d0505 });
    const seatM = this.mat(0x15857a);
    const pole = this.mat(0xd2d9dd);
    const floorM = this.mat(0x30373d);
    const WZ = [3.5, -2.4]; // axles
    const W = 1.29;

    // ---- shell: lower body with real wheel arches, nose and tail caps, black glass band, roof ----
    const poly: [number, number][] = [[-4.85, 0.38], ...this.arch(WZ[1], 0.5, 0.68, 0.38), ...this.arch(WZ[0], 0.5, 0.68, 0.38), [4.85, 0.38], [4.85, 1.3], [-4.85, 1.3]];
    // HOLLOW BODY: two side walls (not one solid block whose top was a lid across the whole cabin at the window line)
    this.profile(poly, -W, -W + 0.07, 0.02, white, 0);
    this.profile(poly, W - 0.07, W, 0.02, white, 0);
    this.uloft([
      { z: 4.8, w: W, hb: 0.38, ht: 1.3, r: 0.06, rb: 0.08 },
      { z: 5.15, w: 1.26, hb: 0.42, ht: 1.24, r: 0.1, rb: 0.12 },
      { z: 5.32, w: 1.12, hb: 0.52, ht: 1.14, r: 0.2, rb: 0.15 },
    ], white, 0);
    this.uloft([
      { z: -5.32, w: 1.12, hb: 0.52, ht: 1.3, r: 0.2, rb: 0.15 },
      { z: -5.2, w: 1.25, hb: 0.42, ht: 1.3, r: 0.12, rb: 0.12 },
      { z: -4.8, w: W, hb: 0.38, ht: 1.3, r: 0.06, rb: 0.08 },
    ], white, 0);
    // dark wheel wells + black rocker panel
    for (const z of WZ) for (const s of [-1, 1]) this.box(0.04, 1.05, 1.5, dark, s * 0.86, this.gy + 0.78, z, 0);
    for (const s of [-1, 1]) this.boxG(0.02, 0.17, 9.6, trim, s * (W + 0.006), 0.47, 0, 2);
    this.loft([
      { z: -5.22, w: 1.18, hb: 1.3, ht: 2.34, r: 0.2, rb: 0 },
      { z: -4.95, w: 1.27, hb: 1.3, ht: 2.52, r: 0.12, rb: 0 },
      { z: -4.5, w: 1.275, hb: 1.3, ht: 2.55, r: 0.05, rb: 0 },
      { z: 4.4, w: 1.275, hb: 1.3, ht: 2.55, r: 0.05, rb: 0 },
      { z: 4.95, w: 1.26, hb: 1.3, ht: 2.5, r: 0.1, rb: 0 },
      { z: 5.23, w: 1.15, hb: 1.3, ht: 1.88, r: 0.12, rb: 0 },
    ], glass, 4, this.root, this.gy, true); // open bottom: no glass sheet across the cabin
    this.uloft([
      { z: -5.25, w: 1.12, hb: 2.4, ht: 2.92, r: 0.2, rb: 0.05 },
      { z: -4.8, w: 1.27, hb: 2.48, ht: 3.05, r: 0.28, rb: 0.04 },
      { z: 4.2, w: 1.27, hb: 2.48, ht: 3.05, r: 0.28, rb: 0.04 },
      { z: 4.95, w: 1.25, hb: 2.44, ht: 2.98, r: 0.26, rb: 0.05 },
      { z: 5.18, w: 1.17, hb: 2.4, ht: 2.74, r: 0.14, rb: 0.05 },
      { z: 5.28, w: 1.05, hb: 2.4, ht: 2.62, r: 0.1, rb: 0.05 },
    ], white, 3);
    // roof pod (air-conditioning) with louvres
    this.uloft([
      { z: -3.7, w: 0.6, hb: 3.0, ht: 3.17, r: 0.1 },
      { z: -3.4, w: 0.86, hb: 3.0, ht: 3.3, r: 0.16 },
      { z: 1.4, w: 0.86, hb: 3.0, ht: 3.3, r: 0.16 },
      { z: 1.75, w: 0.6, hb: 3.0, ht: 3.17, r: 0.1 },
    ], silver, 3);
    const lou: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) lou.push(new THREE.BoxGeometry(1.2, 0.012, 0.07).translate(0, 3.305, -3.0 + i * 0.52));
    this.fuse(lou, trim, 3);
    this.rbox(1.6, 0.025, 0.05, 0.01, teal, 0, 2.985, 4.3, 3);

    // ---- side detailing: pillars, teal belt line, passenger doors ----
    const pil: THREE.BufferGeometry[] = [];
    for (const z of [-4.5, -3.3, -2.1, -0.95, 0.35, 1.5, 2.45, 3.85, 4.7]) for (const s of [-1, 1]) pil.push(new THREE.BoxGeometry(0.05, 1.28, 0.1).translate(s * (W + 0.0), 1.94, z));
    this.fuse(pil, white, 4);
    for (const s of [-1, 1]) this.rbox(0.012, 0.045, 9.7, 0.005, teal, s * (W + 0.008), 1.22, 0, 2);
    for (const zc of [3.15, -0.3]) {
      this.rbox(0.03, 2.02, 1.28, 0.02, glass, W + 0.012, 1.46, zc, 3); // door glass (see-through)
      this.rbox(0.04, 2.0, 0.025, 0.004, silver, W + 0.02, 1.46, zc, 3); // meeting stile
      this.rbox(0.04, 0.05, 1.3, 0.004, teal, W + 0.02, 2.5, zc, 3);
    }
    this.addDoor(W, 4.9, 1.2, 0.6, 1.05, 0.06, white, silver, dark, { m: glass, h: 0.85 }); // driver's cab door (right side)

    // ---- nose: black face, teal LED eyebrows, EVCity board ----
    this.rbox(1.95, 0.56, 0.05, 0.03, dark, 0, 0.88, 5.325, 1);
    this.rbox(0.9, 0.12, 0.04, 0.02, trim, 0, 0.66, 5.345, 1); // grille
    for (const s of [-1, 1]) {
      this.rbox(0.62, 0.05, 0.04, 0.02, teal, s * 0.66, 1.08, 5.35, 2);
      this.rbox(0.28, 0.1, 0.04, 0.03, lampW, s * 0.82, 0.9, 5.35, 2);
      this.rbox(0.18, 0.06, 0.03, 0.02, lampW, s * 0.5, 0.9, 5.35, 2);
    }
    this.rbox(2.12, 0.2, 0.12, 0.06, trim, 0, 0.56, 5.28, 1); // bumper
    this.rbox(1.78, 0.3, 0.05, 0.03, dark, 0, 2.5, 5.285, 3); // destination board
    this.logo('wordmark', true, 1.2, 0.33, 0, this.gy + 2.5, 5.315, 0, 3);
    this.logo('mark', true, 0.34, 0.34, 0, this.gy + 0.9, 5.352, 0, 2);
    for (const s of [-1, 1]) {
      this.rbox(0.05, 0.38, 0.2, 0.02, dark, s * 1.47, 2.1, 5.0, 3); // mirrors
      this.rbox(0.22, 0.03, 0.03, 0.01, dark, s * 1.37, 2.1, 5.02, 3);
    }
    // wipers
    for (const s of [-1, 1]) {
      const wp = this.rbox(0.62, 0.014, 0.02, 0.005, dark, s * 0.4, 1.5, 5.215, 4);
      wp.rotation.z = s * 0.12;
    }

    // ---- tail ----
    this.rbox(1.95, 0.5, 0.05, 0.03, dark, 0, 0.9, -5.325, 2);
    for (const s of [-1, 1]) {
      this.rbox(0.1, 0.78, 0.04, 0.03, tail, s * 1.02, 1.0, -5.345, 2);
      this.rbox(0.36, 0.05, 0.04, 0.02, teal, s * 0.55, 0.64, -5.35, 2);
    }
    this.rbox(2.12, 0.2, 0.12, 0.06, trim, 0, 0.56, -5.28, 2);
    this.logo('wordmark', true, 1.0, 0.275, 0, this.gy + 0.92, -5.356, Math.PI, 2);
    // big side wordmarks
    this.logo('wordmark', false, 2.5, 0.69, W + 0.012, this.gy + 0.84, -3.2, Math.PI / 2, 1);
    this.logo('wordmark', false, 2.5, 0.69, -(W + 0.012), this.gy + 0.84, -0.1, -Math.PI / 2, 1);
    this.logo('mark', false, 0.5, 0.5, W + 0.012, this.gy + 0.86, 1.95, Math.PI / 2, 1);
    this.logo('mark', false, 0.5, 0.5, -(W + 0.012), this.gy + 0.86, 2.6, -Math.PI / 2, 1);

    // ---- interior: floor, seats (teal), poles, driver cab ----
    this.rbox(2.4, 0.05, 9.7, 0.01, floorM, 0, 0.9, 0, 4);
    const seats = [...(this.spec.seats ?? []), this.spec.seat];
    for (const st of seats) {
      const isDriver = st === this.spec.seat;
      const sy = st.y - this.gy; // hips height above the ground
      this.rbox(0.46, 0.34, 0.4, 0.04, trim, st.x, sy - 0.38, st.z, 4); // pedestal
      if (isDriver) continue; // the driver's seat comes from the cockpit (shaped seat, belt)
      this.rbox(0.5, 0.12, 0.5, 0.04, seatM, st.x, sy - 0.1, st.z, 4); // cushion
      this.rbox(0.5, 0.58, 0.1, 0.04, seatM, st.x, sy + 0.2, st.z - 0.27, 4); // back
      this.rbox(0.32, 0.14, 0.08, 0.03, seatM, st.x, sy + 0.55, st.z - 0.27, 4); // headrest
    }
    for (const [x, z] of [[0.95, 2.45], [0.95, 3.85], [0.95, 0.35], [0.95, -0.95], [-0.4, 4.4]] as const) this.ucyl(0.022, 0.022, 1.55, pole, x, 1.68, z, 'y', 4, this.root, 8);
    this.ucyl(0.02, 0.02, 9.2, pole, 0.55, 2.42, 0, 'z', 4, this.root, 8);
    this.ucyl(0.02, 0.02, 9.2, pole, -0.55, 2.42, 0, 'z', 4, this.root, 8);
    this.buildCockpit(true); // dash, live speedometer, steering wheel, driver's seat, windscreen, wipers, ceiling
    for (const s of [-1, 1]) {
      this.utube([s * 1.3, 2.0, 5.05], [s * 1.6, 2.1, 5.0], 0.02, dark, 3); // big mirror arm
      this.rbox(0.1, 0.42, 0.14, 0.02, dark, s * 1.64, 2.1, 4.98, 3); // mirror head
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.19), busSign()); // lit destination board over the windscreen
    sign.position.set(0, this.gy + 2.52, 5.292);
    this.root.add(sign);
    this.parts.push({ obj: sign, stage: 3 });

    // ---- real bus underneath: chassis frame, axles, rear diesel engine, drive shaft, exhaust, tanks, air suspension ----
    const steel = this.pbr(0x3b4046, { metalness: 0.7, roughness: 0.5 });
    const engineM = this.pbr(0x30363b, { metalness: 0.6, roughness: 0.45 });
    const tankM = this.pbr(0xb9bfc4, { metalness: 0.8, roughness: 0.35 });
    const bag = this.mat(0x15171a);
    for (const x of [-0.55, 0.55]) this.utube([x, 0.28, -4.7], [x, 0.28, 4.6], 0.07, steel, 0); // two chassis rails
    for (const z of [-4.4, -3.2, -1.2, 0.2, 1.6, 2.8, 4.4]) this.utube([-0.55, 0.28, z], [0.55, 0.28, z], 0.045, steel, 0); // cross members
    for (const z of WZ) {
      this.ucyl(0.07, 0.07, 2.1, steel, 0, 0.5, z, 'x', 0, this.root, 10); // axle beam
      for (const x of [-0.8, 0.8]) this.ucyl(0.14, 0.14, 0.26, bag, x, 0.42, z + (z > 0 ? -0.2 : 0.2), 'y', 0, this.root, 12); // air spring bag
    }
    this.mesh(new THREE.SphereGeometry(0.2, 12, 10), steel, 0, this.gy + 0.5, WZ[1], this.root); // differential
    this.ucyl(0.045, 0.045, 1.5, steel, 0, 0.5, WZ[1] - 0.95, 'z', 0, this.root, 8); // propeller shaft
    this.rbox(0.9, 0.5, 1.5, 0.05, engineM, 0, 0.62, -4.0, 1); // rear diesel engine
    for (const k of [0, 1, 2, 3, 4, 5]) this.rbox(0.1, 0.22, 0.2, 0.02, engineM, -0.36 + k * 0.144, 0.97, -4.0, 1); // six cylinder heads
    this.rbox(1.0, 0.5, 0.06, 0.02, tankM, 0, 0.7, -4.8, 1); // radiator at the tail
    this.ucyl(0.07, 0.07, 1.6, tankM, 0.75, 0.2, -3.9, 'z', 1, this.root, 10); // exhaust pipe (right side)
    this.ucyl(0.1, 0.1, 0.24, tankM, 0.75, 0.22, -4.72, 'z', 1, this.root, 10); // silencer tip
    this.ucyl(0.22, 0.22, 1.8, tankM, 0.85, 0.34, 1.0, 'z', 1, this.root, 14); // diesel fuel tank (right side, visible below the body)
    this.rbox(0.5, 0.26, 0.4, 0.03, steel, -0.85, 0.3, 1.4, 1); // battery box (left side)
    this.ucyl(0.13, 0.13, 0.7, tankM, -0.85, 0.3, 0.2, 'z', 1, this.root, 12); // compressed-air tank
    this.rbox(0.5, 0.16, 0.3, 0.03, steel, 0, 0.28, 3.4, 1); // steering box / front axle gear

    // ---- driver cab: steering column, pedals, gear lever, hand brake, gauges, inside mirror ----
    this.rbox(0.14, 0.04, 0.1, 0.01, dark, -0.5, 0.96, 4.4, 4); // brake pedal
    this.rbox(0.07, 0.04, 0.15, 0.01, dark, -0.74, 0.96, 4.4, 4); // accelerator
    this.utube([-0.2, 0.98, 4.3], [-0.2, 1.3, 4.25], 0.015, pole, 4); // gear lever
    this.ucyl(0.03, 0.03, 0.05, dark, -0.2, 1.33, 4.25, 'y', 4, this.root, 8);
    this.utube([-0.12, 0.98, 4.1], [-0.12, 1.22, 4.2], 0.012, pole, 4); // hand brake
    this.rbox(0.3, 0.1, 0.02, 0.01, dark, 0, 2.3, 5.15, 4); // inside mirror
    this.rbox(0.02, 1.0, 0.7, 0.01, glass, -0.28, 1.65, 3.85, 4); // driver safety screen
    // ---- passenger area: more seats (bench at the back), overhead lights, stop buttons, grab straps, fare box, door steps ----
    const sh0 = (this.spec.seats?.[0]?.y ?? this.spec.seat.y) - this.gy;
    for (const [sx0, sz] of [[-0.62, -1.8], [-0.62, 2.8]] as const) {
      this.rbox(0.46, 0.34, 0.4, 0.04, trim, sx0, sh0 - 0.38, sz, 4);
      this.rbox(0.5, 0.12, 0.5, 0.04, seatM, sx0, sh0 - 0.1, sz, 4);
      this.rbox(0.5, 0.58, 0.1, 0.04, seatM, sx0, sh0 + 0.2, sz - 0.27, 4);
    }
    this.rbox(1.9, 0.12, 0.5, 0.04, seatM, 0, sh0 - 0.1, -4.45, 4); // rear bench cushion
    this.rbox(1.9, 0.58, 0.1, 0.04, seatM, 0, sh0 + 0.2, -4.75, 4); // rear bench back
    for (const x of [-0.3, 0.3]) this.rbox(0.1, 0.02, 8.4, 0.01, lampW, x, 2.46, 0, 4); // ceiling light strips
    for (const z of [3.85, 2.45, 0.35, -0.95]) this.rbox(0.05, 0.08, 0.03, 0.01, tail, 0.915, 1.6, z, 4); // red stop buttons on the poles
    for (const z of [2.4, 1.3, 0.2, -1.0, -2.2]) for (const x of [-0.55, 0.55]) this.utube([x, 2.42, z], [x, 2.08, z], 0.008, dark, 4, this.root, 5); // grab straps
    this.rbox(0.25, 0.34, 0.25, 0.03, trim, 0.55, 1.2, 4.38, 4); // fare box
    for (const zc of [3.15, -0.3]) this.rbox(0.06, 0.02, 1.1, 0.005, this.mat(0xe8c23a), W - 0.05, 0.93, zc, 4); // yellow step edge at the doors
  }

  /** Outline of a track loop (rear sprocket + front idler) as [z, height] points, `inset` metres inside the outer surface. */
  private trackLoop(inset: number, n = 14): [number, number][] {
    const r = { z: -3.0, y: 0.62, R: 0.6 - inset };
    const f = { z: 3.05, y: 0.55, R: 0.53 - inset };
    const pts: [number, number][] = [];
    pts.push([r.z, r.y - r.R]); // bottom, rear
    pts.push([f.z, f.y - f.R]); // bottom, front
    for (let i = 1; i < n; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / n;
      pts.push([f.z + f.R * Math.cos(a), f.y + f.R * Math.sin(a)]); // front idler, round the nose
    }
    pts.push([f.z, f.y + f.R]);
    pts.push([r.z, r.y + r.R]);
    for (let i = 1; i < n; i++) {
      const a = Math.PI / 2 + (Math.PI * i) / n;
      pts.push([r.z + r.R * Math.cos(a), r.y + r.R * Math.sin(a)]); // rear sprocket
    }
    return pts;
  }

  /** Main battle tank: wedge hull, tracks with tread, angular turret, smoothbore gun, hatches and stowage. */
  private tank(): void {
    const spec = this.spec;
    const body = this.mat(spec.look.body);
    const dark = this.mat(spec.look.accent);
    const track = this.mat(0x1d1e1a);
    const tread = this.mat(0x2b2c26);
    const metal = this.mat(0x30332a);
    const steel = this.mat(0x4a4d44);
    const olive2 = this.mat(0x4a5230);
    const glassM = this.mat(0x1d2a2f);
    const teal = this.mat(EV_TEAL, { emissive: 0x0d6f5d });
    const lampM = this.mat(0xfff4c0, { emissive: 0x806a20 });
    const tailM = this.mat(0xd01818, { emissive: 0x4d0505 });

    // ---- hull: wedge nose, flat deck, rear plate ----
    this.uloft([
      { z: -3.55, w: 1.15, hb: 0.5, ht: 1.02, r: 0.06, rb: 0.06 },
      { z: -3.4, w: 1.28, hb: 0.42, ht: 1.14, r: 0.08, rb: 0.06 },
      { z: -2.6, w: 1.3, hb: 0.38, ht: 1.2, r: 0.08, rb: 0.06 },
      { z: 1.9, w: 1.3, hb: 0.38, ht: 1.2, r: 0.08, rb: 0.06 },
      { z: 2.4, w: 1.28, hb: 0.4, ht: 1.12, r: 0.08, rb: 0.06 },
      { z: 3.2, w: 1.15, hb: 0.5, ht: 0.86, r: 0.08, rb: 0.06 },
      { z: 3.55, w: 0.98, hb: 0.55, ht: 0.72, r: 0.08, rb: 0.06 },
    ], body, 0);

    // ---- tracks: rubber loop (hollow, the wheels show through), tread bars, sprocket, idler, return rollers ----
    const outer = this.trackLoop(0);
    const inner = this.trackLoop(0.07);
    for (const s of [-1, 1]) {
      const cx = s * 1.55;
      this.profile(outer, cx - 0.25, cx + 0.25, 0, track, 0, inner);
      // tread bars along the outer surface
      const bars: THREE.BufferGeometry[] = [];
      let carry = 0;
      for (let i = 0; i < outer.length; i++) {
        const a = outer[i];
        const b = outer[(i + 1) % outer.length];
        const dz = b[0] - a[0];
        const dy = b[1] - a[1];
        const len = Math.hypot(dz, dy);
        const ang = -Math.atan2(dy, dz);
        for (let d = carry; d < len; d += 0.2) {
          const g = new THREE.BoxGeometry(0.52, 0.035, 0.12);
          g.rotateX(ang);
          g.translate(cx, a[1] + (dy * d) / len, a[0] + (dz * d) / len);
          bars.push(g);
          carry = d + 0.2 - len;
        }
        if (carry < 0) carry = 0;
      }
      this.fuse(bars, tread, 0);
      // drive sprocket (rear) with teeth, idler (front), return rollers
      const sp: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.46, 0.46, 0.4, 16).rotateZ(Math.PI / 2).translate(cx, 0.62, -3.0)];
      for (let k = 0; k < 12; k++) {
        const th = (k / 12) * Math.PI * 2;
        const t = new THREE.BoxGeometry(0.42, 0.13, 0.1);
        t.rotateX(th);
        t.translate(cx, 0.62 + Math.sin(th) * 0.5, -3.0 + Math.cos(th) * 0.5);
        sp.push(t);
      }
      this.fuse(sp, steel, 4);
      this.ucyl(0.46, 0.46, 0.4, steel, cx, 0.55, 3.05, 'x', 4, this.root, 16);
      this.ucyl(0.18, 0.18, 0.46, metal, cx, 0.55, 3.05, 'x', 4, this.root, 12);
      for (const z of [-1.7, -0.4, 0.9]) this.ucyl(0.12, 0.12, 0.4, steel, cx, 0.99, z, 'x', 4, this.root, 12);
      // fender, side skirts, mud flaps
      this.rbox(0.62, 0.045, 6.4, 0.02, body, s * 1.56, 1.28, 0, 3);
      for (const z of [-2.75, -1.65, -0.55, 0.55, 1.65, 2.75]) this.rbox(0.07, 0.42, 0.98, 0.025, olive2, s * 1.86, 1.05, z, 3);
      this.rbox(0.5, 0.3, 0.05, 0.015, dark, s * 1.56, 0.8, 3.52, 3);
    }

    // ---- hull details ----
    const lou: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) lou.push(new THREE.BoxGeometry(1.7, 0.03, 0.06).translate(0, 1.225, -3.2 + i * 0.16));
    this.fuse(lou, metal, 4);
    this.rbox(2.0, 0.025, 1.2, 0.01, steel, 0, 1.215, -2.25, 3);
    this.ucyl(0.36, 0.36, 0.13, metal, 0, 1.25, 0.9, 'y', 4, this.root, 18, true); // driver hatch ring
    for (const x of [-0.18, 0, 0.18]) this.rbox(0.1, 0.06, 0.05, 0.01, glassM, x, 1.3, 1.28, 4); // periscopes
    for (const s of [-1, 1]) {
      this.rbox(0.18, 0.14, 0.06, 0.03, lampM, s * 0.88, 0.74, 3.58, 3); // lamps
      this.rbox(0.12, 0.1, 0.05, 0.02, tailM, s * 0.95, 0.85, -3.58, 3);
      this.ucyl(0.04, 0.04, 0.24, steel, s * 0.9, 0.62, -3.5, 'x', 4, this.root, 8);
      this.rbox(0.08, 0.08, 0.1, 0.02, steel, s * 0.45, 0.62, 3.58, 4); // tow hooks
    }
    this.utube([-1.0, 1.15, 2.5], [1.0, 1.15, 2.5], 0.03, dark, 4); // tow cable
    this.utube([-1.0, 1.15, 2.5], [-1.0, 0.95, 3.1], 0.03, dark, 4);
    this.utube([1.0, 1.15, 2.5], [1.0, 0.95, 3.1], 0.03, dark, 4);
    this.rbox(0.5, 0.3, 0.3, 0.03, dark, -0.85, 0.82, -3.7, 4); // jerry can rack
    this.rbox(0.5, 0.3, 0.3, 0.03, dark, 0.0, 0.82, -3.7, 4);
    this.ucyl(0.07, 0.07, 1.0, metal, 0.85, 0.7, -3.72, 'x', 4, this.root, 8); // exhaust
    this.logo('badge', false, 0.5, 0.5, 0, this.gy + 0.82, -3.6, Math.PI, 2);
    for (const s of [-1, 1]) {
      this.logo('mark', true, 0.4, 0.4, s * 1.9, this.gy + 1.05, 0.55, s * Math.PI / 2, 3);
      this.rbox(0.02, 0.03, 6.2, 0.01, teal, s * 1.9, 0.86, 0, 3);
    }

    // ---- turret + cannon ----
    const T = spec.turret!;
    const tur = new THREE.Group();
    tur.position.set(0, T.y, T.z);
    this.uloft([
      { z: -2.25, w: 0.82, hb: 1.3, ht: 1.88, r: 0.06 },
      { z: -1.9, w: 1.0, hb: 1.28, ht: 2.0, r: 0.08 },
      { z: -1.2, w: 1.22, hb: 1.26, ht: 2.06, r: 0.1 },
      { z: 0.3, w: 1.26, hb: 1.26, ht: 2.06, r: 0.1 },
      { z: 0.85, w: 1.02, hb: 1.28, ht: 1.98, r: 0.08 },
      { z: 1.22, w: 0.62, hb: 1.4, ht: 1.9, r: 0.06 },
    ], body, 4, tur, tur.position);
    const ty = (h: number) => h - 1.55; // turret-local y from ground height
    this.ucyl(1.12, 1.12, 0.1, dark, 0, ty(1.25), 0.0, 'y', 4, tur, 24); // turret ring
    this.rbox(1.7, 0.04, 1.4, 0.02, olive2, 0, ty(2.07), -0.55, 4, tur); // roof plate
    // commander cupola + machine gun
    this.ucyl(0.27, 0.27, 0.15, dark, -0.5, ty(2.13), -0.6, 'y', 4, tur, 18);
    this.ucyl(0.2, 0.2, 0.05, steel, -0.5, ty(2.22), -0.6, 'y', 4, tur, 18);
    this.rbox(0.07, 0.08, 0.5, 0.02, metal, -0.5, ty(2.32), -0.35, 4, tur);
    for (const a of [0, 1, 2, 3, 4]) this.rbox(0.1, 0.06, 0.04, 0.01, glassM, -0.5 + Math.sin(a * 1.2) * 0.28, ty(2.17), -0.6 + Math.cos(a * 1.2) * 0.28, 4, tur);
    // loader hatch, sight, stowage, smoke launchers, antenna
    this.rbox(0.55, 0.05, 0.55, 0.02, dark, 0.5, ty(2.09), -0.8, 4, tur);
    this.rbox(0.28, 0.2, 0.2, 0.03, metal, 0.55, ty(2.13), 0.25, 4, tur); // gunner sight
    this.rbox(0.08, 0.1, 0.02, 0.01, glassM, 0.55, ty(2.14), 0.36, 4, tur);
    this.rbox(1.3, 0.44, 0.4, 0.04, olive2, 0, ty(1.62), -2.1, 4, tur); // rear bin
    for (const s of [-1, 1]) {
      const sm: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 4; k++) sm.push(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 8).rotateZ(s * 0.45).translate(s * 1.3, ty(1.85), 0.2 + k * 0.17));
      this.fuse(sm, metal, 4, tur);
    }
    this.utube([0.95, ty(2.0), -1.5], [0.8, ty(3.7), -1.9], 0.012, dark, 4, tur, 5);
    this.ucyl(0.05, 0.05, 0.08, dark, 0.95, ty(2.04), -1.5, 'y', 4, tur, 8);
    this.logo('mark', true, 0.4, 0.4, 1.262, ty(1.7), -0.5, Math.PI / 2, 4, tur);
    this.logo('mark', true, 0.4, 0.4, -1.262, ty(1.7), -0.5, -Math.PI / 2, 4, tur);

    const bar = new THREE.Group();
    bar.position.set(0, 0.32, 1.55);
    this.rbox(1.0, 0.62, 0.5, 0.07, metal, 0, 0, -0.1, 4, bar); // gun mantlet
    this.ucyl(0.19, 0.19, 0.32, steel, 0, 0, 0.2, 'z', 4, bar, 16); // gun shield
    const L = T.barrel;
    this.ucyl(0.075, 0.075, L - 0.4, dark, 0, 0, L / 2 + 0.1, 'z', 4, bar, 16); // barrel
    this.ucyl(0.095, 0.095, 1.7, steel, 0, 0, 1.4, 'z', 4, bar, 16); // thermal sleeve
    this.ucyl(0.125, 0.125, 0.5, steel, 0, 0, L * 0.68, 'z', 4, bar, 16); // fume extractor
    this.rbox(0.2, 0.2, 0.32, 0.04, metal, 0, 0, L - 0.1, 4, bar); // muzzle brake
    this.ucyl(0.05, 0.05, 0.02, this.mat(0x050505), 0, 0, L + 0.07, 'z', 4, bar, 10); // bore
    this.ucyl(0.03, 0.03, 0.8, dark, 0.34, -0.12, 0.45, 'z', 4, bar, 8); // coax MG
    const muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0, L + 0.2);
    bar.add(muzzle);
    tur.add(bar);
    this.root.add(tur);
    this.parts.push({ obj: tur, stage: 4 });
    this.turret = tur;
    // P view: the commander looks out over the turret roof (fixed to the hull, so the barrel and the target stay in front of the eyes;
    // the cannon follows the crosshair = the camera ray). From the hull seat the camera used to sit inside the gun shield.
    this.eyeOverride = new THREE.Vector3(0, this.gy + 2.6, -0.1);
    this.barrel = bar;
    this.muzzle = muzzle;
  }

  // ------------------------------------------------------------------ wheels
  /** Single front wheel of a bike / rickshaw / auto: fork + handlebars are added to its steering group. */
  /**
   * A hinged driver's door on the right-hand side (x < 0) over the body side at half width `S`, hinged at its front edge (z = `zHinge`),
   * `len` long, from `y0` to `y0 + h` above the ground. Behind it a dark doorway shows when it opens. Optional glass above the panel.
   */
  /**
   * REAL DOOR (2026-12-07): the driver's door is cut out of the body itself: its outer skin follows the curved body sections `t` between zb and zf
   * (the same shape as the wall around it), it carries its window glass up to the greenhouse line `cabin`, a handle and a dark inner trim panel,
   * and it swings open about a hinge at its FRONT edge (like a real car door). Use with hollowLoft(..., gap = [zb, zf]).
   */
  private shapedDoor(t: Section[], zb: number, zf: number, paint: THREE.Material, handle: THREE.Material, inner: THREE.Material, glassM?: THREE.Material, cabin?: Section[]): void {
    this.shapedDoorSide(-1, t, zb, zf, paint, handle, inner, glassM, cabin); // driver (right-hand drive)
    this.shapedDoorSide(1, t, zb, zf, paint, handle, inner, glassM, cabin); // passenger
  }

  private shapedDoorSide(sd: number, t: Section[], zb: number, zf: number, paint: THREE.Material, handle: THREE.Material, inner: THREE.Material, glassM?: THREE.Material, cabin?: Section[]): void {
    const th = 0.035;
    const f = sectionAt(t, zf);
    const hx = sd * f.w;
    const hinge = new THREE.Group();
    hinge.position.set(hx, 0, zf);
    const n = 6;
    const zs = Array.from({ length: n }, (_, i) => zb + ((zf - zb) * i) / (n - 1));
    const sec = zs.map((z) => sectionAt(t, z));
    const rel = (q: Section, w: number, cx: number, hb: number, ht: number, r: number): Section => ({ z: q.z - zf, w, cx: cx - hx, hb, ht, r, rb: Math.min(0.03, q.rb ?? q.r) });
    this.loft(sec.map((q) => rel(q, th, sd * (q.w - th), q.hb + 0.1, q.ht, Math.min(0.03, q.r))), paint, 0, hinge, this.gy); // outer skin
    this.loft(sec.map((q) => rel(q, 0.012, sd * (q.w - 2 * th - 0.012), q.hb + 0.14, q.ht - 0.05, 0.01)), inner, 0, hinge, this.gy); // inner trim
    if (glassM && cabin) {
      const g = zs.map((z) => ({ low: sectionAt(t, z), cab: sectionAt(cabin, z) }));
      this.loft(g.map(({ low, cab }) => rel(low, 0.008, sd * (cab.w - 0.03), low.ht, Math.max(low.ht + 0.05, cab.ht - cab.r * 0.6 - 0.03), 0.004)), glassM, 0, hinge, this.gy);
    }
    const mid = sectionAt(t, zf - (zf - zb) * 0.8);
    this.mesh(new THREE.BoxGeometry(0.014, 0.03, 0.14), handle, sd * (mid.w + 0.008) - hx, this.gy + mid.ht - 0.12, -(zf - zb) * 0.8, hinge); // outside handle
    this.mesh(new THREE.BoxGeometry(0.012, 0.025, 0.1), handle, sd * (mid.w - 2 * th - 0.03) - hx, this.gy + mid.ht - 0.1, -(zf - zb) * 0.75, hinge); // inside handle
    this.root.add(hinge);
    this.parts.push({ obj: hinge, stage: 2 });
    if (sd < 0) this.driverDoor = hinge;
    else this.passengerDoor = hinge;
  }

  private addDoor(S: number, zHinge: number, len: number, y0: number, h: number, thick: number, panel: THREE.Material, handle: THREE.Material, dark: THREE.Material, glass?: { m: THREE.Material; h: number }): void {
    const x = -(S + thick / 2 + 0.012);
    this.box(0.012, h, len, dark, -(S + 0.003), this.gy + y0 + h / 2, zHinge - len / 2, 0); // doorway
    const hinge = new THREE.Group();
    hinge.position.set(x, this.gy + y0 + h / 2, zHinge);
    this.mesh(new THREE.BoxGeometry(thick, h, len), panel, 0, 0, -len / 2, hinge);
    this.mesh(new THREE.BoxGeometry(0.014, 0.035, 0.16), handle, -(thick / 2 + 0.006), h * 0.22, -len * 0.8, hinge);
    if (glass) this.mesh(new THREE.BoxGeometry(thick * 0.5, glass.h, len * 0.92), glass.m, 0, h / 2 + glass.h / 2, -len / 2, hinge);
    this.root.add(hinge);
    this.parts.push({ obj: hinge, stage: 2 });
    this.driverDoor = hinge;
  }

  /** Door angle: 0 = shut, 1 = wide open (about 66 degrees). Ignored once the door has broken off. */
  setDoor(open: number, side = -1): void {
    const d = side < 0 ? this.driverDoor : this.passengerDoor;
    // right side: a positive yaw swings the rear edge out towards -X; the left (+X) door swings the other way
    if (d && d.parent === this.root) d.rotation.y = -side * open * 1.15;
  }

  /** EVCity logo decal (a flat plane a hair off the body). `rotY`: 0 = faces +Z (nose), PI = faces the tail, +-PI/2 = left / right side. */
  private logo(style: LogoStyle, dark: boolean, w: number, h: number, x: number, y: number, z: number, rotY: number, stage: ModelPart['stage'] = 0, parent: THREE.Object3D = this.root): void {
    const tex = makeLogoTexture(style, dark);
    if (!tex) return;
    const m = this.mat(0xffffff, { map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = this.mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, parent);
    mesh.rotation.y = rotY;
    mesh.castShadow = false;
    if (parent === this.root) this.parts.push({ obj: mesh, stage });
  }

  /** Logo lying on a (nearly) horizontal panel: rotX = -PI/2 puts it flat facing up, rotZ turns it about its own normal. */
  private logoFlat(style: LogoStyle, dark: boolean, w: number, h: number, x: number, y: number, z: number, rotX: number, rotZ: number, stage: ModelPart['stage'] = 0): void {
    const tex = makeLogoTexture(style, dark);
    if (!tex) return;
    const m = this.mat(0xffffff, { map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = this.mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, this.root);
    mesh.rotation.set(rotX, 0, rotZ);
    mesh.castShadow = false;
    this.parts.push({ obj: mesh, stage });
  }

  /** Builds the steering assembly into `g` (the steering group) - and, for a raked bike, `wheelFrame` (level axes, same origin). */
  private frontFork: ((g: THREE.Group, wheelFrame: THREE.Group) => void) | null = null;

  /** Farm tractor (EVCity Agro): long bonnet, open seat under a canopy, big rear mudguards, exhaust stack. Nose = +Z. */
  private tractor(): void {
    const spec = this.spec;
    const paint = this.carPaint(spec.look.body);
    const trim = this.pbr(spec.look.accent, { metalness: 0.1, roughness: 0.5 });
    const dark = this.pbr(0x23272b, { roughness: 0.6, metalness: 0.2 });
    const steel = this.pbr(0x8b9298, { metalness: 0.9, roughness: 0.35 });
    const seatM = this.mat(0x1c1c1c);
    const lamp = this.pbr(0xfff3c4, { emissive: 0xffe08a, emissiveIntensity: 0.7, roughness: 0.1, metalness: 0 });
    this.boxG(0.7, 0.55, 3.2, dark, 0, 0.9, -0.2); // chassis
    this.boxG(0.95, 0.8, 1.9, paint, 0, 1.15, 1.05, 3); // bonnet
    this.boxG(0.8, 0.55, 0.06, dark, 0, 1.0, 2.02, 1); // grille
    for (const sx of [-1, 1]) this.boxG(0.2, 0.15, 0.06, lamp, sx * 0.35, 1.3, 2.02, 4);
    this.boxG(1.6, 0.35, 0.7, dark, 0, 0.85, -1.3); // rear axle housing
    for (const sx of [-1, 1]) {
      this.boxG(0.55, 0.09, 1.45, paint, sx * 0.95, 1.28, -1.3, 3); // mudguard
      this.boxG(0.07, 0.35, 1.45, paint, sx * 1.2, 1.1, -1.3, 3);
    }
    this.boxG(0.5, 0.12, 0.5, seatM, 0, 1.42, -0.3); // seat
    this.boxG(0.5, 0.5, 0.1, seatM, 0, 1.72, -0.55);
    this.buildCockpit(); // steering wheel that turns, console with the live speedometer
    for (const sx of [-1, 1]) for (const sz of [-0.95, 0.35]) this.boxG(0.06, 1.2, 0.06, steel, sx * 0.65, 2.25, sz, 3); // canopy posts
    this.boxG(1.6, 0.07, 1.6, trim, 0, 2.88, -0.3, 3); // canopy
    this.mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.0, 8), steel, 0.3, this.gy + 1.95, 1.3); // exhaust stack
    this.boxG(1.0, 0.35, 0.3, dark, 0, 0.55, 2.15, 1); // front weight
    this.boxG(0.6, 0.22, 0.4, steel, 0, 0.55, -2.05, 2); // rear hitch
  }

  /** Combine harvester: red body, glass cab at the front, grain tank + unloading tube on top, feeder housing and a wide header with a reel. */
  private combine(): void {
    const spec = this.spec;
    const paint = this.carPaint(spec.look.body);
    const trim = this.pbr(spec.look.accent, { metalness: 0.1, roughness: 0.5 });
    const dark = this.pbr(0x2a2e33, { roughness: 0.6, metalness: 0.2 });
    const steel = this.pbr(0x8b9298, { metalness: 0.9, roughness: 0.35 });
    const glass = this.carGlass();
    const lamp = this.pbr(0xfff3c4, { emissive: 0xffe08a, emissiveIntensity: 0.7, roughness: 0.1, metalness: 0 });
    this.boxG(2.5, 1.5, 4.4, paint, 0, 1.75, -0.5); // threshing body
    this.boxG(2.3, 1.0, 2.6, paint, 0, 3.0, -1.1, 3); // grain tank
    this.boxG(0.3, 0.3, 2.8, trim, 0.95, 3.75, -1.2, 3); // unloading tube
    this.boxG(1.8, 1.4, 1.6, paint, 0, 3.0, 1.75, 3); // cab frame
    this.boxG(1.72, 1.0, 1.66, glass, 0, 3.1, 1.76, 4); // cab glass
    this.boxG(1.95, 0.08, 1.8, trim, 0, 3.75, 1.75, 3); // cab roof
    for (const sx of [-1, 1]) this.boxG(0.2, 0.14, 0.06, lamp, sx * 0.7, 3.6, 2.58, 4);
    this.boxG(1.9, 1.1, 1.5, dark, 0, 1.3, 3.2); // feeder housing
    this.boxG(5.0, 0.7, 1.0, trim, 0, 0.8, 4.3, 1); // cutter bar header
    this.mesh(new THREE.CylinderGeometry(0.5, 0.5, 5.0, 10), paint, 0, this.gy + 1.45, 4.6).rotation.z = Math.PI / 2; // reel
    this.boxG(2.6, 0.5, 0.5, dark, 0, 0.9, -2.9, 2); // rear
    for (const sx of [-1, 1]) this.boxG(0.1, 0.9, 0.9, steel, sx * 1.3, 1.45, 2.4); // ladder rail
    void steel;
    this.box(1.6, 0.04, 1.5, this.cabin(0x2a2e34), 0, this.gy + 2.58, 1.76, 4); // cab floor
    this.buildCockpit(); // dash console, live speedometer, steering wheel, driver's seat
  }

  /** Farm pickup: cab, glass, open cargo bed with side boards. Nose = +Z. */
  private pickup(): void {
    const spec = this.spec;
    const paint = this.carPaint(spec.look.body);
    const trim = this.pbr(spec.look.accent, { metalness: 0.1, roughness: 0.5 });
    const dark = this.pbr(0x16191c, { roughness: 0.6, metalness: 0.1 });
    const glass = this.carGlass();
    const lamp = this.pbr(0xeef5ff, { emissive: 0xaecdff, emissiveIntensity: 0.6, roughness: 0.04, metalness: 0 });
    const tail = this.pbr(0xd01414, { emissive: 0x8a0000, roughness: 0.15, metalness: 0 });
    this.boxG(1.6, 0.4, 4.9, dark, 0, 0.72, 0); // chassis frame (under the body)
    const H = (h: number) => this.gy + h;
    const interior = this.cabin(0x2d3136);
    const chrome = this.chromeMat();
    // REAL PICKUP (2026-12-07, like the double-cab pickups on Bangladeshi roads): one smooth painted body from the cab back wall to the nose:
    // doors, front wings and a bonnet that drops a little to a rounded nose (it used to be a box on a box)
    const pickLow = smoothSections(PICK_LOWER, 26);
    this.hollowLoft(pickLow, -0.44, 1.0, paint, 0, 0.1, [-0.38, 0.95]);
    this.shapedDoor(pickLow, -0.38, 0.95, paint, this.chromeMat(), this.cabin(0x2d3136), glass, PICK_CABIN); // driver's door
    this.loft(smoothSections(PICK_LOWER.filter((q) => q.z >= 1.05).map((q) => ({ z: q.z, w: q.w - 0.06, hb: q.ht + 0.012 - 0.03, ht: q.ht + 0.012, r: 0.03 })), 12), paint, 3); // bonnet panel
    this.loft(PICK_CABIN, glass, 4, this.root, this.gy, true);
    for (const sx of [1, -1]) {
      this.cornerStrip(PICK_CABIN, sx, [0.98, 0.82, 0.64, 0.45, 0.1, -0.2, -0.36, -0.42], 0.05, paint, 4); // A pillar, roof rail, rear pillar
      this.box(0.05, 0.62, 0.09, dark, sx * 0.865, H(1.63), 0.2, 4); // B pillar (black)
      this.box(0.012, 0.012, 1.32, dark, sx * 0.885, H(1.31), 0.28, 0); // black window seal along the door tops
    }
    // wheel arches: dark openings + black plastic flares round them
    const archG = new THREE.CircleGeometry(spec.wheelRadius + 0.07, 24, 0, Math.PI);
    const flareG = new THREE.TorusGeometry(spec.wheelRadius + 0.08, 0.035, 6, 24, Math.PI);
    this.geos.push(archG, flareG);
    for (const d of wheelDefs(spec)) {
      const sx = d.x > 0 ? 1 : -1;
      const arch = new THREE.Mesh(archG, dark);
      arch.position.set(sx * (d.z < -0.44 ? 0.925 : sectionAt(PICK_LOWER, d.z).w + 0.004), H(spec.wheelRadius), d.z);
      arch.rotation.y = sx * (Math.PI / 2);
      this.root.add(arch);
      const fl = new THREE.Mesh(flareG, dark);
      fl.position.copy(arch.position);
      fl.rotation.y = sx * (Math.PI / 2);
      this.root.add(fl);
    }
    this.loft([{ z: -0.46, w: 0.88, hb: 1.93, ht: 2.0, r: 0.07, rb: 0.01 }, { z: 0.5, w: 0.88, hb: 1.93, ht: 2.0, r: 0.07, rb: 0.01 }, { z: 0.66, w: 0.86, hb: 1.86, ht: 1.93, r: 0.05, rb: 0.01 }], trim, 3);
    for (const sx of [1, -1]) {
      const mir = this.mesh(new THREE.SphereGeometry(0.1, 12, 8), dark, sx * 1.0, H(1.47), 0.93); // mirror housing
      mir.scale.set(0.7, 1.0, 0.55);
      this.parts.push({ obj: mir, stage: 3 });
      this.box(0.012, 0.035, 0.14, trim, sx * 0.91, H(1.24), 0.0, 3); // door handle
      this.box(0.006, 0.32, 0.012, dark, sx * 0.906, H(1.15), 0.5, 0); // door seam
    }
    this.box(1.6, 0.02, 1.4, interior, 0, H(1.0), 0.3, 4); // cab floor
    this.buildCockpit(); // dash, live speedometer, steering wheel, seats, windscreen, wipers, headliner, mirror
    this.boxG(1.64, 0.06, 2.3, dark, 0, 1.0, -1.55); // bed floor (ribbed liner)
    for (let i = -3; i <= 3; i++) this.boxG(0.04, 0.02, 2.28, trim, i * 0.22, 1.04, -1.55);
    for (const sx of [-1, 1]) {
      this.loft([{ z: -2.72, w: 0.9, hb: 0.55, ht: 1.52, r: 0.05, rb: 0.08 }, { z: -2.6, w: 0.9, hb: 0.52, ht: 1.53, r: 0.05, rb: 0.08 }, { z: -0.44, w: 0.9, hb: 0.52, ht: 1.53, r: 0.05, rb: 0.08 }].map((q) => ({ ...q, w: 0.06 })), paint, 0, this.root, this.gy).position.x += sx * 0.86; // bed side (outer skin, down over the frame)
      this.boxG(0.1, 0.03, 2.3, dark, sx * 0.86, 1.545, -1.57); // rail cap
    }
    this.boxG(1.8, 0.95, 0.08, paint, 0, 1.0, -0.44); // cab back wall
    this.boxG(1.78, 0.62, 0.07, paint, 0, 1.2, -2.7, 2); // tailgate
    this.boxG(0.3, 0.05, 0.02, chrome, 0, 1.42, -2.74, 2); // tailgate handle
    if (spec.id === 'tanker') {
      // the fuel tank on the bed: a long red drum with white bands, a filler hatch on top and a rear outlet
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 2.5, 20), paint);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(0, this.gy + 1.85, -1.5);
      this.root.add(drum);
      for (const dz of [-0.55, -1.5, -2.45]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.14, 20), trim);
        band.rotation.x = Math.PI / 2;
        band.position.set(0, this.gy + 1.85, dz);
        this.root.add(band);
      }
      this.boxG(0.45, 0.14, 0.45, dark, 0, 2.68, -1.5);
      this.boxG(0.3, 0.3, 0.2, dark, 0, 1.25, -2.85);
    }
    if (spec.id === 'ambulance') {
      // the box body on the bed: white shell, red stripe, a red cross on both sides and at the back, rear door line, roof light bar
      const blue = this.pbr(0x1a6bff, { emissive: 0x0a3fb8, emissiveIntensity: 1.2, roughness: 0.2, metalness: 0 });
      const redLamp = this.pbr(0xff2a2a, { emissive: 0xc00000, emissiveIntensity: 1.2, roughness: 0.2, metalness: 0 });
      this.boxG(1.86, 1.5, 2.3, paint, 0, 1.79, -1.55); // box body
      this.boxG(1.9, 0.2, 2.34, trim, 0, 1.45, -1.55); // red stripe round the body
      for (const sx of [-1, 1]) {
        this.boxG(0.02, 0.5, 0.14, trim, sx * 0.935, 2.0, -1.45);
        this.boxG(0.02, 0.14, 0.5, trim, sx * 0.935, 2.0, -1.45);
      }
      this.boxG(0.02, 0.9, 0.02, dark, 0, 1.8, -2.71); // rear door line
      this.boxG(0.5, 0.14, 0.02, trim, 0, 2.0, -2.72);
      this.boxG(0.14, 0.5, 0.02, trim, 0, 2.0, -2.72);
      this.boxG(0.9, 0.08, 0.3, dark, 0, 2.58, -0.75); // light bar
      this.boxG(0.38, 0.1, 0.26, redLamp, 0.24, 2.65, -0.75);
      this.boxG(0.38, 0.1, 0.26, blue, -0.24, 2.65, -0.75);
    }
    if (spec.id === 'firetruck') {
      // fire engine body: red equipment box with aluminium roller-shutter lockers, white reflective band, roof ladder, water cannon, hose reel, light bar
      const alu = this.pbr(0xc9ced3, { metalness: 0.8, roughness: 0.35 });
      const white = this.pbr(0xf4f4f0, { roughness: 0.4, metalness: 0 });
      const blue = this.pbr(0x1a6bff, { emissive: 0x0a3fb8, emissiveIntensity: 1.2, roughness: 0.2, metalness: 0 });
      const redLamp = this.pbr(0xff2a2a, { emissive: 0xc00000, emissiveIntensity: 1.3, roughness: 0.2, metalness: 0 });
      const yellow = this.pbr(0xf2c21a, { roughness: 0.5, metalness: 0 });
      this.boxG(1.9, 1.45, 3.0, paint, 0, 1.78, -1.2); // equipment body
      for (const sx of [-1, 1]) {
        for (const z of [-0.35, -1.25, -2.15]) {
          this.boxG(0.02, 1.0, 0.8, alu, sx * 0.955, 1.95, z); // roller-shutter locker
          for (let i = 0; i < 9; i++) this.boxG(0.024, 0.012, 0.78, dark, sx * 0.958, 1.5 + i * 0.11, z); // shutter slats
        }
        this.boxG(0.02, 0.12, 3.02, white, sx * 0.957, 1.58, -1.2); // reflective band
        this.boxG(0.022, 0.05, 3.02, yellow, sx * 0.958, 1.5, -1.2);
      }
      // roof ladder: two rails and rungs, on a frame
      for (const sx of [-1, 1]) this.boxG(0.05, 0.08, 3.6, alu, sx * 0.32, 2.62, -0.9);
      for (let i = 0; i < 13; i++) this.boxG(0.62, 0.03, 0.03, alu, 0, 2.64, 0.8 - i * 0.28);
      this.boxG(0.9, 0.12, 0.12, dark, 0, 2.52, 0.6);
      this.boxG(0.9, 0.12, 0.12, dark, 0, 2.52, -2.4);
      // water cannon (monitor) on the cab roof side, hose reel at the back
      this.boxG(0.22, 0.25, 0.22, dark, 0.62, 2.55, -0.1);
      const nz = this.boxG(0.08, 0.08, 0.5, alu, 0.62, 2.78, 0.1);
      nz.rotation.x = -0.35;
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.5, 16), dark);
      reel.rotation.z = Math.PI / 2;
      reel.position.set(0, this.gy + 1.4, -2.78);
      this.root.add(reel);
      this.boxG(1.6, 0.06, 0.06, dark, 0, 1.0, -2.8);
      // light bar on the cab roof + side beacons
      this.boxG(1.2, 0.08, 0.3, dark, 0, 2.15, 0.35);
      this.boxG(0.5, 0.12, 0.26, redLamp, 0.3, 2.22, 0.35);
      this.boxG(0.5, 0.12, 0.26, blue, -0.3, 2.22, 0.35);
      for (const sx of [-1, 1]) this.boxG(0.06, 0.1, 0.1, redLamp, sx * 0.97, 2.4, -2.6);
      // "FIRE SERVICE" panel above the windscreen
      this.boxG(1.0, 0.16, 0.04, white, 0, 1.98, 0.62);
    }
    // front: chrome-framed grille between swept headlamps, a body-colour bumper with a black lower lip, fog lamps
    this.loft([{ z: 2.5, w: 0.9, hb: 0.5, ht: 0.8, r: 0.1, rb: 0.06 }, { z: 2.64, w: 0.86, hb: 0.52, ht: 0.78, r: 0.1, rb: 0.06 }, { z: 2.7, w: 0.76, hb: 0.55, ht: 0.74, r: 0.08, rb: 0.05 }], paint, 1); // front bumper
    this.boxG(1.3, 0.08, 0.06, dark, 0, 0.56, 2.69, 1); // lower lip
    this.boxG(0.86, 0.26, 0.05, dark, 0, 0.98, 2.625, 1); // grille
    for (let i = 0; i < 3; i++) this.boxG(0.84, 0.025, 0.02, chrome, 0, 0.9 + i * 0.08, 2.655, 1); // grille bars
    this.boxG(0.92, 0.03, 0.03, chrome, 0, 1.12, 2.63, 1); // grille top trim
    this.boxG(0.92, 0.03, 0.03, chrome, 0, 0.845, 2.63, 1);
    for (const sx of [-1, 1]) {
      const hl = this.boxG(0.34, 0.13, 0.08, lamp, sx * 0.66, 1.04, 2.58, 4);
      hl.rotation.y = sx * 0.35;
      this.boxG(0.1, 0.06, 0.04, lamp, sx * 0.62, 0.66, 2.69, 1); // fog lamp
      const tl = this.boxG(0.07, 0.36, 0.12, tail, sx * 0.9, 1.25, -2.66, 4); // tall tail lamp on the bed corner
      tl.rotation.y = sx * 0.1;
    }
    this.loft([{ z: -2.86, w: 0.84, hb: 0.48, ht: 0.64, r: 0.05 }, { z: -2.72, w: 0.9, hb: 0.48, ht: 0.66, r: 0.05 }], chrome, 2); // rear step bumper
    this.box(0.36, 0.11, 0.012, this.mat(0xe9e6d8), 0, H(0.78), 2.715, 1); // number plates
    this.box(0.36, 0.11, 0.012, this.mat(0xe9e6d8), 0, H(1.0), -2.745, 2);
  }

  /** Cargo truck: orange cab at the front (+z), a white box body behind it. Nose = +z, ground = y 0. */
  private truck(): void {
    const spec = this.spec;
    const cab = this.carPaint(spec.look.accent);
    const box = this.pbr(spec.look.body, { metalness: 0.1, roughness: 0.6 });
    const dark = this.pbr(0x16191c, { roughness: 0.6, metalness: 0.1 });
    const trim = this.pbr(0x3a4047, { metalness: 0.4, roughness: 0.5 });
    const glass = this.carGlass();
    const lamp = this.pbr(0xeef5ff, { emissive: 0xaecdff, emissiveIntensity: 0.6, roughness: 0.04, metalness: 0 });
    const tail = this.pbr(0xd01414, { emissive: 0x8a0000, roughness: 0.15, metalness: 0 });
    this.boxG(2.3, 0.45, 10.4, dark, 0, 0.78, 0); // chassis frame
    // REAL BANGLADESHI TRUCK BODY (2026-12-07): painted wooden body with plank lines, a hand-painted art band along the top, steel corner posts
    // and a green tarpaulin roof tied over the bows (it used to be a plain white box)
    void box;
    const wood = this.pbr(0xd9a11e, { metalness: 0, roughness: 0.75 }); // painted planks (deep yellow)
    const plank = this.mat(0x6b4a1c);
    const artR = this.mat(0xc62828);
    const artG = this.mat(0x1f7a3a);
    const artB = this.mat(0x1d4fa3);
    const tarp = this.pbr(0x2f5d3a, { metalness: 0, roughness: 0.9 });
    const rope = this.mat(0xd8cfb0);
    const L = 6.9, zc = -1.8, W = 2.5;
    this.boxG(W, 0.14, L, plank, 0, 1.05, zc); // body floor
    for (const sx of [-1, 1]) {
      this.boxG(0.08, 1.55, L, wood, sx * (W / 2 - 0.04), 1.9, zc); // side wall
      for (let i = 1; i <= 6; i++) this.boxG(0.012, 0.018, L - 0.1, plank, sx * (W / 2 + 0.001), 1.13 + i * 0.22, zc); // plank grooves
      for (const z of [zc - L / 2 + 0.05, zc - L / 6, zc + L / 6, zc + L / 2 - 0.05]) this.boxG(0.1, 1.6, 0.1, trim, sx * (W / 2), 1.9, z); // steel posts
      // the hand-painted art band (red / green / blue blocks) along the top of the wall
      for (let k = 0; k < 9; k++) this.boxG(0.014, 0.22, L / 9 - 0.06, [artR, artG, artB][k % 3], sx * (W / 2 + 0.003), 2.48, zc - L / 2 + (k + 0.5) * (L / 9));
    }
    this.boxG(W, 1.55, 0.08, wood, 0, 1.9, zc + L / 2 - 0.04); // front wall
    this.boxG(W, 1.2, 0.08, wood, 0, 1.72, zc - L / 2 + 0.04, 2); // tailgate
    for (let k = 0; k < 4; k++) this.boxG(W / 4 - 0.05, 0.22, 0.014, [artR, artG, artB, artR][k], -W / 2 + (k + 0.5) * (W / 4), 2.06, zc - L / 2 - 0.002, 2);
    // tarpaulin over the bows: a low domed roof, a little sagging between the bows, with ropes down the sides
    this.loft(smoothSections([
      { z: zc - L / 2, w: W / 2 + 0.03, hb: 2.62, ht: 3.15, r: 0.55, rb: 0.02 },
      { z: zc, w: W / 2 + 0.03, hb: 2.62, ht: 3.12, r: 0.55, rb: 0.02 },
      { z: zc + L / 2, w: W / 2 + 0.03, hb: 2.62, ht: 3.15, r: 0.55, rb: 0.02 },
    ], 8), tarp, 3);
    for (const z of [zc - 2.6, zc - 1.3, zc, zc + 1.3, zc + 2.6]) for (const sx of [-1, 1]) this.boxG(0.02, 0.5, 0.025, rope, sx * (W / 2 + 0.035), 2.45, z);
    const H = (h: number) => this.gy + h;
    const interior = this.cabin(0x2d3136);
    this.hollowLoft(TRUCK_CAB_LOW, 3.15, 4.95, cab, 0, 0.2, [3.55, 4.85]); // cab: painted lower shell (hollow), glass band, roof
    this.shapedDoor(TRUCK_CAB_LOW, 3.55, 4.85, cab, trim, this.cabin(0x2d3136), glass, TRUCK_CAB_GLASS); // driver's door
    this.loft(TRUCK_CAB_GLASS, glass, 4, this.root, this.gy, true);
    this.loft(TRUCK_CAB_ROOF, cab, 3);
    for (const sx of [1, -1]) {
      this.box(0.1, 0.28, 0.16, dark, sx * 1.4, H(2.3), 4.95, 3); // big mirror
      this.box(0.04, 0.5, 0.04, dark, sx * 1.33, H(2.3), 4.95, 3);
      this.box(0.012, 0.05, 0.2, trim, sx * 1.255, H(1.5), 4.3, 3); // door handle
      this.box(0.006, 0.75, 0.012, dark, sx * 1.255, H(1.4), 3.65, 0); // door seam
      this.box(0.3, 0.05, 0.3, trim, sx * 1.15, H(0.9), 4.45, 1); // cab step
    }
    this.box(2.3, 0.04, 1.9, interior, 0, H(1.2), 4.1, 4); // cab floor
    this.buildCockpit(); // dash, live speedometer, steering wheel, driver's seat, windscreen, wipers, ceiling
    // front (like the Tata / Ashok Leyland trucks on Bangladeshi roads): rounded nose, chrome grille with bars, big round headlamps, painted bumper
    this.loft([{ z: 4.9, w: 1.2, hb: 0.95, ht: 1.5, r: 0.1, rb: 0.05 }, { z: 5.42, w: 1.16, hb: 0.97, ht: 1.47, r: 0.16, rb: 0.08 }, { z: 5.55, w: 1.06, hb: 1.0, ht: 1.42, r: 0.14, rb: 0.08 }], cab, 1); // nose
    const chrome = this.chromeMat();
    this.boxG(1.1, 0.36, 0.04, dark, 0, 1.22, 5.56, 1); // grille
    for (let i = 0; i < 5; i++) this.boxG(1.06, 0.025, 0.03, chrome, 0, 1.08 + i * 0.07, 5.585, 1);
    this.boxG(1.16, 0.035, 0.04, chrome, 0, 1.42, 5.57, 1);
    const lampG = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 18);
    lampG.rotateX(Math.PI / 2);
    const ringG = new THREE.TorusGeometry(0.125, 0.02, 6, 18);
    this.geos.push(lampG, ringG);
    for (const sx of [-1, 1]) {
      const l = new THREE.Mesh(lampG, lamp);
      l.position.set(sx * 0.82, this.gy + 1.22, 5.56);
      this.root.add(l);
      this.parts.push({ obj: l, stage: 4 });
      const rg = new THREE.Mesh(ringG, chrome);
      rg.position.set(sx * 0.82, this.gy + 1.22, 5.6);
      this.root.add(rg);
      this.boxG(0.3, 0.2, 0.08, tail, sx * 0.95, 0.95, -5.4, 4);
    }
    this.loft([{ z: 5.42, w: 1.22, hb: 0.5, ht: 0.8, r: 0.06 }, { z: 5.66, w: 1.2, hb: 0.52, ht: 0.78, r: 0.06 }], cab, 1); // front bumper (painted)
    this.boxG(2.3, 0.05, 0.03, chrome, 0, 0.72, 5.665, 1);
    this.boxG(2.4, 0.3, 0.25, dark, 0, 0.62, -5.35, 2); // rear bumper
  }

  private wheelsAndSpare(): void {
    const spec = this.spec;
    const isCar = spec.look.kind === 'sedan' || spec.look.kind === 'jeep' || spec.look.kind === 'hypercar' || spec.look.kind === 'evbike' || spec.look.kind === 'evhypar' || spec.look.kind === 'suprim' || spec.look.kind === 'tractor' || spec.look.kind === 'combine' || spec.look.kind === 'pickup' || spec.look.kind === 'potato';
    const tireM = isCar ? this.pbr(0x131313, { roughness: 0.92, metalness: 0 }) : this.mat(spec.look.kind === 'tank' ? 0x1b1d17 : 0x161616);
    const rimM = isCar
      ? spec.look.kind === 'tractor' || spec.look.kind === 'combine'
        ? this.pbr(spec.look.accent, { metalness: 0.5, roughness: 0.5 }) // painted farm-machine wheels
        : spec.look.kind === 'jeep'
        ? this.pbr(0xb9c0c7, { metalness: 0.9, roughness: 0.3 }) // machined alloys
        : spec.look.kind === 'pickup'
        ? this.pbr(0x3a4047, { metalness: 0.85, roughness: 0.4 }) // gunmetal off-road wheels
        : spec.look.kind === 'hypercar' || spec.look.kind === 'evbike' || spec.look.kind === 'suprim' || spec.look.kind === 'potato'
          ? this.pbr(0x2b3036, { metalness: 0.95, roughness: 0.25 }) // dark forged alloys
          : this.pbr(0xd2d6da, { metalness: 0.95, roughness: 0.22 }) // bright alloys
      : this.mat(spec.look.kind === 'tank' ? 0x4a4f3c : spec.look.kind === 'auto' ? 0xa7adb3 : 0xb8bcc2);
    const r = spec.wheelRadius;
    const w = spec.wheelWidth;
    const kind = spec.look.kind;
    const car = isCar || kind === 'auto' || kind === 'bus' || kind === 'truck';
    const rf = spec.look.kind === 'hypercar' || spec.look.kind === 'suprim' || spec.look.kind === 'potato' ? 0.76 : spec.look.kind === 'evbike' ? 0.7 : 0.62; // inner tyre radius / outer (a low-profile tyre has more rim)
    // sedan: rounded tyre profile (lathe) + alloy wheel; everything else keeps the simple cylinders
    let tireG: THREE.BufferGeometry;
    if (car) tireG = this.makeTyre(r, w, spec.look.kind === 'jeep' || spec.look.kind === 'tractor' || spec.look.kind === 'combine' || spec.look.kind === 'pickup', spec.look.kind === 'tractor' || spec.look.kind === 'combine' ? 0.5 : rf);
    else if (kind === 'rickshaw') tireG = new THREE.TorusGeometry(r - 0.02, 0.022, 6, 28).rotateY(Math.PI / 2); // thin cycle tyre
    else if (kind === 'tank') tireG = new THREE.CylinderGeometry(r * 0.8, r * 0.8, w * 0.34, 18); // one of two rubber road-wheel tyres
    else tireG = new THREE.CylinderGeometry(r, r, w, 20);
    let rimG: THREE.BufferGeometry;
    if (car) rimG = new THREE.CylinderGeometry(r * (rf + 0.02), r * (rf + 0.02), w * 0.92, 20);
    else if (kind === 'rickshaw') rimG = new THREE.TorusGeometry(r - 0.05, 0.008, 5, 28).rotateY(Math.PI / 2);
    else if (kind === 'tank') rimG = new THREE.CylinderGeometry(r * 0.5, r * 0.5, w * 0.9, 14);
    else rimG = new THREE.CylinderGeometry(r * 0.6, r * 0.6, w + 0.02, 12);
    this.geos.push(tireG, rimG);
    const dishM = this.mat(0x2a2d31);
    const dishG = new THREE.CylinderGeometry(r * (rf - 0.07), r * (rf - 0.07), w * 0.96, 20);
    const spokeLen = r * (rf - 0.12);
    const spokeC = spokeLen / 2 + r * 0.05; // spoke centre radius
    const jeepW = spec.look.kind === 'jeep' || spec.look.kind === 'tractor' || spec.look.kind === 'combine' || spec.look.kind === 'pickup';
    const singleSpoke = jeepW || kind === 'bus' || kind === 'auto' || kind === 'truck' || kind === 'potato';
    const spokeG = new THREE.BoxGeometry(spokeLen, 0.03, jeepW ? 0.075 : kind === 'bus' ? 0.09 : kind === 'auto' ? 0.055 : kind === 'potato' ? 0.05 : 0.038);
    const ringG = new THREE.TorusGeometry(r * (rf - 0.02), jeepW ? 0.014 : 0.01, 6, 28);
    const hubG = new THREE.CylinderGeometry(r * 0.14, r * 0.14, w * 0.99, 10);
    const nutG = new THREE.CylinderGeometry(0.014, 0.014, 0.02, 8);
    this.geos.push(nutG);
    if (car || kind === 'tank') this.geos.push(dishG, spokeG, hubG, ringG);
    // rickshaw: 16 thin spokes + hub in one geometry
    let spokesG: THREE.BufferGeometry | null = null;
    if (kind === 'rickshaw') {
      const list: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10).rotateZ(Math.PI / 2)];
      for (let k = 0; k < 8; k++) list.push(new THREE.BoxGeometry(0.006, (r - 0.05) * 2, 0.006).rotateX((k * Math.PI) / 8));
      spokesG = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (spokesG) this.geos.push(spokesG);
    }
    const hubM = this.mat(0xc8ccd0);
    let first = true;
    for (const d of wheelDefs(spec)) {
      const pivot = new THREE.Group();
      pivot.position.set(d.x, spec.connY - spec.susp.rest, d.z);
      const steer = new THREE.Group();
      const spin = new THREE.Group();
      if (kind === 'rickshaw') {
        spin.add(new THREE.Mesh(tireG, tireM), new THREE.Mesh(rimG, hubM));
        if (spokesG) spin.add(new THREE.Mesh(spokesG, hubM));
      } else if (kind === 'tank') {
        // double road wheel: two rubber tyres on a steel hub
        for (const sx of [-1, 1]) {
          const tt = new THREE.Mesh(tireG, tireM);
          tt.rotation.z = Math.PI / 2;
          tt.position.x = sx * w * 0.3;
          tt.castShadow = true;
          spin.add(tt);
        }
        const hub = new THREE.Mesh(rimG, rimM);
        hub.rotation.z = Math.PI / 2;
        const cap = new THREE.Mesh(hubG, dishM);
        cap.rotation.z = Math.PI / 2;
        spin.add(hub, cap);
      } else {
        const tire = new THREE.Mesh(tireG, tireM);
        const rim = new THREE.Mesh(rimG, rimM);
        tire.rotation.z = Math.PI / 2; // cylinder axis Y -> X
        rim.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        spin.add(tire, rim);
      }
      if (car) {
        const dish = new THREE.Group();
        dish.rotation.z = Math.PI / 2;
        dish.add(new THREE.Mesh(dishG, dishM), new THREE.Mesh(hubG, rimM));
        for (const side of [-1, 1]) {
          const n = kind === 'bus' ? 8 : kind === 'auto' ? 5 : kind === 'jeep' ? 7 : kind === 'potato' ? 12 : 6; // potato: 12 turbine blades like the showroom wheel
          for (let k = 0; k < n; k++) {
            for (const off of singleSpoke ? [0] : [-0.11, 0.11]) {
              const th = (k / n) * Math.PI * 2 + off;
              const sp = new THREE.Mesh(spokeG, rimM);
              sp.position.set(Math.cos(th) * spokeC, side * (w * 0.48 + 0.008), Math.sin(th) * spokeC);
              sp.rotation.y = -th;
              dish.add(sp);
            }
          }
          const ring = new THREE.Mesh(ringG, rimM); // rim lip / bead-lock ring
          ring.rotation.x = Math.PI / 2;
          ring.position.y = side * (w * 0.48 + 0.004);
          dish.add(ring);
          if (kind === 'jeep') {
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * Math.PI * 2;
              const nut = new THREE.Mesh(nutG, dishM);
              nut.position.set(Math.cos(a) * r * 0.09, side * (w * 0.5 + 0.02), Math.sin(a) * r * 0.09);
              dish.add(nut);
            }
          }
        }
        spin.add(dish);
      }
      steer.add(spin);
      pivot.add(steer);
      if (first && d.steer && this.frontFork) {
        this.frontFork(steer, steer);
        this.frontFork = null;
      }
      first = false;
      this.root.add(pivot);
      this.wheels.push({ pivot, steer, spin });
    }
  }

  /** Burnt out: everything left on the wreck turns black. */
  char(): void {
    this.cockpit?.char();
    for (const m of this.miniClusters) m.char();
    for (const m of this.mats) {
      m.color.multiplyScalar(0.12);
      m.emissive.setHex(0x000000);
      if ('envMapIntensity' in m) m.envMapIntensity = 0.08;
      if ('clearcoat' in m) (m as THREE.MeshPhysicalMaterial).clearcoat = 0;
      if (m.transparent) m.opacity = 0.85;
    }
  }

  dispose(): void {
    this.cockpit?.dispose();
    for (const m of this.miniClusters) m.dispose();
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
  }
}
