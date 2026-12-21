import { tunnelBays } from '../roads/sealink/TunnelBays';
import { RiverWalkLayer } from '../park/RiverWalkLayer';
import { CentralParkLayer } from '../park/CentralParkLayer';
import * as THREE from 'three';
import { bootMark } from './BootTimer';
import { Q, DynamicResolution, SlowDeviceWatch, currentChoice } from './Quality';
import { ShadowManager, SHADOW_NAMES_BN } from './ShadowQuality';
import { CameraController } from '../camera/CameraController';
import { OrbitCamera } from '../camera/OrbitCamera';
import { DriverCamera } from '../camera/DriverCamera';
import { VEHICLE_VIEW_NAMES, VehicleCamera } from '../camera/VehicleCamera';
import { AirCinematic } from '../camera/AirCinematic';
import { FirstPersonCamera } from '../camera/FirstPersonCamera';
import { TRAIN_VIEW_NAMES, TrainCamera } from '../camera/TrainCamera';
import { TunnelProbe } from '../trains/TunnelProbe';
import { setTrainViewer } from '../trains/TrainView';
import { StationSignLayer } from '../rail/StationSignLayer';
import { buildStationArchitecture } from '../rail/StationArchitecture';
import { Player } from '../characters';
import { HELI, HelicopterManager } from '../aircraft';
import { BOAT, BoatManager, findWaterSpot } from '../boats';
import { ShipManager } from '../ships';
import { LakeTree } from '../vegetation/LakeTree';
import { PolicePursuitManager } from '../people/PolicePursuitManager';
import { TourManager } from '../tour/TourManager';
import { HelicopterGuns } from '../combat/HelicopterGuns';
import { Explosions } from '../combat/Explosions';
import type { CrashFx } from '../combat/AircraftWreck';
import { TankCannon } from '../combat/TankCannon';
import { TreeDestruction } from '../vegetation/TreeDestruction';
import { setTreeShadows, updateTreeLod } from '../vegetation/TreeChunkBuilder';
import { DetailCull } from './DetailCull';
import { BusStops } from '../traffic/BusStops';
import { BirdManager } from '../birds';
import { AnimalManager } from '../animals';
import { HelicopterHUD } from '../ui/HelicopterHUD';
import { BoatHUD } from '../ui/BoatHUD';
import { OxygenHUD } from '../ui/OxygenHUD';
import { WaterFX } from '../water';
import { WeatherSystem } from '../weather';
import { CombatSystem } from '../combat';
import { CityPlan, ZONE_COLOR } from '../city/CityPlan';
import { getWorldZoneAt, worldZoneHitColor } from '../city/WorldZones';
import { ENGINEERING_BY_ID } from '../city/EngineeringZones';
import { RailDebug, RailPhysics, type RailNetwork } from '../rail';
import { PortPhysics } from '../port';
import { AirportManager } from '../airport';
import { AirplaneManager, PlaneRider, PlayerJet } from '../airplane';
import { ArmyManager } from '../army';
import { AgroManager } from '../agro/AgroManager';
import { FarmManager } from '../farm/FarmManager';
import { SignalLayer, StationBoard, TrainAnnouncer, TrainContacts, TrainLayer, TrainManager, TrainPhysics, TrainRider, formatBoard, playerObb, vehicleObb, type TrainEntity } from '../trains';
import { RidePrompt } from '../ui/RidePrompt';
import { bn } from '../i18n';
import { MALL_DOORS, mallToWorld } from '../mall/MallSite';
import { ParkingLots } from '../parking/ParkingLots';
import { JumpRamps } from '../stunt/JumpRamps';
import { FLEET_PARK, MAIN_STATION_LOT, lotToWorld } from '../parking/ParkingSite';
import { roadStationSites } from '../parking/ActiveStationSites'; // J9-d
import { StationStructures } from '../parking/StationStructures';
import { MallManager, loadCatalog, type Catalog } from '../mall';
import { PowerManager } from '../power/PowerManager';
import { EngineeringBoundary } from '../zones';
import { LibraryManager } from '../library';
import { BuildingManager, FillBuildings, PlacedBuildings, PlotYards, setBuildingTextureQuality } from '../buildings';
import { BUILDING_PLACEMENTS } from '../buildings/Placements';
import { emergencySpots } from '../buildings/EmergencyParking';
import { addPoliceLivery } from '../vehicles/PoliceLivery';
import { BuildingPhysics } from '../buildings/BuildingPhysics';
import { BuildingInteract } from '../buildings/BuildingInteract';
import { LazyInfra } from '../engineering/LazyInfra';
import { Minimap, type MapMarker, type MapState } from '../ui/Minimap';
import { VehicleMenu } from '../ui/VehicleMenu';
import { GotoPanel, type GotoPlace } from '../ui/GotoPanel';
import { namedPlaces } from '../ui/gotoIndex';
import { VehicleHUD } from '../ui/VehicleHUD';
import { type Vehicle, VehicleManager, NightLamps, CabinState, SEDAN, JEEP, HYPERCAR, EVHYPAR, RICKSHAW, AUTO, BUS, SPECS } from '../vehicles';
import { VehicleModel } from '../vehicles/VehicleModel';
import { PeopleManager, PersonModel, ENGINEER_LOOK } from '../people';
import { J1SignalMasts, RoadGraph, TrafficLightLayer, TrafficManager, TrafficSignals } from '../traffic';
import { Economy } from '../economy/Economy';
import { Jobs } from '../economy/Jobs';
import { Extras } from '../economy/Extras';
import { GoldConfig } from '../economy/Gold';
import { InputManager } from '../input/InputManager';
import { VoiceManager } from '../audio/VoiceManager';
import { AmbientNature } from '../audio/AmbientNature';
import { AnimalCallDriver } from '../audio/AnimalSounds';
import type { TerrainSample } from '../terrain/Lakes';
import { Fishing } from '../hunting/Fishing';
import { registerProgress, storedProgress, type SavePoint } from '../save/SaveStore';
import { FishingZone } from '../fishing/FishingZone';
import { RouteGuide } from '../missions/RouteGuide';
import { FishTrade } from '../economy/FishTrade';
import { CargoSystem } from '../economy/CargoSystem';
import { SellHubs } from '../economy/SellHubs';
import { BIRD_RANGE, LOAD_RANGE } from '../economy/CargoBed';
import { CrimeMissions, CRIMINAL_LOOK, type CrimePerson, type VipCar } from '../missions/CrimeMissions';
import { FishMarketUI } from '../hunting/FishingUI';
import { HuntBag, carcassKg } from '../hunting/HuntBag';
import { ArmyGarrison } from '../army/ArmyGarrison';
import { StreetVoices } from '../audio/StreetVoices';
import { EmergencyServices } from '../emergency/EmergencyServices';
import { Environment, LighthouseLight, StreetLights } from '../environment';
import { RingStructureLayer } from '../roads/ring/RingStructureLayer';
import { RoadCentreLayer } from '../roads/debug/RoadCentreLayer';
import { PlotLayer } from '../roads/debug/PlotLayer';
import { StackInterchangeLayer } from '../interchange/m8/StackInterchangeLayer';
import { HkInterchangeLayer } from '../roads/ring/HkInterchangeLayer';
import { HkGardenLayer } from '../roads/ring/HkGardenLayer';
import { GroundJ1Layer } from '../roads/junction/GroundJ1Layer';
import { AutoPadLayer } from '../roads/junction/AutoPadLayer';
import { RteLayer } from '../roads/junction/RteLayer';
import { J300Layer } from '../roads/junction/J300Layer';
import { RingUTurnLayer } from '../roads/junction/RingUTurnLayer';
import { RingStructurePhysics } from '../roads/ring/RingStructurePhysics';
import { SignPhysics } from '../signs/SignPhysics';
import { RoadSignLayer } from '../signs/RoadSignLayer';
import { Toast } from '../ui/Toast';
import { SuprimHUD } from '../ui/SuprimHUD';
import { SettingsMenu } from '../ui/SettingsMenu';
import { ExportPanel } from '../export/ExportPanel';
import { Photo360 } from '../ui/Photo360';
import { VideoRecorder } from '../record/VideoRecorder';
import { HudSettings } from '../ui/HudSettings';
import type { TimeMode } from '../environment/DayNight';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { DebugPanel } from '../ui/DebugPanel';
import { PerfOverlay } from '../ui/PerfOverlay';
import { ContextGuard } from './ContextGuard';
import { bindVisibility } from './Lifecycle';
import { HUD } from '../ui/HUD';
import { Subtitles } from '../ui/Subtitles';
import { MissionManager, MissionMarkers } from '../missions';
import { EVLabManager, EVLAB_POS } from '../evlab';
import { RaceSystem, type RaceCourse } from '../race';
import { WorldManager } from '../world/WorldManager';
import { Config } from './Config';
import { PLAY_BOX, insidePlayable } from '../world/WorldGrid';
import { EventBus, type Bus, type EngineEvents } from './EventBus';
import { GameLoop } from './GameLoop';
import { Time } from './Time';
import { infraArrival } from '../engineering/InfraArrival';


/** Minimap marker size per vehicle kind. */
function mapSize(kind: string): { len?: number; wide?: number } {
  switch (kind) {
    case 'evbike': return { len: 0.6, wide: 0.45 };
    case 'rickshaw': return { len: 0.75, wide: 0.6 };
    case 'auto': return { len: 0.8, wide: 0.8 };
    case 'bus': return { len: 1.8, wide: 1.1 };
    case 'tank': return { len: 1.4, wide: 1.4 };
    case 'tractor': return { len: 1.2, wide: 1.0 };
    case 'combine': return { len: 1.7, wide: 1.3 };
    case 'pickup': return { len: 1.3, wide: 0.9 };
    case 'truck': return { len: 1.9, wide: 1.1 };
    case 'tanker': return { len: 1.5, wide: 1.0 };
    default: return {};
  }
}

/**
 * Engine bootstrap: creates every system and wires them together.
 * Systems talk through the EventBus; the Engine only decides the update ORDER.
 */
/** The same vehicle can be called from the N menu only once per minute. */
const SUMMON_COOLDOWN_MS = 60_000;
/** Where the player's parked start fleet stands (user, 2026-11-21: X -308 Z -67) and the yaw of its nose: towards the J1-S 8-lane road. */
const FLEET_POS = FLEET_PARK;
const FLEET_YAW = FLEET_PARK.yaw;

/** What Engine.prepare() has started (see there). */
export interface EnginePrep {
  bus: EventBus<EngineEvents>;
  ready: Promise<[PhysicsWorld, unknown, unknown, Catalog]>;
}

export class Engine {
  readonly time = new Time();
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly input: InputManager;
  readonly cameraController: CameraController;
  readonly world: WorldManager;
  readonly player: Player;
  readonly vehicles: VehicleManager;
  readonly helis: HelicopterManager;
  /** Speedboats floating on the sea, lakes and rivers (F to get in). */
  readonly boats: BoatManager;
  /** The port's ships (SH-3/4): the passenger ferry and the container ship sail in, berth at the container quay, sail out. */
  private ships!: ShipManager;
  /** The one lone autumn tree standing in the shallow sea on the south-west side (Wanaka-style). */
  readonly lakeTree: LakeTree;
  /** The Tour button: pick an engineering site and its guided tour starts. */
  readonly tour: TourManager;
  /** Police vehicles pursue the player when the wanted level rises. */
  readonly police: PolicePursuitManager;
  /** Limited visual pool of helicopter-dropped gameplay bombs. */
  readonly helicopterGuns: HelicopterGuns;
  /** STAGE 9: people on foot, AI traffic (every vehicle has a driver). */
  readonly people: PeopleManager;
  readonly traffic: TrafficManager;
  /** Traffic signals on every road junction (AI cars stop at red; the player is fined Gold for running a red light). */
  readonly trafficSignals: TrafficSignals;
  private trafficLights: TrafficLightLayer;
  private j1Masts: J1SignalMasts; // STEP J1-SIG: the four corner signal masts of J1
  /** Day / night: street lights on every road + the lighthouse lantern (both follow environment.lampOn). */
  private streetLights: StreetLights;
  /** STEP 5.3c: ring structures (S1 cable-stayed, the rest plain girders until their designs come). */
  private ringStructures: RingStructureLayer;
  private roadCentre: RoadCentreLayer;
  private plotLayer: PlotLayer;
  private stackJ1: StackInterchangeLayer;
  private hkInterchange: HkInterchangeLayer;
  private hkGarden: HkGardenLayer; // STEP HK-10c: pond gardens of the west loops
  private groundJ1: GroundJ1Layer;
  private autoPads: AutoPadLayer;
  private rteLayer: RteLayer;
  private j300Layer: J300Layer;
  private ringUTurnLayer: RingUTurnLayer;
  /** STEP 5.3c-6: colliders of the ring structures (bodies only near the player). */
  private ringStructurePhysics: RingStructurePhysics;
  /** STEP 3: colliders of the fuel stations / charge points (same class as the road signs' physics: bodies only near the player). */
  private stationPhysics: SignPhysics;
  private roadSigns: RoadSignLayer;
  private roadSignPhysics: SignPhysics;
  private jumpRamps: JumpRamps;
  private tmpRampFocus = new THREE.Vector3();
  /** Solid colliders of all buildings (hand placed + city fill), bodies only near the player. */
  private buildingPhysics: BuildingPhysics;
  /** Doors (E) + mosque wudu taps. */
  private buildingInteract!: BuildingInteract;
  private doorPrompt!: RidePrompt;
  /** Convex road mirrors at the junctions (2 draw calls for the whole map). */
  /** GRASS 4: tree pits, hedges, guardrails and verge shrubs beside the roads (instanced, grouped in 250 m squares). */
  private lighthouseLight: LighthouseLight | null = null;
  private toast: Toast;
  /** STAGE 13: missions (field / meeting / presentation). Only asks, checks and tracks: the world never changes. */
  private missions!: MissionManager;
  /** The green cylinder at every mission place (drawing only). */
  private missionMarkers!: MissionMarkers;
  private missionPos = new THREE.Vector3();
  private routeGuide: RouteGuide | null = null;
  private fishingZone!: FishingZone;
  /** Fish trade (2026-12-13): fishermen at the landings, AI fish vans to the markets, and the player's repeating fish-carrying mission (src/economy/FishTrade.ts). */
  private fishTrade!: FishTrade;
  /** CARGO (2026-12-19): what the player catches and shoots lies on the bed of a pickup / truck (N brings one); it is sold at a market or hub (src/economy/CargoSystem.ts, SellHubs.ts). */
  private cargo!: CargoSystem;
  private sellHubs!: SellHubs;
  private hubMarks: { x: number; z: number }[] = [];
  /** EVLab Tower: the podium with the Presentation Hall and the lobby, and the 350 m glass tower with stairs and glass lifts (src/evlab). */
  private evlab!: EVLabManager;
  /** CAR RACE on the outer freeway (north -> west): the course, the circles and the rules (src/race). */
  private race!: RaceSystem;
  /** The Jeep the race is driven in. */
  private raceJeep: Vehicle | null = null;
  /** The AI racers of the running race (they start beside the player's Jeep). */
  private raceCars: Vehicle[] = [];
  /** Settings menu (gear button / Tab): day-night mode, what the screen shows, sound, minimap zoom, key help. */
  private hudSettings = new HudSettings();
  private settingsMenu!: SettingsMenu;
  private exportPanel!: ExportPanel;
  /** 360 degree still photo (equirectangular JPEG for Facebook): toolbar button + F8. */
  private photo360!: Photo360;
  private videoRecorder!: VideoRecorder;
  /** Waves' effects: under-water look, sea floor plants, fish / jellyfish / turtles, light beams, bubbles, splashes. */
  private waterFx!: WaterFX;
  /** Rain, clouds, wet ground, sea storm, umbrellas (src/weather). */
  private weather!: WeatherSystem;
  /** Always-on soft nature sound: air, leaves, distant birds, crickets, frogs (src/audio/AmbientNature.ts, from the Bogura game 2026-12-08). */
  private nature = new AmbientNature();
  private natureWet = false;
  private natureCheck = 0;
  private natureSample: TerrainSample | null = null;
  /** Cow, goat, dog, cat, hen, duck, crow and bird calls near the listener (src/audio/AnimalSounds.ts, from the Bogura game 2026-12-08). */
  private animalCalls = new AnimalCallDriver();
  private callRight = new THREE.Vector3();
  private oxygenHud!: OxygenHUD;
  private waterFocus = new THREE.Vector3();
  /** Gold: 10,000 at the start; fines for red lights and traffic accidents, a gift for killing a criminal. */
  readonly economy: Economy;
  private jobs!: Jobs;
  private extras!: Extras;
  private redLightPrev = { x: 0, z: 0, ok: false };
  private redLightP = new THREE.Vector3();
  private redLightF = new THREE.Vector3();
  private crashA = new THREE.Vector3();
  private crashB = new THREE.Vector3();
  /** Bus stops along the city streets (shelters, minimap markers, buses halt there). */
  readonly busStops: BusStops;
  /** Explosions, fire, smoke, flying vehicle parts. */
  readonly explosions: Explosions;
  /** The war tank's cannon. */
  readonly tankCannon: TankCannon;
  /** Felled trees (tank, blasts). */
  readonly treeDestruction: TreeDestruction;
  /** Flocks and single birds (10 species) flying over the world around the player. */
  readonly birds: BirdManager;
  /** Wildlife: deer herds, tigers / lions hunting them, fish schools. L = go to the safari park. */
  readonly animals: AnimalManager;
  /** FISHING (K at the water's edge). */
  readonly fishing: Fishing;
  /** H: fish basket, the fish market (paikari offers, haggling), tackle shop, record book. */
  readonly fishMarket: FishMarketUI;
  /** CRIME MISSIONS: catch the criminal (5000 Gold) and recover the VIP car (4000 Gold). */
  readonly crime: CrimeMissions;
  /** HUNTING: what the player has shot and picked up (F on a carcass); every kill costs GoldConfig.huntFine. */
  readonly huntBag = new HuntBag();
  private huntScanT = 0;
  private huntNear: { id: number; sp: string; bn: string; scale: number } | null = null;
  private huntHintId = -1;
  private huntHintT = 0;
  /** Soldiers, tanks and the army helicopter at the cantonment. */
  readonly garrison: ArmyGarrison;
  /** People near the player talk (browser speech, own voice per person). */
  private streetVoices!: StreetVoices;
  /** Ambulance for the dead, fire engine for burning vehicles (src/emergency). */
  private emergency!: EmergencyServices;
  /** The start point (the mall doorway, world x / z) and the unit vector pointing out of the mall. */
  readonly startPoint: { x: number; z: number; ux: number; uz: number };
  /** City Mall next to the spawn point: walk in and shop (products open the live shop in a new tab). */
  readonly mall: MallManager;
  readonly power: PowerManager;
  /** All the parking around the mall: angled lot + entry road/start apron + EVLAB fleet lot across F4, the front row and the side lot on the mall side. No signboards. */
  readonly parking: ParkingLots;
  readonly stationStructures: StationStructures;
  /** Prototype fence around every engineering area (no gates). */
  readonly engBoundary: EngineeringBoundary;
  /** City Library south of the F7 road (the open field next to the spawn crossing, west of the railway viaduct): walk in and look around. */
  readonly library: LibraryManager;
  /** PROTOTYPE building: the police station (thana) on the field south of F6, west of F5 (west of the spawn crossing). */
  readonly protoBuilding: BuildingManager;
  /** All the other building models, each at its spot (position only for now, see src/buildings/Placements.ts). */
  readonly placedBuildings: PlacedBuildings;
  readonly fillBuildings: FillBuildings;
  /** STEP 3: walls, gates and trees of the city plots (Config.city.plots). */
  readonly plotYards: PlotYards;
  /** SWTP (water treatment) + STP (sewage treatment) plants with their narrated tour (Y). */
  readonly infra: LazyInfra;
  private infraFreeFly = false;
  private mapStops: { x: number; z: number }[] = [];
  /** Map symbols: the six small stations (fuel + charge), the main fuel station and the eight charge points (static). */
  private mapStations: { x: number; z: number; kind: 'fuel' | 'charge' | 'both' }[] = [
    // STEP 4: the main station (static) + every road-side station (fuel + charge) and charge point along the main roads
    { ...lotToWorld((MAIN_STATION_LOT.s0 + MAIN_STATION_LOT.s1) / 2, (MAIN_STATION_LOT.n0 + MAIN_STATION_LOT.n1) / 2), kind: 'fuel' as const },
    ...roadStationSites().map((x) => ({ x: x.x, z: x.z, kind: (x.kind === 'fuel' ? 'both' : 'charge') as 'both' | 'charge' })),
  ];
  private minimap: Minimap;
  /** N key: pick any vehicle and it is brought next to the player. */
  private vehicleMenu: VehicleMenu;
  private gotoPanel: GotoPanel;
  /** STAGE 10A: which area of the city is for what (data only, no buildings yet). */
  readonly cityPlan: CityPlan;
  /** Guns: shooting, wanted level, police. The player cannot die. */
  readonly combat: CombatSystem;
  /** STAGE 6 */
  /** ROAD NUMBERS Step 1: the road code painted on the road (1 plate per road, follows the camera). */
  private railPhysics: RailPhysics;
  /** STAGE 14: colliders of the sea port structures (cranes, containers, ships, tanks ...). */
  private portPhysics: PortPhysics;
  /** Airport in the north-east (runway, terminal, hangars, tower) on its own levelled pad. */
  readonly airport: AirportManager;
  /** SEA AIRPORT (reclaimed land in the sea south of the coast): modern terminal, military apron, causeway road. */
  readonly airportSea: AirportManager;
  /** The aircraft: shuttle airliner between the two airports, flights from / to abroad, military fighters. */
  readonly airplanes: AirplaneManager;
  /** Army camp in the north-west, on the low flat land at the foot of the big hill: gate, HQ, barracks, tents, depot, motor pool, helipad. */
  readonly army: ArmyManager;
  /** EVC Agro Research Institute (west farmland, ~3 km from the spawn): 2-floor institute + research field. K = go there. */
  readonly agro: AgroManager;
  /** Crop fields of the whole map (farmland, villages, hill orchards): rice / wheat / vegetables / fruit trees, tractors, combines, workers. */
  readonly farm: FarmManager;

  /** STAGE 11B: railway paths + station areas (plan only). */
  readonly rail: RailNetwork;
  private railDebug: RailDebug;
  /** STAGE 14 / 5B.1: trains (simulated all the time, a 3D view only near the player). */
  private trainLayer: TrainLayer;
  readonly trains: TrainManager;
  /** STAGE 14 / 5B.2: train colliders (Rapier, near the player), overlap check with the player and vehicles, no damage. */
  private trainPhysics: TrainPhysics;
  private trainContacts: TrainContacts;
  /** CRASH FEEL: when a vehicle was last thrown by a train (ms), so one contact is one strike. */
  private trainStruck = new WeakMap<object, number>();
  private trainEntities: TrainEntity[] = [];
  /** STAGE 15 / Step 6: signals you see, the station board on the HUD, Bangla station announcements. */
  private signalLayer: SignalLayer;
  private stationSigns: StationSignLayer;
  private stationArch: THREE.Group | null = null;
  private centralPark: CentralParkLayer;
  private riverWalk: RiverWalkLayer;
  private trainBoard: StationBoard;
  private trainAnnouncer: TrainAnnouncer;
  /** The player as a train passenger (F at a platform next to a standing train; F again at a station to get off). */
  private trainRider!: TrainRider;
  private trainCam!: TrainCamera;
  /** FIRST PERSON (P on foot): the eye camera and whether it is switched on (also true for a moment after another camera took over, until it is cleaned up). */
  private firstPerson!: FirstPersonCamera;
  private fpActive = false;
  /** Render quality: 0 normal, 1 high, 2 = 4K (Backquote cycles). */
  private renderQuality = 0;
  /** Lowers / raises the picture resolution by itself to hold the FPS target (normal render mode only). */
  private readonly dynRes = new DynamicResolution(Q.fpsCap || 60, Q.minScale, () => this.applyRenderScale());
  private planeRider!: PlaneRider;
  /** The fighter jet the player can fly (stands on the military apron of the sea airport). */
  private playerJet!: PlayerJet;
  /** The passenger jet the player can fly (Roktim 2026-12-07: "biman chalano jabe"). */
  private playerPlane!: PlayerJet;
  /** Explosion / fire / smoke / debris for crashing aircraft (jets, the passenger jet, helicopters). */
  private crashFxObj: CrashFx | null = null;
  private crashFx(): CrashFx | null {
    if (!this.explosions) return null;
    return (this.crashFxObj ??= {
      explode: (at, r, p) => this.explosions.explode(at, r, p, true),
      fire: (at) => this.explosions.fire(at),
      smoke: (at, k) => this.explosions.smoke(at, k),
      debris: (o, v, sp) => this.explosions.spawnPiece(o, v, sp, 25),
    });
  }
  private get anyJetRiding(): boolean { return this.playerJet.riding || this.playerPlane.riding; }
  private ridePrompt!: RidePrompt;
  private vehicleIds = new WeakMap<object, number>();
  private nextVehicleId = 1;
  private tmpA = new THREE.Vector3();
  private tmpB = new THREE.Vector3();
  private orbit: OrbitCamera;
  private vehicleCam!: VehicleCamera;
  private airCine!: AirCinematic;
  private tmpPoliceFocus = new THREE.Vector3();
  private tmpVec = new THREE.Vector3();
  readonly environment: Environment;
  private debug: DebugPanel;
  /** F2 / ?perf=1: FPS, draw calls, memory ... + a "Copy report" button. */
  private perf: PerfOverlay;
  private hud: HUD;
  readonly voice: VoiceManager;
  private loop: GameLoop;
  private started = false;
  private ctxGuard: ContextGuard;
  private unbindVisibility: () => void;
  private shadowTick = 0;
  /** Sun shadow level: off / low / medium / high / auto (settings menu). In auto it lowers itself when the FPS drops and comes back on a good PC. */
  private shadows!: ShadowManager;
  /** Auto class only: remembers a PC that is too slow even at the lowest settings (next start uses the lighter class). */
  private slowWatch: SlowDeviceWatch | null = null;
  /** PHONE PERF: small parts of far models (DetailCull.ts). */
  private detailCull!: DetailCull;

  /**
   * Starts the downloads that do not need the page: Rapier WASM (a separate .wasm file, streamed), the Bangla fonts (the mall's canvas signs need them)
   * and the shop catalog (or demo data). main.ts calls this as soon as the engine chunk has arrived, so they overlap with the splash intro.
   */
  static prepare(): EnginePrep {
    const bus = new EventBus<EngineEvents>();
    const ready = Promise.all([
      PhysicsWorld.create(bus),
      document.fonts.load('700 48px "Noto Sans Bengali"', 'কখগ').catch(() => undefined),
      document.fonts.load('500 48px "Noto Sans Bengali"', 'কখগ').catch(() => undefined),
      loadCatalog(),
    ]);
    ready.catch(() => undefined); // the error is reported by create()
    return { bus, ready };
  }

  static async create(container: HTMLElement, prep: EnginePrep = Engine.prepare()): Promise<Engine> {
    const [physics, , , catalog] = await prep.ready;
    bootMark('physics + fonts + catalog ready');
    const engine = new Engine(container, prep.bus, physics, catalog);
    bootMark('Engine constructor done');
    return engine;
  }

  private constructor(
    private container: HTMLElement,
    readonly bus: Bus,
    readonly physics: PhysicsWorld,
    catalog: Catalog,
  ) {
    bootMark('constructor start (renderer next)');
    // --- rendering ---
    this.detailCull = new DetailCull(this.scene);
    this.renderer = new THREE.WebGLRenderer({ antialias: Q.antialias, powerPreference: Q.powerPreference });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, Q.maxDpr));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);

    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.environment = new Environment(this.scene); // sky, sun + shadows, fog
    this.shadows = new ShadowManager({
      apply: (level, spec) => {
        this.environment.applyShadow(level, spec);
        setTreeShadows(this.scene, level === 'high' || level === 'medium'); // tree shadows at medium and high
      },
      notify: (text) => this.toast?.show(text, 4200),
    });
    if (currentChoice() === 'auto') {
      this.slowWatch = new SlowDeviceWatch(Q.fpsCap || 60, (lower) => {
        this.toast?.show(`🐢 এই পিসিতে গেম ধীর — পরের বার থেকে \"${lower === 'low' ? 'নিচু' : 'মাঝারি'}\" গ্রাফিক্সে চলবে। এখনই চাইলে সেটিংস → গ্রাফিক্স`, 9000);
      });
    }

    const c = Config.camera;
    this.camera = new THREE.PerspectiveCamera(c.fov, container.clientWidth / container.clientHeight, c.near, c.far);
    this.camera.position.set(c.startPosition.x, c.startPosition.y, c.startPosition.z);
    this.scene.add(this.camera);

    bootMark('rendering');
    // --- systems ---
    this.input = new InputManager(this.renderer.domElement, bus);
    this.cameraController = new CameraController(this.camera, this.input);
    this.world = new WorldManager(this.scene, bus, physics, this.environment.skyUniforms);

    bootMark('systems');
    // --- roads & bridges (STAGE 6): the road network lives in TerrainGenerator; here are the bridge visuals/colliders and the debug overlay ---
    const roads = this.world.terrain.roads;
    this.streetLights = new StreetLights(this.world.root, roads);
    this.ringStructures = new RingStructureLayer(this.world.root, roads, this.world.terrain);
    this.groundJ1 = new GroundJ1Layer(this.world.root, this.world.terrain.roads.j1);
    this.autoPads = new AutoPadLayer(this.world.root, this.world.terrain.roads.autoPads); // A-5: empty while Config.roads.autoJunction.enabled is false
    this.rteLayer = new RteLayer(this.world.root, Config.roads.junctionRte.enabled, roads);
    this.j300Layer = new J300Layer(this.world.root, Config.roads.junctionJ300.enabled); // J7-C: empty unless the Config flag or ?j300=1
    this.ringUTurnLayer = new RingUTurnLayer(this.world.root, Config.roads.ringUTurn.enabled, roads, Config.roads.ringUTurn.stations, (x, z) => this.world.terrain.heightAt(x, z)); // RING U-TURN Step 5: empty unless the Config flag or ?ringuturn=1
    this.stackJ1 = new StackInterchangeLayer(this.world.root, Config.roads.interchangeJ1, (x, z) => this.world.terrain.heightAt(x, z));
    this.hkInterchange = new HkInterchangeLayer(this.world.root, roads, (x, z) => this.world.terrain.heightAt(x, z)); // STEP HK-9b: empty unless Config.roads.hatikamrul.enabled
    this.rail = this.world.terrain.rail;
    this.railDebug = new RailDebug(this.rail);
    this.roadCentre = new RoadCentreLayer(this.world.root, roads, (x, z) => this.world.terrain.heightAt(x, z));
    this.roadCentre.setNames(this.hudSettings.values.roadNumbers);
    this.plotLayer = new PlotLayer(this.world.root, (x, z) => this.world.terrain.heightAt(x, z));
    this.railPhysics = new RailPhysics(physics, this.world.origin, this.rail, (x, z) => this.world.terrain.heightAt(x, z));
    this.portPhysics = new PortPhysics(physics, this.world.origin);
    this.world.root.add(this.railDebug.group);
    this.trainLayer = new TrainLayer(this.world.root);
    this.trains = new TrainManager(this.rail, this.trainLayer);
    this.trainPhysics = new TrainPhysics(physics, this.world.origin, this.trains);
    this.trainContacts = new TrainContacts(this.trains, (h) => bus.emit('train:overlap', h));
    this.signalLayer = new SignalLayer(this.world.root, this.trains.fleet);
    this.stationSigns = new StationSignLayer(this.world.root, this.rail, (x, z) => this.world.terrain.heightAt(x, z)); // English + Bangla lettering on the station boards
    this.stationArch = buildStationArchitecture(this.rail, (x, z) => this.world.terrain.heightAt(x, z)); // STEP 4 EV: Bogura station roofs + booking halls
    this.world.root.add(this.stationArch);
    this.hkGarden = new HkGardenLayer(this.world.root, (x, z) => this.world.terrain.heightAt(x, z)); // STEP HK-10c: empty unless Config.roads.hatikamrul.enabled
    this.centralPark = new CentralParkLayer(this.world.root, (x, z) => this.world.terrain.heightAt(x, z)); // 2026-11-22: park + fountain inside the Central station ring
    this.riverWalk = new RiverWalkLayer(this.world.root, (x, z) => this.world.terrain.heightAt(x, z), roads); // promenade on both river banks
    this.trainBoard = new StationBoard(this.trains.fleet, this.rail);

    bootMark('roads & bridges');
    // --- player (third-person) ---
    // START POINT = the apron (entry road) between the two start-side lots, across the F4 road from the City Mall's west door: the player stands there, the camera
    // behind him, and looks over the road at the mall entrance. (ux, uz) = the view direction (towards the door). The parked start fleet
    // waits in the big EVLAB lot beside it (see below).
    {
      // 2026-11-21: the mall moved west of J1, so the player now starts on the plaza 25 m outside the mall's EAST door (J1 side), looking at the entrance
      const door = MALL_DOORS.filter((dr) => dr.side === 1)[0] ?? MALL_DOORS[0];
      const p = mallToWorld(door.lx + 25, 0);
      const len = Math.hypot(door.x - p.x, door.z - p.z) || 1;
      this.startPoint = { x: p.x, z: p.z, ux: (door.x - p.x) / len, uz: (door.z - p.z) / len };
    }
    const spawn = new THREE.Vector3(this.startPoint.x, this.world.terrain.heightAt(this.startPoint.x, this.startPoint.z) + Config.player.height / 2 + 0.1, this.startPoint.z);
    this.player = new Player(
      {
        physics,
        terrain: this.world.terrain,
        terrainPhysics: this.world.terrainPhysics,
        origin: this.world.origin,
        scene: this.scene,
        bus,
        input: this.input,
        getCameraYaw: () => this.orbit.yaw,
        findTree: (wx, wz, reach) => this.world.treePhysics.findClimbable(wx, wz, reach),
        hint: (text) => this.toast?.show(text, 5200),
        inTunnel: (x, y, z) => this.world.tunnelHoles.contains(x, y, z),
        getCameraElevation: () => this.orbit.elevation,
        isOxygenUnlimited: () => this.hudSettings.values.infiniteOxygen,
        onSplash: (wx, wz, strength) => this.waterFx?.splash(wx, wz, strength),
        onBlackout: () => this.toast?.show('😵 দম ফুরিয়ে অজ্ঞান হয়ে গিয়েছিলেন — পানির ওপরে তোলা হয়েছে', 3600),
      },
      spawn,
    );
    this.orbit = new OrbitCamera(this.camera, this.input, this.player, physics, this.world.terrain, this.world.origin);
    this.cameraController.setOrbit(this.orbit);
    this.cameraController.useOrbit();
    this.cameraController.setDriverCamera(new DriverCamera(this.camera, this.input, () => this.vehicles.driver));
    // C while driving: reels cameras (low / hood / side / front / drone / cine), C again at the end = back to the chase camera
    this.vehicleCam = new VehicleCamera(this.camera, this.input, () => this.vehicles.driver, this.world.origin, this.world.terrain);
    this.vehicleCam.inTunnel = (x, y, z) => this.world.tunnelHoles.contains(x, y, z); // 2026-12-12: the car / walking camera stays inside a hill tunnel
    this.orbit.inTunnel = (x, y, z) => this.world.tunnelHoles.contains(x, y, z);
    this.cameraController.setVehicleCamera(this.vehicleCam);
    this.airCine = new AirCinematic(this.cameraController, this.vehicleCam, (m) => this.toast.show(m, 2200));
    // P on foot: the player's own eyes (the orbit camera's yaw / elevation / aimFactor stay in step, so walking and shooting work as before)
    this.firstPerson = new FirstPersonCamera(this.camera, this.input, this.player, physics, this.world.terrain, this.world.origin, this.orbit, this.camera.fov);
    this.cameraController.setFirstPersonCamera(this.firstPerson);
    // passenger camera of the trains: seat / aisle / driver's cab / outside / cinematic (C cycles while riding)
    this.trainCam = new TrainCamera(this.camera, this.input, () => this.trainRider.ride, this.world.origin, this.world.terrain, new TunnelProbe(this.rail));
    this.cameraController.setTrainCamera(this.trainCam);
    // START VIEW: the camera stands behind the player on the apron and looks over F4 at the mall's west door
    this.orbit.yaw = Math.atan2(-this.startPoint.ux, -this.startPoint.uz);

    bootMark('player');
    // --- parking lots (asphalt, bay lines; no signboards) ---
    this.parking = new ParkingLots({ root: this.world.root, terrain: this.world.terrain });
    // STEP 2: light structures at the small stations and the charge points (pump / charger posts, little roofs, Bangla + English signs)
    this.stationStructures = new StationStructures({ root: this.world.root, terrain: this.world.terrain });
    // STEP 3: pumps, columns, kiosk, pylon, charger posts and cabinets are solid (cuboids), only near the player, floating-origin local coordinates
    this.stationPhysics = new SignPhysics(physics, this.world.origin, this.stationStructures.solidGroups);
    // ROAD SIGN BOARDS: overhead gantries with Bangla + English boards (both faces); posts and bases are solid
    this.roadSigns = new RoadSignLayer(this.world.root);
    this.roadSignPhysics = new SignPhysics(physics, this.world.origin, this.roadSigns.solidGroups);
    this.ringStructurePhysics = new RingStructurePhysics(physics, this.world.origin, [...this.ringStructures.solids, ...this.riverWalk.solids, ...this.stackJ1.solids, ...this.rteLayer.solids, ...this.j300Layer.solids, ...this.hkInterchange.solids, ...this.hkInterchange.safetySolids, ...this.hkInterchange.pavingSolids]);

    bootMark('parking lots');
    // concrete jump ramps (airport runways): solid wedges for the reels slow-motion jumps
    this.jumpRamps = new JumpRamps({ root: this.world.root, terrain: this.world.terrain, physics, origin: this.world.origin });
    // --- City Mall (always standing there when the game starts) ---
    this.mall = new MallManager({
      root: this.world.root,
      physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      camera: this.camera,
      input: this.input,
      dom: this.renderer.domElement,
      container,
      catalog,
      playerWorld: (out) => this.focusWorld(out),
      onFoot: () => this.player.active && !this.player.inVehicle && !this.cameraController.isFreeFly && !this.helis.pilot && !this.boats.skipper,
      teleport: (w) => this.player.teleportTo(w), // the mall lifts carry the player
    });

    bootMark('City Mall');
    // --- power lines (STEP P2): towers + cables from the engineering sites, built only near the player ---
    this.power = new PowerManager({ root: this.world.root, physics, origin: this.world.origin, playerWorld: (out) => this.focusWorld(out) });
    bootMark('power lines');
    // --- engineering areas: prototype boundary fence (closed all round; open only where a public road crosses) ---
    this.engBoundary = new EngineeringBoundary({
      root: this.world.root,
      physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
    });

    bootMark('engineering areas');
    // --- City Library (always standing there when the game starts) ---
    this.library = new LibraryManager({
      root: this.world.root,
      physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
      onFoot: () => this.player.active && !this.player.inVehicle && !this.cameraController.isFreeFly && !this.helis.pilot && !this.boats.skipper,
    });

    bootMark('City Library');
    // --- EVLab Tower (always standing there when the game starts) ---
    this.evlab = new EVLabManager({
      root: this.world.root,
      physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
      teleport: (w) => this.player.teleportTo(w),
      lockTarget: this.renderer.domElement,
      faceSouth: () => {
        this.orbit.yaw = Math.PI - EVLAB_POS.yaw; // local "south" (the gate side) of the turned campus: look along (-sin yaw, cos yaw)
        this.orbit.elevation = 0.16;
      },
    });

    bootMark('EVLab Tower');
    // --- Prototype building: police station (always standing there when the game starts) ---
    setBuildingTextureQuality(this.renderer);
    this.protoBuilding = new BuildingManager({
      root: this.world.root,
      physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
    });

    this.placedBuildings = new PlacedBuildings({
      root: this.world.root,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
    });

    // City fill (Step 1+2): hundreds of buildings along the streets of site 0, drawn instanced with chunk LOD
    this.fillBuildings = new FillBuildings({
      root: this.world.root,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
    });

    // City plots (STEP 3): boundary wall, gate on the road side, trees and bushes inside
    this.plotYards = new PlotYards({ root: this.world.root, terrain: this.world.terrain, playerWorld: (out) => this.focusWorld(out) });

    this.buildingPhysics = new BuildingPhysics(physics, this.world.origin, this.world.terrain);

    // lighthouse in the sea: its lantern shines at night (stands on its own, so it is visible from far away)
    const lh = this.placedBuildings.anchorOf('lighthouse');
    if (lh) this.lighthouseLight = new LighthouseLight(this.world.root, lh.x, lh.floorY, lh.z);

    bootMark('Prototype building');
    // --- Airport (north-east; the model is hidden when the player is far away) ---
    this.airport = new AirportManager({
      root: this.world.root,
      physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
    });

    bootMark('Airport');
    // --- Sea airport (south coast, on filled land in the sea; the model is hidden when the player is far away) ---
    this.airportSea = new AirportManager({
      root: this.world.root,
      physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
      site: this.world.terrain.airportSea,
    });

    bootMark('Sea airport');
    // --- Aircraft: shuttle airliner (old airport <-> sea airport), flights from / to abroad, military fighters ---
    this.airplanes = new AirplaneManager({
      root: this.world.root,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
    });

    bootMark('Aircraft');
    // --- Army camp (north-west, at the foot of the hill; hidden when the player is far away) ---
    this.army = new ArmyManager({
      root: this.world.root,
      physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
    });

    bootMark('Army camp');
    // --- EVC Agro Research Institute (west farmland; hidden when the player is far away) ---
    this.agro = new AgroManager({
      root: this.world.root,
      physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      camera: this.camera,
      input: this.input,
      dom: this.renderer.domElement,
      container,
      playerWorld: (out) => this.focusWorld(out),
      teleport: (w) => this.player.teleportTo(w),
      onFoot: () => this.player.active && !this.player.inVehicle && !this.cameraController.isFreeFly && !this.helis.pilot && !this.boats.skipper,
    });

    this.debug = new DebugPanel(container);
    this.perf = new PerfOverlay(container, this.renderer, () => ({
      tier: Q.tier,
      choice: currentChoice(),
      renderMode: this.renderQuality,
      dynScale: this.dynRes.scale,
      shadow: `${this.shadows.level} | choice ${this.shadows.choice}`,
      sitesBuilt: this.infra ? this.infra.builtCount : 0,
      sitesTotal: this.infra ? this.infra.total : 0,
      chunksLoaded: this.world.chunks.loadedCount,
      chunksPending: this.world.chunks.pendingCount,
      bodies: this.physics.bodyCount,
      colliders: this.physics.colliderCount,
      people: this.people ? this.people.count : 0,
      cars: this.vehicles ? this.vehicles.vehicles.length : 0,
      aiCars: this.traffic ? this.traffic.aiCount : 0,
    }));
    this.perf.setProbe(this.scene, this.camera); // STEP PERF-1: the copied report lists the heaviest meshes
    this.hud = new HUD(container);
    this.toast = new Toast(container);
    this.ridePrompt = new RidePrompt(container);
    this.doorPrompt = new RidePrompt(container, 168);
    this.buildingInteract = new BuildingInteract({
      root: this.world.root,
      physics: this.physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      playerWorld: (out) => this.focusWorld(out),
      pressedE: () => this.input.wasPressed('KeyE'),
      onFoot: () => this.player.active && !this.player.inVehicle && !this.cameraController.isFreeFly && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.planeRider.riding && !this.anyJetRiding && this.input.gameplayActive,
      prompt: (text) => this.doorPrompt.set(text),
      toast: (text, ms) => this.toast.show(text, ms ?? 3000),
    });
    {
      const ps = this.world.terrain.protoBuilding;
      this.buildingInteract.addStatic(this.protoBuilding.building.info, ps.x, ps.z, ps.floorY, ps.yaw, 40); // the police station prototype has doors too
    }
    this.trainRider = new TrainRider({
      trains: this.trains,
      rail: this.rail,
      groundAt: (x, z) => this.world.terrain.heightAt(x, z),
      player: this.player,
      pressedF: () => this.input.wasPressed('KeyF'),
      canBoard: () => this.player.active && !this.player.inVehicle && !this.cameraController.isFreeFly && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper,
      prompt: (t) => this.ridePrompt.set(t),
      toast: (t) => this.toast.show(t, 3400),
      // TRAIN WALK / DRIVE (2026-12-08): walk inside with W A S D, Shift+F at a station = drive your own train
      isDown: (c) => this.input.isDown(c),
      wasPressed: (c) => this.input.wasPressed(c),
      walkView: () => this.cameraController.isTrainView && this.trainCam.view === 'walk',
      lookYaw: () => this.trainCam.yaw,
      onRide: (on, driving) => {
        if (on) {
          this.trainCam.reset(driving ? 'cab' : 'walk');
          this.cameraController.enterTrainView();
          this.toast.show('🚆 C চাপলে ক্যামেরা বদলাবে: হাঁটা · সিট · ড্রাইভার কেবিন · বাইরে · সিনেমাটিক', 4200);
        } else {
          this.cameraController.exitTrainView();
          this.orbit.setTarget(this.player, Config.orbit.distance, Config.orbit.minDistance, Config.orbit.maxDistance);
        }
      },
    });
    this.planeRider = new PlaneRider({
      planes: this.airplanes,
      player: this.player,
      pressedF: () => this.input.wasPressed('KeyF'),
      canBoard: () => this.player.active && !this.player.inVehicle && !this.cameraController.isFreeFly && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.anyJetRiding,
      prompt: (t) => this.ridePrompt.set(t),
      toast: (t) => this.toast.show(t, 3400),
      onRide: (on) => (on ? this.orbit.setTarget(this.player, 70, 25, 220) : this.orbit.setTarget(this.player, Config.orbit.distance, Config.orbit.minDistance, Config.orbit.maxDistance)),
    });
    this.playerJet = new PlayerJet({
      kind: Config.bogura.enabled ? 'fighter-old' : 'fighter',
      root: this.world.root,
      container,
      terrain: this.world.terrain,
      planes: this.airplanes,
      input: this.input,
      player: this.player,
      orbit: this.orbit,
      canBoard: () => this.player.active && !this.player.inVehicle && !this.cameraController.isFreeFly && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.planeRider.riding && !this.playerPlane?.riding,
      prompt: (text) => this.ridePrompt.set(text),
      toast: (text, ms) => this.toast.show(text, ms ?? 3000),
      crashFx: () => this.crashFx(),
      onRide: (on) => (on ? this.orbit.setTarget(this.player, 38, 14, 170) : this.orbit.setTarget(this.player, Config.orbit.distance, Config.orbit.minDistance, Config.orbit.maxDistance)),
    });
    this.playerPlane = new PlayerJet({
      kind: 'airliner',
      root: this.world.root,
      container,
      terrain: this.world.terrain,
      planes: this.airplanes,
      input: this.input,
      player: this.player,
      orbit: this.orbit,
      canBoard: () => this.player.active && !this.player.inVehicle && !this.cameraController.isFreeFly && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.planeRider.riding && !this.playerJet.riding,
      prompt: (text) => this.ridePrompt.set(text),
      toast: (text, ms) => this.toast.show(text, ms ?? 3000),
      crashFx: () => this.crashFx(),
      onRide: (on) => (on ? this.orbit.setTarget(this.player, 75, 30, 260) : this.orbit.setTarget(this.player, Config.orbit.distance, Config.orbit.minDistance, Config.orbit.maxDistance)),
    });
    this.hud.setLocked(this.input.gameplayActive);

    bootMark('EVC Agro Research Institute');
    // --- vehicles: none are placed by hand any more. Every vehicle is created by TrafficManager WITH a driver. ---
    this.vehicles = new VehicleManager({
      vehicle: { physics, terrain: this.world.terrain, origin: this.world.origin, scene: this.scene, bus, inTunnel: (x, y, z) => this.world.tunnelHoles.contains(x, y, z) },
      terrainPhysics: this.world.terrainPhysics,
      input: this.input,
      player: this.player,
      orbit: this.orbit,
      hud: this.hud,
      vehicleHud: new VehicleHUD(container),
      suprimHud: new SuprimHUD(container),
      toast: (t) => this.toast.show(t, 3200),
      project: this.project,
      onDriverEjected: (person, door, car) => {
        // a driver pulled out of his car does not run: he tries to get it back (a person thrown out otherwise runs away)
        if (car) {
          this.people.adopt(person, door, 'idle');
          this.people.startRetake(person, car);
        } else this.people.adopt(person, door, 'flee');
      },
    });

    bootMark('vehicles');
    // --- people + traffic (STAGE 9) ---
    const graph = new RoadGraph(roads);
    this.people = new PeopleManager({ scene: this.scene, terrain: this.world.terrain, origin: this.world.origin, graph, vehicles: this.vehicles, player: this.player });
    this.people.setStations(this.rail, this.trains); // people walk to the stations, climb the stairs and board / leave the trains
    bootMark('people + traffic');
    // --- Crop fields (table FarmFields.ts): crops, trees and props + REAL farmers (people) and machines (vehicles) at work, streamed around the player ---
    this.farm = new FarmManager({ root: this.world.root, terrain: this.world.terrain, playerWorld: (out) => this.focusWorld(out), people: this.people, vehicles: this.vehicles, container, isMuted: () => this.voice?.isMuted ?? false });
    this.busStops = new BusStops({ scene: this.scene, origin: this.world.origin, terrain: this.world.terrain, graph, sites: this.world.terrain.sites });
    this.trafficSignals = new TrafficSignals(graph);
    this.trafficLights = new TrafficLightLayer(this.world.root, this.trafficSignals);
    this.j1Masts = new J1SignalMasts(this.world.root, this.trafficSignals);
    this.traffic = new TrafficManager({ graph, plan: new CityPlan(this.world.terrain.sites), vehicles: this.vehicles, people: this.people, player: this.player, terrainPhysics: this.world.terrainPhysics, stops: this.busStops, signals: this.trafficSignals });
    this.vehicles.setPeople(this.people);
    this.people.onRetake = (p, car) => this.traffic.resume(car, p); // the owner of a stolen car got it back: he drives off again
    bootMark('Crop fields');
    // --- Gold economy: accidents (vehicle crash / run over people) are fined, killing a criminal is rewarded ---
    this.economy = new Economy(container);
    // cargo truck job + safe-driving bonus (Jobs.ts): any fine restarts the safe-driving round
    this.jobs = new Jobs({ parent: container, input: this.input, economy: this.economy, vehicles: this.vehicles, sites: this.world.terrain.sites });
    this.economy.onFine = () => this.jobs.notifyFine();
    // passenger fare, race, farm work, plant income (Extras.ts)
    this.extras = new Extras({
      parent: container, input: this.input, economy: this.economy, vehicles: this.vehicles,
      depots: () => this.jobs.depots, stops: () => this.mapStops, fieldAt: (x, z) => this.farm.info(x, z), cargoBusy: () => this.jobs.busy,
    });
    this.vehicles.onPersonHit = (p, died) => this.economy.personHit(p, died);
    // stations: fuel / charge cost Gold; fuel delivered from the mine to the main station earns the bonus
    this.vehicles.payGold = (amount, reason) => this.economy.buy(amount, reason);
    this.vehicles.bonusGold = (amount, reason) => this.economy.bonus(amount, reason);
    this.vehicles.goldBalance = () => this.economy.balance;
    this.vehicles.fineGold = (amount, reason) => this.economy.fineGold(amount, reason);
    this.vehicles.setCrashHook((v, dv, speed) => this.onVehicleCrash(v, dv, speed));
    this.people.onCriminalKilled = () => this.economy.criminalKilled(this.combat.wanted.stars); // the bounty grows with the wanted stars
    this.mapStops = this.busStops.stops.filter((b) => b.dir === 1);

    bootMark('Gold economy');
    // --- guns (left mouse = shoot, right mouse = aim, Q = next weapon) ---
    this.combat = new CombatSystem({
      scene: this.scene,
      camera: this.camera,
      input: this.input,
      physics,
      origin: this.world.origin,
      player: this.player,
      orbit: this.orbit,
      people: this.people,
      vehicles: this.vehicles,
      hud: this.hud,
      controlledWorld: (out) => {
        const heli = this.helis?.pilot;
        if (heli) return heli.getWorldPosition(out);
        const boat = this.boats?.skipper;
        if (boat) return boat.getWorldPosition(out);
        const drv = this.vehicles.driver;
        return drv ? drv.getWorldPosition(out) : this.player.getWorldPosition(out);
      },
      controlledBody: () => this.helis?.pilot?.body ?? this.boats?.skipper?.body ?? this.vehicles.driver?.body ?? this.player.body,
      notify: (text) => this.toast?.show(text, 2600),
      // HUNTING (Roktim 2026-12-07): bullets hit animals, flying birds and fish
      hunt: (ox, oy, oz, dx, dy, dz, maxT) => {
        const an = this.animals?.rayHit(ox, oy, oz, dx, dy, dz, maxT) ?? null;
        const bd = this.birds?.rayHit(ox, oy, oz, dx, dy, dz, an ? an.t : maxT) ?? null;
        if (bd) return { t: bd.t, name: bd.name, kill: () => { this.birds.shoot(bd.id); this.huntKilled(bd.name, true, 0.6); return true; } };
        if (an) return { t: an.t, name: an.name, kill: (dmg) => { const died = this.animals.shoot(an.id, dmg, ox, oz); if (died) this.huntKilled(an.name, false, 0); return died; } };
        return null;
      },
    });
    this.police = new PolicePursuitManager({
      graph, vehicles: this.vehicles, people: this.people, wanted: this.combat.wanted,
      terrainPhysics: this.world.terrainPhysics, terrain: this.world.terrain, player: this.player,
    });
    this.people.setCombat(this.combat.hooks);
    this.treeDestruction = new TreeDestruction({ scene: this.scene, origin: this.world.origin, bus, physics: this.world.treePhysics, puff: (w) => this.explosions.smoke(w, 0.8) });
    this.vehicles.setTrees(this.treeDestruction);
    this.explosions = new Explosions({
      trees: this.treeDestruction,
      scene: this.scene, origin: this.world.origin, terrain: this.world.terrain, people: this.people, vehicles: this.vehicles,
      effects: this.combat.effects, listener: (out) => this.controlledWorld(out),
    });
    this.vehicles.setFx(this.explosions);
    bus.on('origin:shift', ({ dx, dz }) => this.combat.shift(dx, dz));

    bootMark('guns');
    // --- helicopter (parked next to the spawn point; F to get in, H to start the engine) ---
    this.helis = new HelicopterManager({
      heli: { physics, terrain: this.world.terrain, origin: this.world.origin, scene: this.scene, bus },
      terrainPhysics: this.world.terrainPhysics,
      input: this.input,
      player: this.player,
      orbit: this.orbit,
      hud: this.hud,
      vehicles: this.vehicles,
      helicopterHud: new HelicopterHUD(container),
      project: this.project,
      crashFx: () => this.crashFx(),
      toast: (text, ms) => this.toast.show(text, ms ?? 3000),
    });

    bootMark('helicopter');
    // --- SELL HUBS: the small bazaars where a pickup load is sold, moved onto real roads (they need the road network, so before anything that lists places) ---
    this.sellHubs = new SellHubs({ root: this.world.root, roads: this.world.terrain.roads.roads, heightAt: (x, z) => this.world.terrain.heightAt(x, z) });
    this.hubMarks = this.sellHubs.markers();
    // --- N menu: every vehicle (incl. the tank and the helicopter), brought next to the player ---
    this.vehicleMenu = new VehicleMenu(
      container,
      (['sedan', 'jeep', 'potato', 'potatoz', 'hypercar', 'evhypar', 'suprim', 'pickup', 'rickshaw', 'auto', 'bus', 'truck', 'tanker', 'tractor', 'combine', 'tank'] as const)
        .map((id) => ({ id: id as string, label: SPECS[id].nameBn }))
        .concat([{ id: 'heli', label: HELI.nameBn }, { id: 'speedboat', label: BOAT.nameBn }]),
      (id) => this.summonVehicle(id),
      this.renderer.domElement,
      () => !!this.vehicles.driver?.spec.amphibious || (this.player.swimming && !this.player.inVehicle), // N = flight mode while driving the Suprim; N = speedboat while swimming (handled in the key code)
    );

    bootMark('N menu');
    // --- 0 key: type X and Z, the player (on foot only) is taken there. Made AFTER the N menu: while that menu is open it keeps the 0 key ---
    this.gotoPanel = new GotoPanel(
      container,
      (x, z, elev) => this.gotoPosition(x, z, elev),
      this.renderer.domElement,
      () =>
        !this.player.active || this.player.inVehicle || this.cameraController.isFreeFly || !!this.vehicles.driver || !!this.helis.pilot || !!this.boats.skipper ||
        this.trainRider.riding || this.planeRider.riding || this.anyJetRiding || this.mall.inside || this.library.inside || this.agro.inside ||
        this.settingsMenu.isOpen || this.exportPanel.isOpen || this.missions.isOpen || this.vehicleMenu.isOpen || this.fishMarket?.isOpen,
      () => {
        const p = this.player.getWorldPosition(new THREE.Vector3());
        return { x: p.x, y: p.y, z: p.z };
      },
      '📍 এই সুবিধা শুধু হেঁটে চলার সময় কাজ করে — আগে যানবাহন/ভবন থেকে বেরিয়ে আসুন।',
      (t) => this.toast.show(t, 3400),
      this.gotoPlaces(),
    );

    // --- the always-on site map (top-right) ---
    this.cityPlan = new CityPlan(this.world.terrain.sites);
    this.mapStations.push(...tunnelBays.map((b) => ({ x: b.x, z: b.z, kind: b.kind }))); // tunnel lay-bys
    this.minimap = new Minimap(container, this.world.seed.value, this.world.terrain.sites, this.cityPlan, this.rail, this.world.terrain.roads);
    this.minimap.onFullChange = (open) => {
      // the full map needs the free mouse (wheel zoom, wheel-click move); give it back to the game when it closes
      if (open) {
        if (document.pointerLockElement) document.exitPointerLock();
      } else if (!window.matchMedia?.('(pointer: coarse)').matches) {
        try {
          const p = (this.renderer.domElement as HTMLElement & { requestPointerLock(): Promise<void> | void }).requestPointerLock();
          if (p && typeof (p as Promise<void>).catch === 'function') (p as Promise<void>).catch(() => undefined);
        } catch {
          /* refused: the first click on the game locks it again */
        }
      }
    };
    this.missions = new MissionManager({ parent: container, lockTarget: this.renderer.domElement, chipTop: () => this.minimap.infoBottom, toast: (t, ms) => this.toast.show(t, ms ?? 3400),
      stage: { enter: () => this.evlab.enterStage(), end: () => this.evlab.endPresentation(), mood: (m) => this.evlab.setMood(m) } });
    this.missionMarkers = new MissionMarkers(this.world.root, (x, z) => this.world.terrain.heightAt(x, z));
    this.crime = new CrimeMissions({
      parent: container, lockTarget: this.renderer.domElement, root: this.world.root,
      groundAt: (x, z) => this.world.terrain.heightAt(x, z),
      canStand: (x, z) => this.people.canStand(x, z),
      player: (out) => this.focusWorld(out),
      busy: () => !this.player.active || this.cameraController.isFreeFly || this.missions.isOpen || this.vehicleMenu.isOpen || this.settingsMenu.isOpen || this.fishMarket.isOpen || this.mall.inside || this.library.inside || this.agro.inside || !!this.helis.pilot || this.trainRider.riding || this.planeRider.riding || this.anyJetRiding,
      pressedE: () => this.input.wasPressed('KeyE'),
      toast: (t, ms) => this.toast.show(t, ms ?? 3400),
      reward: (g, why) => this.economy.bonus(g, why),
      spawnCriminal: (x, z) => this.people.spawnMissionCriminal(x, z, CRIMINAL_LOOK) as unknown as CrimePerson,
      woundCriminal: (p) => this.people.woundPerson(p as unknown as import('../people/Person').Person),
      spawnPolice: (x, z, tx, tz) => this.people.spawnPoliceRunner(x, z, tx, tz) as unknown as CrimePerson,
      removePerson: (p) => this.people.dispose(p as unknown as import('../people/Person').Person),
      spawnVip: (x, z, yaw) => {
        const base = SPECS.hypercar;
        const v = this.vehicles.park({ ...base, look: { ...base.look, body: 0x0b0b10 } }, x, z, yaw);
        const car: VipCar = {
          pos: (out) => v.getWorldPosition(out),
          speed: () => v.forwardSpeed,
          ok: () => v.state === 'ok',
          alive: () => this.vehicles.vehicles.includes(v),
          driven: () => this.vehicles.driver === v,
        };
        (car as VipCar & { v: Vehicle }).v = v;
        return car;
      },
      spawnGunman: (x, z, i) => this.people.spawnGunman(x, z, { ...CRIMINAL_LOOK, shirt: [0x20242b, 0x2f3b22, 0x3a2a20][i % 3], headwearColor: 0x111111, beard: i % 2 === 0 }, i % 3 === 0 ? 'smg' : 'pistol') as unknown as CrimePerson,
      rouse: (p) => this.people.rouse(p as unknown as import('../people/Person').Person),
      spawnGuardCar: (x, z, yaw) => {
        const base = SPECS.sedan;
        const v = this.vehicles.park({ ...base, look: { ...base.look, body: 0x15161a } }, x, z, yaw);
        return () => { if (this.vehicles.driver === v) v.persistent = false; else if (this.vehicles.vehicles.includes(v)) this.vehicles.remove(v); };
      },
      removeVip: (car) => {
        const v = (car as VipCar & { v?: Vehicle }).v;
        if (!v) return;
        if (this.vehicles.driver === v) { v.persistent = false; return; } // the player is still sitting in it: he may keep driving it
        this.vehicles.remove(v);
      },
    });
    this.fishingZone = new FishingZone({
      root: this.world.root, physics, origin: () => this.world.origin.origin, heightAt: (x, z) => this.world.terrain.heightAt(x, z),
      player: (out) => this.focusWorld(out), playerModel: () => this.player.model.root, pressed: (c) => this.input.wasPressed(c),
      toast: (t, ms) => this.toast.show(t, ms ?? 3000), parent: container,
    });
    this.fishTrade = new FishTrade({
      parent: container, root: this.world.root, economy: this.economy, vehicles: this.vehicles, roads: this.world.terrain.roads.roads,
      route: (ax, az, bx, bz) => (this.routeGuide ??= new RouteGuide(this.world.terrain.roads.roads)).find(ax, az, bx, bz),
      heightAt: (x, z) => this.world.terrain.heightAt(x, z), now: () => this.time.elapsed,
    });
    this.combat.meleeExtra = (x, z, dx, dz, reach, power) => this.fishingZone.melee(x, z, dx, dz, reach, power);
    this.combat.onPlayerDamaged = (dmg) => this.crime.hurt(dmg, !!this.vehicles.driver);
    this.race = new RaceSystem({ parent: container, root: this.world.root, graph, toast: (t, ms) => this.toast.show(t, ms ?? 3400), begin: (c) => this.beginRace(c), go: () => { for (const v of this.raceCars) if (v.ai) v.ai.hold = false; }, clear: () => this.clearRacers() });
    // the parked fleet (see EVLAB_SLOTS): the helicopter stands on its pad in the EVLAB parking lot
    {
      const h = this.fleetSlot(30, 0, 0); // the helicopter stands a bit apart, at the far end of the row
      this.helis.spawn(new THREE.Vector3(h.x, this.world.terrain.heightAt(h.x, h.z) + 1.5, h.z), h.yaw);
    }
    bootMark('0 key');
    // --- boats: one on the nearest deep water to the spawn point (sea / lake / river), one on the biggest lake ---
    this.boats = new BoatManager({
      boat: { physics, terrain: this.world.terrain, origin: this.world.origin, scene: this.scene, bus },
      terrainPhysics: this.world.terrainPhysics,
      input: this.input,
      player: this.player,
      orbit: this.orbit,
      hud: this.hud,
      boatHud: new BoatHUD(container),
      busy: () => !!this.vehicles.driver || !!this.helis.pilot,
      project: this.project,
    });
    this.spawnBoats();
    this.ships = new ShipManager({ root: this.world.root, physics, origin: this.world.origin, player: this.player, toast: (t) => this.toast.show(t, 3600) }); // the port's ships: the passenger ferry and the container ship sail in, berth at the container quay, sail out
    this.lakeTree = new LakeTree(this.world.root, this.world.terrain);

    this.birds = new BirdManager(this.world.root, this.world.terrain, this.world.seed.value);
    this.animals = new AnimalManager(this.world.root, this.world.terrain, this.world.seed.value);
    this.garrison = new ArmyGarrison({ terrain: this.world.terrain, people: this.people, vehicles: this.vehicles, helis: this.helis, playerWorld: (out) => this.controlledWorld(out) });
    this.cargo = new CargoSystem({ parent: container, vehicles: this.vehicles, now: () => this.time.elapsed, toast: (t) => this.toast?.show(t, 3400), ice: () => this.fishing?.profile.hasIce ?? false });
    this.fishing = new Fishing({
      gate: () => { const p = this.player.getWorldPosition(this.huntPos); return this.cargo.fishGate(p.x, p.z); },
      stow: (sp, kg) => { const p = this.player.getWorldPosition(this.huntPos); return this.cargo.stowFish(p.x, p.z, sp, kg); },
      loadChip: () => { const p = this.player.getWorldPosition(this.huntPos); return this.cargo.loadChip(p.x, p.z); },
      root: this.world.root, terrain: this.world.terrain, playerModelRoot: this.player.model.root, origin: () => this.world.origin.origin,
      holdRod: (r, l) => this.player.model.holdRod(r, l), releaseRod: () => this.player.model.releaseRod(),
      lure: (x, z) => this.animals.lureAt(x, z), catchFish: (x, z) => this.animals.catchFish(x, z), schoolAt: (x, z) => this.animals.schoolAt(x, z),
      baitFish: (x, y, z, p, m) => this.animals.baitFish(x, y, z, p, m), baitRelease: () => this.animals.releaseBait(), notify: (t) => this.toast?.show(t, 3600),
      parent: container, hours: () => this.environment.hours, rain: () => this.weather?.intensity ?? 0, now: () => this.time.elapsed,
    });
    this.fishMarket = new FishMarketUI({
      parent: container, profile: this.fishing.profile, lockTarget: this.renderer.domElement,
      now: () => this.time.elapsed,
      playerXZ: () => { const p = this.player.getWorldPosition(new THREE.Vector3()); return { x: p.x, z: p.z }; },
      balance: () => this.economy.balance,
      earn: (g, why) => this.economy.bonus(g, why),
      spend: (g, why) => { this.economy.buy(g, why); },
      toast: (t) => this.toast?.show(t, 3200),
      blocked: () => !this.player.active || this.player.inVehicle || this.player.swimming || !!this.vehicles.driver || !!this.helis.pilot || !!this.boats.skipper || this.trainRider.riding || this.planeRider.riding || this.anyJetRiding || this.cameraController.isFreeFly || this.mall.inside || this.library.inside || this.agro.inside || this.vehicleMenu.isOpen || this.settingsMenu.isOpen || this.missions.isOpen,
      changed: () => this.fishing.refresh(),
      hunt: this.huntBag,
      cargo: this.cargo,
    });
    // Save game: the hunting bag and the fishing kit (rod, baits, basket, records) come back from the save and go into the next one.
    this.huntBag.restore(storedProgress('evc.hunt.v1'), this.time.elapsed);
    this.fishing.profile.restore(storedProgress('evc.fish.v1'), this.time.elapsed);
    registerProgress('evc.hunt.v1', () => this.huntBag.serialize(this.time.elapsed));
    registerProgress('evc.fish.v1', () => this.fishing.profile.serialize(this.time.elapsed));
    this.voice = new VoiceManager(new Subtitles(container));
    this.streetVoices = new StreetVoices({
      people: () => this.people.onFoot,
      player: () => this.world.playerWorld,
      busy: () => this.voice.busy,
      muted: () => this.voice.isMuted,
      show: (t) => this.toast?.show(t, 2800),
    });
    this.emergency = new EmergencyServices({
      route: (ax, az, bx, bz) => (this.routeGuide ??= new RouteGuide(this.world.terrain.roads.roads)).find(ax, az, bx, bz),
      ambulanceBases: emergencySpots().filter((e) => e.spec.id === 'ambulance'),
      fireBases: BUILDING_PLACEMENTS.filter((p) => p.id === 'fire_station'),
      vehicles: this.vehicles, people: this.people, terrain: this.world.terrain, root: this.world.root,
      playerWorld: (out) => this.controlledWorld(out), toast: (t, ms) => this.toast?.show(t, ms ?? 2600),
      hospital: { x: -709.7, z: 143.5 }, // EVCity: the city hospital in its plot beside SH-25 (PlacementsPlots.ts)
      origin: () => this.world.origin.origin,
    });
    bootMark('boats');
    // --- SWTP + STP engineering plants (walls / tanks are solid; Y = narrated camera tour) ---
    const infraSites = this.world.terrain.infra;
    this.infra = new LazyInfra({
      root: this.world.root,
      physics,
      origin: this.world.origin,
      terrain: this.world.terrain,
      input: this.input,
      voice: this.voice,
      container,
      playerWorld: (out) => this.focusWorld(out),
      clock: () => this.airplanes.time,
      lazy: true, // sites are built when the player comes near (fast start-up)
      canStart: () => !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.planeRider.riding && !this.playerJet.riding && !this.mall.inside && !this.library.inside && !this.agro.inside,
    }, infraSites.length, infraSites.map((s) => ({ id: s.id, name: s.nameBn, color: s.color, mark: s.mark, category: '', stops: 0 })));
    // the tour owns the camera: park the player (free-fly mode) while it runs, bring the player camera back afterwards
    this.infra.onTour = (active) => {
      this.tour.setTouring(active);
      if (active && !this.cameraController.isFreeFly) {
        this.toggleFreeFly();
        this.infraFreeFly = true;
      } else if (!active && this.infraFreeFly) {
        if (this.cameraController.isFreeFly) this.toggleFreeFly();
        this.infraFreeFly = false;
      }
    };
    this.trainAnnouncer = new TrainAnnouncer(this.trains.fleet, this.rail, (key, text) => this.voice.speakAnnouncement(key, text));
    // the helicopter shoots BULLETS only (no bombs, no rockets)
    this.helicopterGuns = new HelicopterGuns({ input: this.input, origin: this.world.origin, physics, people: this.people, vehicles: this.vehicles, effects: this.combat.effects, audio: this.combat.audio, getPilot: () => this.helis.pilot, camera: this.camera });
    this.police.setHelicopters(this.helis);
    this.tankCannon = new TankCannon({
      scene: this.scene, camera: this.camera, input: this.input, orbit: this.orbit, physics, origin: this.world.origin,
      terrain: this.world.terrain, people: this.people, vehicles: this.vehicles, explosions: this.explosions,
    });
    // a war tank is parked next to the helicopter (F to get in; left mouse button fires the cannon)
    const tk = this.fleetSlot(14.5, 0, 0);
    this.vehicles.setTankHome(tk.x, tk.z, tk.yaw);
    // one parked, driverless copy of every road vehicle waits in the EVLAB PARKING lot (F to get in): the small ones nose-in to the road
    // (row A), the bus along the road behind them (row B)
    // 2026-11-21: the fleet stands at X -308 Z -67, noses to the J1-S 8-lane road (ONE row, all nose to the road: 6 small vehicles, bus, tank; the helicopter a bit apart at the end). Rows behind it ran into the mall glass wall (mall is only ~20 m away).
    const park = (spec: typeof SEDAN, lat: number, back: number, turn: number) => ({ spec, ...this.fleetSlot(lat, back, turn) });
    this.vehicles.setParked([
      park(RICKSHAW, -20, 0, 0), park(AUTO, -15.5, 0, 0),
      park(SEDAN, -11, 0, 0), park(JEEP, -6.5, 0, 0), park(HYPERCAR, -2, 0, 0), park(EVHYPAR, 2.5, 0, 0),
      park(BUS, 8, 0, 0),
    ]);
    // REAL ambulances (hospital, clinic) and police cars (thana) parked in front of the original buildings; built only while the player is within 160 m
    this.vehicles.addParkedNear(emergencySpots().map((e) => ({ spec: e.spec, x: e.x, z: e.z, yaw: e.yaw, body: e.body, decorate: e.police ? addPoliceLivery : undefined })), 160);
    this.tour = new TourManager({ container, infra: this.infra });
    bus.on('camera:locked', ({ locked }) => this.hud.setLocked(locked));

    bootMark('SWTP + STP engineering plants');
    // --- settings menu: everything that used to clutter the screen can be switched on here ---
    this.waterFx = new WaterFX({
      root: this.world.root,
      camera: this.camera,
      terrain: this.world.terrain,
      terrainMaterials: this.world.terrainMaterials,
      environment: this.environment,
      water: this.world.water,
      container,
      pxHeight: () => this.renderer.domElement.height,
    });
    this.waterFx.setQuality(this.hudSettings.values.waterQuality);
    this.weather = new WeatherSystem({
      scene: this.scene,
      environment: this.environment,
      water: this.world.water,
      dayLen: (Config.environment.dayNight.dayMinutes + Config.environment.dayNight.nightMinutes) * 60,
      groundAt: (x, z) => this.world.terrain.heightAt(x, z),
    });
    this.oxygenHud = new OxygenHUD(container);
    this.settingsMenu = new SettingsMenu(
      container,
      {
        getTimeMode: () => this.environment.timeMode,
        setTimeMode: (m) => this.setTimeMode(m),
        getMuted: () => this.voice.isMuted,
        setMuted: (m) => this.setMuted(m),
        getMapZoom: () => this.minimap.zoomLevel,
        setMapZoom: (z) => this.setMapZoom(z),
        getDebug: () => this.debug.isVisible,
        setDebug: (on) => this.debug.setVisible(on),
        getPerf: () => this.perf.isVisible,
        setPerf: (on) => this.perf.setVisible(on),
        getShadow: () => ({ choice: this.shadows.choice, level: this.shadows.level }),
        setShadow: (c) => {
          this.shadows.setChoice(c);
          this.toast?.show(`🌑 ছায়া: ${c === 'auto' ? `অটো (এখন ${SHADOW_NAMES_BN[this.shadows.level]})` : SHADOW_NAMES_BN[this.shadows.level]}`, 2600);
        },
        getGold: () => this.economy.balance,
      },
      this.hudSettings,
      this.renderer.domElement,
    );
    // EXPORT: GIS layers (shapefile / GeoJSON) and a 3D file (glb / obj) of the area around the camera; button next to the settings gear (src/export)
    this.exportPanel = new ExportPanel(container, {
      terrain: this.world.terrain,
      scene: this.scene,
      cameraPos: () => this.camera.position,
      cameraWorld: () => this.world.playerWorld,
      lockTarget: this.renderer.domElement,
    });
    this.photo360 = new Photo360(container, {
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      getTimeMode: () => this.environment.timeMode,
      setTimeMode: (m) => this.environment.setTimeMode(m),
      toast: (t, ms) => this.toast.show(t, ms ?? 3000),
      lockTarget: this.renderer.domElement,
    });
    this.videoRecorder = new VideoRecorder(container, {
      source: () => this.renderer.domElement,
      toast: (t, ms) => this.toast.show(t, ms ?? 3000),
      lockTarget: this.renderer.domElement,
    });
    this.hudSettings.onChange(() => this.applyHudOptions());
    this.applyHudOptions();
    this.minimap.setZoom(this.hudSettings.values.mapZoom);
    if (this.hudSettings.values.muted) this.setMuted(true);

    window.addEventListener('resize', this.onResize);
    this.loop = new GameLoop(this.time, this.fixedUpdate, this.render);
    this.loop.maxFps = Q.fpsCap;
    // WebGL context lost (iOS memory pressure, GPU reset): stop drawing, show a message, restart when the browser gives the context back
    this.ctxGuard = new ContextGuard(this.renderer.domElement, container, () => this.loop.stop(), () => {
      if (this.started && !document.hidden) this.loop.start();
    });
    // tab hidden / screen locked: no simulation, no drawing, audio and voice paused
    this.unbindVisibility = bindVisibility(
      () => this.loop.stop(),
      () => {
        if (this.started && !this.ctxGuard.isLost) this.loop.start();
      },
    );
    bootMark('settings menu + loop setup');
    this.applyRenderScale(); // the preset's pixel-ratio cap and pixel budget
  }

  /** One model of every vehicle and person type, kept alive on purpose: disposing them would let three drop the compiled shader programs again. */
  private warmModels: { dispose(): void }[] = [];

  /**
   * Compiles the shaders of every vehicle and person type (and of the world) while the splash is still showing, so the first car or
   * pedestrian that comes into view does not freeze the game for a moment. Only an optimisation: a failure is ignored.
   */
  async warmUp(): Promise<void> {
    const group = new THREE.Group();
    for (const spec of Object.values(SPECS)) {
      const m = new VehicleModel(spec);
      this.warmModels.push(m);
      group.add(m.root);
    }
    group.add(new PersonModel(ENGINEER_LOOK).root); // people share their materials / geometry: nothing to dispose
    this.scene.add(group);
    try {
      await this.renderer.compileAsync(this.scene, this.camera);
      bootMark('shader warm-up (compileAsync)');
    } catch (e) {
      console.warn('[EVCity] shader warm-up skipped:', e);
    } finally {
      this.scene.remove(group);
    }
  }

  /** Resolves when the terrain around the player is in (or after `timeoutMs`): the splash waits for it so the first picture is not an empty field. */
  firstChunksReady(minChunks = 9, timeoutMs = 12000): Promise<void> {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const poll = (): void => {
        const ch = this.world.chunks;
        if (ch.loadedCount >= minChunks || (ch.loadedCount > 0 && ch.pendingCount === 0) || performance.now() - t0 > timeoutMs) resolve();
        else window.setTimeout(poll, 150);
      };
      poll();
    });
  }

  start(): void {
    this.bus.emit('engine:ready', undefined);
    this.started = true;
    if (!document.hidden) this.loop.start();
    void this.infra.load(); // the engineering sites' code (0.5 MB) is fetched now, after the first picture is up
    const tierName = { low: 'নিচু', medium: 'মাঝারি', high: 'উঁচু' }[Q.tier];
    this.toast.show(`⚙️ গ্রাফিক্স: ${tierName}${currentChoice() === 'auto' ? ' (অটো)' : ''} · Tab চেপে সেটিংস থেকে বদলানো যায়`, 4200);
  }

  /** 60 Hz. Physics (and later vehicle/AI logic) only. */
  private fixedUpdate = (dt: number): void => {
    this.ships.fixedUpdate(dt); // before the player: the ship carries whoever stands on it
    this.player.fixedUpdate(dt);
    this.traffic.fixedUpdate(dt);
    this.trains.fixedUpdate(dt);
    this.trainPhysics.fixedUpdate(dt, this.world.playerWorld.x, this.world.playerWorld.z);
    this.police.fixedUpdate(dt, this.controlledWorld(this.tmpPoliceFocus));
    this.vehicles.fixedUpdate(dt);
    this.helis.fixedUpdate(dt);
    this.boats.fixedUpdate(dt);
    this.physics.step();
    this.player.afterStep();
    this.vehicles.afterStep();
    this.helis.afterStep();
    this.boats.afterStep();
    this.checkTrainContacts();
  };

  /** Once per rendered frame. Order matters: input -> camera -> world streaming -> draw. */
  private render = (dt: number, alpha: number): void => {
    this.perf.frame(dt);
    if (this.renderQuality === 0) {
      // auto shadows react first (they are the cheapest thing to give up); the picture resolution only when the shadows are already off
      this.shadows.sample(dt, Q.fpsCap || 60);
      if (this.shadows.atFloor) this.dynRes.sample(dt);
      this.slowWatch?.sample(dt, this.shadows.level === 'off' && this.dynRes.scale <= Q.minScale + 0.001);
    }
    {
      // reels slow motion: the loop already ran this frame's physics at `used` speed; everything drawn / animated now slows with it
      const used = this.loop.timeScale;
      const drv = this.vehicles.driver;
      this.loop.timeScale = this.airCine.update(dt, drv, this.cameraController.isDriverView || this.cameraController.isFreeFly || !!this.helis.pilot || !!this.boats.skipper);
      dt *= used;
    }
    if (this.input.touchEnabled) {
      // mobile: pick the on-screen layout (joystick / steering wheel + pedals / flight buttons ...)
      const drv = this.vehicles.driver;
      const mode = this.cameraController.isFreeFly ? 'fly'
        : drv ? 'car'
        : this.helis.pilot || this.anyJetRiding ? 'air'
        : this.boats.skipper ? 'boat'
        : this.trainRider.riding || this.planeRider.riding ? 'ride'
        : 'foot';
      this.input.setTouchMode(mode, { amphibious: !!drv?.spec.amphibious, tank: drv?.spec.look.kind === 'tank' });
    }
    if (this.input.wasPressed('F3')) this.debug.toggle();
    if (this.input.wasPressed('F2')) this.perf.toggle();
    if (this.input.wasPressed('F9')) this.videoRecorder.toggle(); // video recorder panel / stop (the toolbar 🎥 button does the same)
    if (this.input.wasPressed('F8')) this.photo360.toggle(); // 360 degree photo panel (the toolbar camera button does the same)
    if (this.input.wasPressed('KeyM')) this.setMuted(!this.voice.isMuted);
    if (this.input.wasPressed('Tab')) this.settingsMenu.toggle(); // the settings menu (the gear button does the same)
    if (this.input.wasPressed('Digit1')) this.world.terrainMaterials.setWireframe(!this.world.terrainMaterials.isWireframe);
    if (this.input.wasPressed('Digit2')) this.world.terrainMaterials.setLodColors(!this.world.terrainMaterials.isLodColors);
    if (this.input.wasPressed('Digit4')) this.railDebug.toggle();
    if (this.input.wasPressed('Digit5')) this.plotLayer.toggle(); // city plots (green = plot, grey = tiny leftover)
    if (this.input.wasPressed('Digit3')) this.roadCentre.toggle(); // Road Central Line debug layer (planned centrelines, not roads)
    // \ : time mode: day-night cycle -> always night -> always day (the settings menu has buttons for the same)
    if (this.input.wasPressed('Backslash')) {
      const order: TimeMode[] = ['cycle', 'night', 'day'];
      this.setTimeMode(order[(order.indexOf(this.environment.timeMode) + 1) % order.length]);
    }

    // V: switch between the player camera and the free-fly debug camera. T (free-fly): bring the player here.
    // N while swimming: a speedboat comes and the player is behind the wheel (no menu)
    if (this.input.wasPressed('KeyN') && this.player.swimming && !this.player.inVehicle && !this.vehicleMenu.isOpen) {
      const err = this.callSpeedboat();
      if (err) this.toast.show(err, 4000);
    }
    this.input.enterAsF = !this.race.startPromptShown; // Enter = F (get in / out), except at the race start where Enter starts the race
    this.huntLoadKey(); // F next to a carcass loads it on the pickup (before F boards a vehicle)
    if (!this.trainRider.handleKeys() && !this.playerJet.handleKeys() && !this.playerPlane.handleKeys() && !this.planeRider.handleKeys() && !this.boats.handleKeys() && !this.helis.handleKeys()) this.vehicles.handleKeys();
    // P (while driving): camera at the driver's real eye position, P again: back to the chase camera. P (on foot): the player's own eyes (first person), P again: back to the orbit camera
    if (this.input.wasPressed('KeyP')) {
      if (this.fpActive) this.setFirstPerson(false);
      else if (this.vehicles.driver || this.cameraController.isDriverView) this.setDriverView(!this.cameraController.isDriverView);
      else if (this.canFirstPerson()) this.setFirstPerson(true);
    }
    // C (on a train): next passenger camera. ` (Backquote): render quality normal / high / 4K
    if (this.trainRider.riding && this.cameraController.isTrainView && this.input.wasPressed('KeyC')) this.toast.show('🎥 ' + TRAIN_VIEW_NAMES[this.trainCam.next()], 2200);
    // C while driving a car (Z for the amphibious Suprim, where C = dive): next reels camera
    {
      const d = this.vehicles.driver;
      if (d && !this.cameraController.isDriverView && !this.cameraController.isFreeFly && !this.helis.pilot && !this.boats.skipper && this.input.wasPressed(d.spec.amphibious ? 'KeyZ' : 'KeyC')) {
        if (this.airCine.isActive) { this.airCine.cancel(); this.loop.timeScale = 1; this.cameraController.exitVehicleView(); } else this.cycleVehicleView();
      }
      if (d && this.input.wasPressed('KeyJ')) this.airCine.toggle();
      if (this.cameraController.isVehicleView && (!d || this.cameraController.isFreeFly || this.helis.pilot || this.boats.skipper)) this.cameraController.exitVehicleView();
    }
    if (this.input.wasPressed('Backquote')) this.cycleRenderQuality();
    if (this.cameraController.isDriverView && (!this.vehicles.driver || this.cameraController.isFreeFly || this.helis.pilot || this.boats.skipper)) this.setDriverView(false);
    // first person ends by itself in any vehicle (heli, boat, train, plane, car), in free-fly, while swimming and while the ground loads: you come back to the orbit camera (P again to return)
    if (this.fpActive && !(this.cameraController.isFirstPerson && this.canFirstPerson())) {
      const swam = this.player.active && !this.player.inVehicle && this.player.swimming;
      this.setFirstPerson(false);
      if (swam) this.toast.show(bn.camera.firstPersonSwim, 2600);
    }
    if (this.input.wasPressed('KeyV') && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.planeRider.riding && !this.anyJetRiding) this.toggleFreeFly();
    if (this.cameraController.isFreeFly && this.input.wasPressed('KeyT')) {
      this.world.origin.toWorld(this.camera.position, this.tmpVec);
      this.player.teleportTo(this.tmpVec);
      this.toggleFreeFly();
    }

    // ; (semicolon): go to the army camp (on foot only): you stand just inside the main gate
    if (this.input.wasPressed('Semicolon') && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.planeRider.riding && !this.anyJetRiding && !this.cameraController.isFreeFly) {
      const g = this.army.spawns.gate;
      this.player.teleportTo(this.tmpVec.set(g.x, this.world.terrain.army.floorY + 3, g.z));
    }

    // J: go to the airport (on foot only): stand next to the helipad, the terminal and the runway are right there
    if (this.input.wasPressed('KeyJ') && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.planeRider.riding && !this.anyJetRiding && !this.cameraController.isFreeFly) {
      // Our Bogura: in front of the terminal, the passenger jet you can fly is at gate 0, the fighter jet on the military apron to the east
      const c = this.airplanes.airport('old').curb;
      this.player.teleportTo(this.tmpVec.set(c.x, this.world.terrain.airport.floorY + 3, c.z));
      this.toast.show('✈ বিমানবন্দর: সামনে যাত্রীবাহী বিমান (F), পূর্ব দিকে সামরিক এপ্রনে ফাইটার জেট', 4500);
    }

    // ' (apostrophe): go to the SEA AIRPORT (on foot only): you stand in front of the terminal, the shuttle airliner and the fighters are right there
    if (this.input.wasPressed('Quote') && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.planeRider.riding && !this.anyJetRiding && !this.cameraController.isFreeFly) {
      const c = this.airplanes.airport('sea').curb;
      this.player.teleportTo(this.tmpVec.set(c.x, this.world.terrain.airportSea.floorY + 3, c.z));
    }

    // [ (BracketLeft): go to the EVC Agro institute (on foot only): you stand on the driveway in front of the entrance.
    // 2026-12-12: this was K, but K is the FISHING key (cast / strike / reel in), so pressing K at the water also threw you to the institute: K = fish only now.
    if (this.input.wasPressed('BracketLeft') && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.planeRider.riding && !this.playerJet.riding && !this.cameraController.isFreeFly) {
      const e = this.agro.entrance;
      this.player.teleportTo(this.tmpVec.set(e.x, this.world.terrain.agro.floorY + 3, e.z));
    }

    // L: go to the safari park (on foot only): deer herds, tigers and lions hunt there; fish live in every river, lake and the sea
    if (this.input.wasPressed('KeyL') && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper && !this.trainRider.riding && !this.planeRider.riding && !this.anyJetRiding && !this.cameraController.isFreeFly) {
      const sp = this.animals.safariPark;
      this.player.teleportTo(this.tmpVec.set(sp.x, this.world.terrain.heightAt(sp.x, sp.z) + 3, sp.z));
    }

    this.player.update(dt, alpha);
    this.trainRider.update(dt); // a passenger moves with the seat of the train (after the trains moved, before the camera)
    setTrainViewer(this.camera.position.x + this.world.origin.origin.x, this.camera.position.z + this.world.origin.origin.z); // saloons are only drawn near the camera
    this.airplanes.update(dt);
    this.planeRider.update(); // a passenger moves with the seat of the plane (after the planes moved, before the camera)
    this.playerPlane.update(dt);
    this.playerJet.update(dt); // the jet the player flies (after the planes, before the camera)
    this.vehicles.update(alpha, this.world.playerWorld, dt);
    this.explosions.update(dt);
    this.treeDestruction.update(dt);
    this.lakeTree.update(performance.now() / 1000);
    this.busStops.update(dt, this.world.playerWorld);
    this.busStops.place();
    this.trafficSignals.now = this.time.elapsed;
    this.trafficLights.update();
    this.checkRedLight();
    this.economy.update(this.time.elapsed);
    this.jobs.update(dt);
    this.fishTrade.update(dt);
    { const cp = this.player.getWorldPosition(this.huntPos); this.cargo.update(dt, cp.x, cp.z, this.vehicles.driver); this.sellHubs.update(dt, cp.x, cp.z); }
    this.extras.update(dt, this.world.playerWorld);
    this.people.update(dt, this.world.playerWorld);
    this.traffic.update(dt, this.world.playerWorld);
    this.helis.update(dt, alpha, this.world.playerWorld);
    this.boats.update(dt, alpha, this.world.playerWorld);
    this.ships.update(dt, alpha, this.world.playerWorld);
    this.helicopterGuns.update(dt);
    const canShoot = this.player.active && !this.cameraController.isFreeFly && this.input.gameplayActive && this.player.ready && !this.player.swimming;
    this.mall.update(dt);
    this.power.update(dt);
    this.engBoundary.update();
    this.library.update(this.time.elapsed);
    this.evlab.update(this.time.elapsed, this.environment.hours);
    this.protoBuilding.update();
    this.placedBuildings.update();
    this.fillBuildings.update();
    this.plotYards.update();
    this.buildingInteract.update(dt);
    this.airport.update();
    this.airportSea.update();
    this.army.update();
    this.agro.update(dt);
    this.garrison.update(dt);
    this.streetVoices.update(dt);
    this.emergency.update(dt);
    this.farm.update(dt);
    this.infra.update(dt);
    this.combat.update(dt, canShoot && !this.vehicles.playerTank && !this.mall.inside && !this.agro.inside); // in the tank the left mouse button fires the cannon instead
    this.tankCannon.update(dt, canShoot && !this.mall.inside && !this.agro.inside);
    this.police.update(dt, this.controlledWorld(this.tmpPoliceFocus), this.time.elapsed);
    {
      // Suprim in submarine mode: the camera follows it under the water (under-water view: blue fog, light shafts) instead of staying above the surface
      const dv = this.vehicles.driver;
      const diving = !!dv && !!dv.spec.amphibious && dv.mode === 'dive' && dv.depth > 1.6;
      this.orbit.allowUnderwater = (this.player.active && !this.player.inVehicle && this.player.swimming) || diving;
      if (diving && this.orbit.elevation > 0.1) this.orbit.elevation += (0.1 - this.orbit.elevation) * Math.min(1, 3 * dt);
    }
    this.cameraController.update(dt);
    if (this.fpActive && this.cameraController.isFirstPerson) this.player.setLookFacing(this.firstPerson.heading); // the body faces where the eye looks
    this.infra.applyCamera(dt, this.camera); // a running plant tour owns the camera
    {
      // RAIN: clouds, falling rain, wet ground, sea storm (BEFORE the world / water / environment update); people and the player open umbrellas
      const shelter = this.mall.inside || this.agro.inside ? 1 : this.trainRider.riding ? 0.7 : 0;
      this.weather.update(dt, this.time.elapsed, this.camera, this.world.origin.origin.x, this.world.origin.origin.z, this.renderer.domElement.height, shelter);
      this.people.setRain(this.weather.intensity);
      CabinState.rain = this.weather.intensity; // wipers sweep while it rains
      this.player.model.setSunglasses(this.environment.lampOn < 0.4 && !this.mall.inside); // sunglasses by day only
      this.player.model.setUmbrella(this.weather.umbrellaWanted && this.hudSettings.values.rainUmbrella && this.player.active && !this.player.inVehicle && !shelter);
    }
    this.world.update(dt, this.time.elapsed, this.camera, this.cameraController.isFreeFly);
    this.birds.update(dt, this.time.elapsed, this.world.playerWorld);
    this.animals.update(dt, this.time.elapsed, this.world.playerWorld);
    {
      const o = this.world.origin.origin, c = this.camera.position;
      const lx = c.x + o.x, ly = c.y + (o.y ?? 0), lz = c.z + o.z;
      this.callRight.setFromMatrixColumn(this.camera.matrixWorld, 0);
      this.animalCalls.update(dt, lx, ly, lz, this.callRight.x, this.callRight.z, this.environment.hours, this.animals.animals,
        (fn) => this.birds.forEachNear(lx, ly, lz, 160, fn));
    }
    const fishFoot = !this.player.inVehicle && !this.player.swimming && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper;
    if (this.fishMarket.isOpen) { if (this.fishing.active) this.fishing.stop(); } // the H panel is open: no fishing under it
    else {
      if (this.input.wasPressed('KeyK')) this.fishing.press(fishFoot);
      if (this.input.wasPressed('KeyG') && fishFoot && !this.mall.inside && !this.library.inside && !this.agro.inside) this.fishing.cycleBait();
    }
    if (this.fishing.active && (this.player.horizSpeed > 1.5 || this.player.inVehicle || this.player.swimming)) this.fishing.stop();
    this.fishing.update(dt, this.time.elapsed, this.input.isDown('KeyK'));
    this.fishMarket.update(dt);
    this.huntPickup(dt, fishFoot);
    this.crime.update(dt);
    this.fishingZone.update(dt);
    if (this.input.wasPressed('KeyU')) {
      // U = full-screen map (wheel zoom, wheel-click move); Shift+U = the old minimap zoom cycle (N = the vehicle menu)
      if (this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight')) this.setMapZoom((this.minimap.zoomLevel + 1) % 4);
      else this.minimap.toggleFull();
    }
    if (this.input.wasPressed('Backslash')) this.missions.toggle(); // \ opens the mission list (the Missions button does the same)
    {
      const ms = this.mapState(); // `me` = what you control (on foot, car, helicopter, boat): missions use the same position as the map
      this.missions.update(dt, ms.me.x, ms.me.z, this.player.getWorldPosition(this.missionPos).y - this.world.terrain.heightAt(ms.me.x, ms.me.z));
      ms.missions = [...this.missions.pins(), ...this.crime.pins(), ...this.race.pins()];
      const goal = ms.missions.find((p) => p.active);
      ms.route = goal ? (this.routeGuide ??= new RouteGuide(this.world.terrain.roads.roads)).update(dt, ms.me.x, ms.me.z, goal.x, goal.z) : undefined;
      this.missionMarkers.update(dt, ms.missions);
      {
        // CAR RACE: the race Jeep never runs out of fuel; the race needs to know where you are and whether you still sit in the Jeep
        const rd = this.vehicles.driver;
        const inJeep = rd !== null && rd === this.raceJeep && rd.state === 'ok';
        if (rd && inJeep && this.race.active) rd.energy = 1;
        const racers = this.raceCars.map((v) => {
          v.getWorldPosition(this.tmpA);
          return { x: this.tmpA.x, z: this.tmpA.z };
        });
        if (rd && inJeep && this.race.active) {
          // a racer far ahead of the player waits for him (a car more than ~300 m from the player would freeze)
          const mine = this.race.remaining(ms.me.x, ms.me.z);
          const cap = Math.max(18, rd.forwardSpeed * 1.05);
          this.raceCars.forEach((v, i) => {
            if (v.ai) v.ai.speedCap = mine - this.race.remaining(racers[i].x, racers[i].z) > 170 ? cap : undefined;
          });
        }
        this.race.update(dt, { x: ms.me.x, z: ms.me.z, enter: this.input.gameplayActive && this.input.wasPressed('Enter'), inRaceJeep: inJeep, racers });
      }
      this.minimap.update(dt, ms);
    }
    this.updateAreaLabel();
    this.railPhysics.update(dt, this.world.playerWorld.x, this.world.playerWorld.z);
    this.portPhysics.update(dt, this.world.playerWorld.x, this.world.playerWorld.z);
    this.trains.update(this.world.playerWorld.x, this.world.playerWorld.z);
    {
      // nature sound: every 2 s look for water within 45 m (frogs at night)
      this.natureCheck -= dt;
      if (this.natureCheck <= 0) {
        this.natureCheck = 2;
        let wet = false;
        const px = this.world.playerWorld.x, pz = this.world.playerWorld.z;
        for (let k = 0; k < 6 && !wet; k++) {
          const a = (k / 6) * Math.PI * 2;
          const smp = (this.natureSample ??= this.world.terrain.makeSample());
          this.world.terrain.sample(px + Math.cos(a) * 45, pz + Math.sin(a) * 45, smp);
          if (!Number.isNaN(smp.water) && smp.water - smp.h > 0.3) wet = true;
        }
        this.natureWet = wet;
      }
      this.nature.update(dt, this.environment.hours, {
        indoor: this.mall.inside || this.library.inside || this.agro.inside,
        inVehicle: this.player.inVehicle || !!this.vehicles.driver || !!this.helis.pilot || !!this.boats.skipper || this.trainRider.riding || this.planeRider.riding || this.anyJetRiding,
        rain: this.weather.intensity,
        nearWater: this.natureWet,
      });
    }
    this.updateTrainSignalsUi(this.world.playerWorld.x, this.world.playerWorld.z);
    this.hud.setLoading(this.player.active && !this.player.inVehicle && !this.player.ready);
    {
      // water: under-water look, sea floor and its life, bubbles, breath bar (BEFORE the environment applies fog / light)
      const P = Config.player;
      this.player.getWorldPosition(this.waterFocus);
      this.waterFx.update(dt, this.time.elapsed, this.waterFocus);
      if (this.player.headUnder) this.waterFx.diverBubbles(dt, this.waterFocus.x, this.waterFocus.y + 0.7, this.waterFocus.z, this.player.horizSpeed > 2 ? 1.6 : 1);
      const unlimited = this.hudSettings.values.infiniteOxygen;
      this.oxygenHud.update(this.player.oxygen, this.player.headUnder || this.player.oxygen < 0.995, unlimited);
      const drown = unlimited ? 0 : this.player.oxygen <= 0 ? Math.min(1, this.player.drownTime / P.drownGrace) : this.player.headUnder && this.player.oxygen < 0.18 ? ((0.18 - this.player.oxygen) / 0.18) * 0.35 : 0;
      this.waterFx.setDrowning(drown);
    }
    this.environment.update(this.camera, dt);
    {
      const lamp = this.environment.lampOn;
      const fov = this.camera.fov;
      const px = this.renderer.domElement.height;
      this.streetLights.update(lamp, fov, px);
      this.j1Masts.update(lamp);
      this.stationPhysics.update(dt, this.world.playerWorld.x, this.world.playerWorld.z);
      this.roadSignPhysics.update(dt, this.world.playerWorld.x, this.world.playerWorld.z);
      this.focusWorld(this.tmpRampFocus);
      this.jumpRamps.update(dt, this.tmpRampFocus.x, this.tmpRampFocus.z);
      this.ringStructurePhysics.update(dt, this.world.playerWorld.x, this.world.playerWorld.z);
      this.buildingPhysics.update(dt, this.world.playerWorld.x, this.world.playerWorld.z);
      this.stationStructures.update(this.world.playerWorld.x, this.world.playerWorld.z, lamp); // builds the near sites, frees the far ones; canopy lights, kiosk windows, price displays and signs follow the day / night
      NightLamps.on = lamp; // vehicle headlights / tail lights
      this.lighthouseLight?.update(lamp, this.time.elapsed, fov, px);
    }

    this.debug.update(dt, () => ({
      fps: this.time.fps,
      frameMs: this.time.frameMs,
      fixedSteps: this.time.fixedSteps,
      world: this.world.playerWorld,
      origin: this.world.origin.origin,
      chunk: this.world.playerChunk,
      loadedChunks: this.world.chunks.loadedCount,
      pendingChunks: this.world.chunks.pendingCount,
      lodCounts: this.world.chunks.lodCounts(),
      physicsBodies: this.physics.bodyCount,
      physicsColliders: this.physics.colliderCount,
      rivers: this.world.terrain.rivers.stats.sources,
      riverKm: this.world.terrain.rivers.stats.lengthM / 1000,
      lakes: this.world.terrain.lakes.count,
      ponds: this.world.terrain.lakes.pondCount,
      waterfalls: this.world.terrain.rivers.stats.waterfalls,
      groundHeight: this.world.terrain.heightAt(this.world.playerWorld.x, this.world.playerWorld.z),
      wireframe: this.world.terrainMaterials.isWireframe,
      lodColors: this.world.terrainMaterials.isLodColors,
      cameraSpeed: this.cameraController.freeFly.speed,
      freeFly: this.cameraController.isFreeFly,
      playerState: this.player.state,
      playerSpeed: this.player.horizSpeed,
      waterDepth: this.player.waterDepth,
      highwayKm: this.world.terrain.roads.stats.highwayKm,
      localKm: this.world.terrain.roads.stats.localKm,
      bridges: this.world.terrain.roads.stats.bridges,
      culverts: this.world.terrain.roads.stats.culverts,
      junctions: this.world.terrain.roads.stats.junctions,
      surface: this.world.terrain.roads.surfaceAt(this.world.playerWorld.x, this.world.playerWorld.z),
      roadLines: false,
      railLines: this.railDebug.visible,
      signs: { total: 0, faces: 0, visible: 0, painted: 0, textures: 0, solids: 0, bodies: 0 },
      people: this.people.count,
      cars: this.vehicles.vehicles.length,
      aiCars: this.traffic.aiCount,
    }));

    // the few road mirrors nearest to the camera draw the real scene (a small extra render each, before the main picture)

    this.detailCull.update(dt, this.camera.position); // PHONE PERF: small parts of far cars / buses not drawn
    updateTreeLod(this.camera.position); // PHONE PERF: near trees detailed, far trees in the same near chunks cheap
    const shadowEvery = this.shadows.interval;
    if (shadowEvery > 1) {
      // low shadow level: the sun shadow map is redrawn only every n-th frame (the shadow box still follows the camera in texel steps)
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = this.shadowTick++ % shadowEvery === 0;
    } else if (!this.renderer.shadowMap.autoUpdate) {
      this.renderer.shadowMap.autoUpdate = true; // back to every frame (medium / high)
      this.shadowTick = 0;
    }
    if (!this.vehicleMenu.isOpen) this.renderer.render(this.scene, this.camera); // the 3D showroom covers the whole screen
    this.videoRecorder.onFrame(performance.now()); // video recorder: copies this frame (no-op while not recording)
    this.perf.update(dt); // after the draw: renderer.info holds this frame's numbers
    this.input.endFrame();
  };

  /** World position -> screen pixels, for the enter-icons. */
  private project = (world: THREE.Vector3): { x: number; y: number } | null => {
    this.world.origin.toLocal(world, this.tmpA);
    this.tmpA.project(this.camera);
    if (this.tmpA.z < -1 || this.tmpA.z > 1) return null;
    return { x: (this.tmpA.x * 0.5 + 0.5) * this.container.clientWidth, y: (-this.tmpA.y * 0.5 + 0.5) * this.container.clientHeight };
  };

  /**
   * Distance focus for show/hide + lazy build of buildings, sites, airports, farms ... .
   * While the player sits in a car / helicopter / boat the capsule (Player.render) stays FROZEN where he got in,
   * so a manager that used player.getWorldPosition() thought he was still far away: far buildings stayed hidden
   * (white box / nothing) until he stepped out. This follows the controlled vehicle instead. Safe to call during construction.
   */
  private focusWorld(out: THREE.Vector3): THREE.Vector3 {
    const heli = this.helis?.pilot;
    if (heli) return heli.getWorldPosition(out);
    const boat = this.boats?.skipper;
    if (boat) return boat.getWorldPosition(out);
    const vehicle = this.vehicles?.driver;
    return vehicle ? vehicle.getWorldPosition(out) : this.player.getWorldPosition(out);
  }

  /** Save game: where the player is; null when that is not a place to come back to (boat, helicopter, train...). */
  savePoint(): SavePoint | null {
    if (this.helis?.pilot || this.boats?.skipper) return null;
    const v = this.vehicles.driver;
    if (!v && (!this.player.active || this.player.inVehicle)) return null;
    const p = this.controlledWorld(new THREE.Vector3());
    if (!v) return { x: p.x, y: p.y, z: p.z };
    const f = v.forwardVector(new THREE.Vector3());
    return { x: p.x, y: p.y, z: p.z, vehicle: { id: v.spec.id, yaw: Math.atan2(f.x, f.z) } };
  }

  /** Continue: put the player back there, with his vehicle beside him. */
  restorePoint(s: SavePoint): void {
    if (![s.x, s.y, s.z].every(Number.isFinite)) return;
    const car = s.vehicle && Number.isFinite(s.vehicle.yaw) ? SPECS[s.vehicle.id as keyof typeof SPECS] : undefined;
    let { x, z } = s;
    if (car && s.vehicle) {
      this.vehicles.summon(car, s.x, s.z, s.vehicle.yaw, s.y - 1);
      x += Math.cos(s.vehicle.yaw) * 3; z -= Math.sin(s.vehicle.yaw) * 3;
    }
    this.player.teleportTo(new THREE.Vector3(x, s.y + 0.6, z));
  }

  private controlledWorld(out: THREE.Vector3): THREE.Vector3 {
    const heli = this.helis?.pilot;
    if (heli) return heli.getWorldPosition(out);
    const boat = this.boats?.skipper;
    if (boat) return boat.getWorldPosition(out);
    const vehicle = this.vehicles.driver;
    return vehicle ? vehicle.getWorldPosition(out) : this.player.getWorldPosition(out);
  }

  /** STAGE 15 / Step 6: signal lamps, station board (HUD) and the player position for the announcements. */
  private updateTrainSignalsUi(px: number, pz: number): void {
    this.trainAnnouncer.setPlayer(px, pz);
    this.signalLayer.update(px, pz);
    this.stationSigns.update(this.camera.position.x + this.world.origin.origin.x, this.camera.position.z + this.world.origin.origin.z);
    this.roadSigns.update(this.camera.position.x + this.world.origin.origin.x, this.camera.position.z + this.world.origin.origin.z);
    this.centralPark.update(this.camera.position.x + this.world.origin.origin.x, this.camera.position.z + this.world.origin.origin.z);
    this.riverWalk.update(this.camera.position.x + this.world.origin.origin.x, this.camera.position.z + this.world.origin.origin.z);
    this.hkGarden.update(this.camera.position.x + this.world.origin.origin.x, this.camera.position.z + this.world.origin.origin.z);
    const board = this.trainBoard.update(px, pz);
    this.hud.setTrainBoard(board ? formatBoard(board) : null);
  }

  /** STAGE 14 / 5B.2: who touches a train? The player (on foot) and every vehicle, as boxes. Only looked at when a train is within 300 m. */
  private checkTrainContacts(): void {
    const p = this.world.playerWorld;
    const list = this.trainEntities;
    list.length = 0;
    if (this.trains.anyNear(p.x, p.z, 300)) {
      if (this.player.active && !this.player.inVehicle) {
        this.player.getWorldPosition(this.tmpA); // the capsule centre
        list.push({ id: 'player', kind: 'player', obb: playerObb(this.tmpA.x, this.tmpA.y - Config.player.height / 2, this.tmpA.z, Config.player.radius, Config.player.height) });
      }
      for (const v of this.vehicles.vehicles) {
        let id = this.vehicleIds.get(v);
        if (id === undefined) {
          id = this.nextVehicleId++;
          this.vehicleIds.set(v, id);
        }
        v.getWorldPosition(this.tmpA);
        v.forwardVector(this.tmpB);
        list.push({ id: `vehicle-${id}`, kind: 'vehicle', obb: vehicleObb(this.tmpA.x, this.tmpA.y + (v.spec.colliderY ?? 0), this.tmpA.z, this.tmpB.x, this.tmpB.z, v.spec.half) });
      }
    }
    const hits = this.trainContacts.check(list);
    // CRASH FEEL: a moving train does not push a vehicle along like a wall: it throws it aside / ahead and wrecks it
    if (hits.length > 0) {
      const now = performance.now();
      for (const h of hits) {
        if (h.kind !== 'vehicle' || h.trainSpeed < 2.5) continue;
        for (const v of this.vehicles.vehicles) {
          if (`vehicle-${this.vehicleIds.get(v)}` !== h.entity) continue;
          if (now - (this.trainStruck.get(v) ?? -1e9) < 2500) break; // one strike per contact
          this.trainStruck.set(v, now);
          v.getWorldPosition(this.tmpA);
          const nx = -h.dirZ;
          const nz = h.dirX;
          const side = (this.tmpA.x - h.carX) * nx + (this.tmpA.z - h.carZ) * nz >= 0 ? 1 : -1;
          let px = h.dirX + nx * side * 0.7;
          let pz = h.dirZ + nz * side * 0.7;
          const pl = Math.hypot(px, pz) || 1;
          px /= pl; pz /= pl;
          v.blastPush(px, pz, Math.min(28, h.trainSpeed * 1.1 + 3));
          v.blast(Math.min(120, 35 + h.trainSpeed * 5), false);
          break;
        }
      }
    }
  }

  /** Everything the site map shows: where you are (on foot / in a car / in the helicopter) and the parked vehicles. */
  /** CAR RACE: put the player in the race Jeep on the start line (on foot, or already in a Jeep). False = not possible now (a message says why). */
  private beginRace(c: RaceCourse): boolean {
    const p = c.start;
    const vm = this.vehicles;
    const cur = vm.driver;
    if (cur && cur.spec.id !== 'jeep') {
      this.toast.show('The race is run in the race Jeep: get out of your vehicle first (F).', 3400);
      return false;
    }
    if (!cur && (this.helis.pilot || this.boats.skipper)) {
      this.toast.show('Leave the aircraft / boat first: the race is run in a Jeep.', 3400);
      return false;
    }
    if (cur) this.raceJeep = cur; // already in a Jeep: race in it
    else {
      const jeep = vm.summon(SPECS.jeep, p.x, p.z, Math.atan2(p.hx, p.hz), p.y);
      vm.enter(jeep);
      this.raceJeep = jeep;
    }
    // the 5 AI racers on the starting grid (they wait on the line until GO)
    this.clearRacers();
    this.raceCars = this.traffic.spawnRacers(c);
    if (this.raceCars.length === 0) this.toast.show('No AI racers this time (no road way from the start to the finish): race against the clock.', 3600);
    return true;
  }

  /** CAR RACE: the AI racers leave (race over or cancelled). */
  private clearRacers(): void {
    for (const v of this.raceCars) this.traffic.removeRacer(v);
    this.raceCars = [];
  }

  private mapState(): MapState {
    const toHeading = (fx: number, fz: number) => (((Math.atan2(fx, -fz) * 180) / Math.PI) + 360) % 360;
    const viewHeading = (((-this.orbit.yaw * 180) / Math.PI) % 360 + 360) % 360;
    let me: MapMarker;
    let view: number | null = null;
    const pilot = this.helis.pilot;
    const driver = this.vehicles.driver;
    const skipper = this.boats.skipper;
    if (skipper) {
      const t = skipper.telemetry();
      me = { x: t.x, z: t.z, heading: t.heading, kind: 'boat' };
    } else if (pilot) {
      const t = pilot.telemetry();
      me = { x: t.x, z: t.z, heading: t.heading, kind: 'heli' };
    } else if (driver) {
      driver.getWorldPosition(this.tmpA);
      driver.forwardVector(this.tmpB);
      me = { x: this.tmpA.x, z: this.tmpA.z, heading: toHeading(this.tmpB.x, this.tmpB.z), kind: 'car', ...mapSize(driver.spec.look.kind) };
    } else if (this.cameraController.isFreeFly) {
      const p = this.world.playerWorld;
      const h = (((-this.cameraController.freeFly.yaw * 180) / Math.PI) % 360 + 360) % 360;
      me = { x: p.x, z: p.z, heading: h, kind: 'foot' };
      view = h;
    } else {
      this.player.getWorldPosition(this.tmpA);
      me = { x: this.tmpA.x, z: this.tmpA.z, heading: viewHeading, kind: 'foot' };
      view = viewHeading;
    }
    const others: MapMarker[] = [];
    for (const v of this.vehicles.vehicles) {
      if (v === driver) continue;
      v.getWorldPosition(this.tmpA);
      v.forwardVector(this.tmpB);
      others.push({ x: this.tmpA.x, z: this.tmpA.z, heading: toHeading(this.tmpB.x, this.tmpB.z), kind: 'car', color: v.policeVehicle ? '#ef4444' : v.state === 'wrecked' ? '#222' : `#${v.spec.look.body.toString(16).padStart(6, '0')}`, ...mapSize(v.spec.look.kind) });
    }
    for (const h of this.helis.helis) {
      if (h === pilot) continue;
      const t = h.telemetry();
      others.push({ x: t.x, z: t.z, heading: t.heading, kind: 'heli' });
    }
    for (const b of this.boats.boats) {
      if (b === skipper) continue;
      const t = b.telemetry();
      others.push({ x: t.x, z: t.z, heading: t.heading, kind: 'boat' });
    }
    for (const t of this.trains.markers()) others.push({ x: t.x, z: t.z, heading: t.heading, kind: 'train' });
    this.world.origin.toWorld(this.camera.position, this.tmpVec);
    const camera = { x: this.tmpVec.x, y: this.tmpVec.y, z: this.tmpVec.z };
    return { me, camera, hours: this.environment.hours, viewHeading: view, others, stops: this.mapStops, stations: this.mapStations, mall: this.mall.position, library: this.library.position, building: this.protoBuilding.position, buildings: this.placedBuildings.markers, hubs: this.hubMarks, agro: this.agro.position, infra: this.world.terrain.infra.map((s) => ({ x: s.x, z: s.z, id: s.id, color: s.color, mark: s.mark })) };
  }

  /** The player's vehicle crossed a stop line while its light was red: a Gold fine (no police case). */
  private checkRedLight(): void {
    const v = this.vehicles.driver;
    const prev = this.redLightPrev;
    if (!v || v.state === 'wrecked') {
      prev.ok = false;
      return;
    }
    v.physWorld(this.redLightP);
    v.forwardVector(this.redLightF);
    const l = Math.hypot(this.redLightF.x, this.redLightF.z) || 1;
    const x = this.redLightP.x + (this.redLightF.x / l) * v.spec.half.z; // the front bumper
    const z = this.redLightP.z + (this.redLightF.z / l) * v.spec.half.z;
    if (prev.ok && Math.hypot(x - prev.x, z - prev.z) < 15) {
      const hit = this.trafficSignals.redLightCrossing(prev.x, prev.z, x, z, v.forwardSpeed);
      if (hit) this.economy.redLight();
    }
    prev.x = x;
    prev.z = z;
    prev.ok = true;
  }

  /**
   * Any vehicle had a crash. If it is the PLAYER'S vehicle (moving, not just parked and hit) and the crash was hard enough, look for the
   * other vehicle it hit: the nearest one that touches it. The Gold fine depends on the TYPE of that vehicle. A crash against a wall or a tree
   * (no vehicle next to it) is not a traffic accident and costs nothing.
   */
  private onVehicleCrash(v: Vehicle, dv: number, speed: number): void {
    this.jobs.onCrash(v, dv); // the cargo of the job truck takes damage
    this.extras.onCrash(v, dv); // a bump during a taxi ride lowers the fare
    if (v !== this.vehicles.driver) return;
    if (dv < GoldConfig.accidentMinDv || speed < GoldConfig.accidentMinSpeed) return;
    v.physWorld(this.crashA);
    const reachA = Math.max(v.spec.half.x, v.spec.half.z);
    let best: Vehicle | null = null;
    let bestGap = 2.2; // metres between the two hulls
    for (const o of this.vehicles.vehicles) {
      if (o === v) continue;
      o.physWorld(this.crashB);
      if (Math.abs(this.crashB.y - this.crashA.y) > 4) continue;
      const gap = Math.hypot(this.crashB.x - this.crashA.x, this.crashB.z - this.crashA.z) - reachA - Math.max(o.spec.half.x, o.spec.half.z);
      if (gap < bestGap) {
        bestGap = gap;
        best = o;
      }
    }
    if (best) this.economy.vehicleHit(best);
  }

  /** HUD chip: railway station area > planned city area > airport / seaport part > the world zone (the whole map has one). */
  private updateAreaLabel(): void {
    const p = this.world.playerWorld;
    if (this.mall.inside) {
      this.hud.setArea({ key: 'city-mall', name: 'সিটি মল', kind: 'শপিং সেন্টার', color: '#f97316' });
      return;
    }
    if (this.library.inside) {
      const sec = this.library.section;
      this.hud.setArea({ key: `city-library-${sec ?? ''}`, name: 'সিটি লাইব্রেরি', kind: sec ? `বইয়ের বিভাগ · ${sec}` : 'পাঠাগার', color: '#a16207' });
      return;
    }
    if (this.protoBuilding.inside) {
      this.hud.setArea({ key: 'proto-thana', name: 'থানা (প্রোটোটাইপ)', kind: 'পুলিশ স্টেশন', color: '#1d4ed8' });
      return;
    }
    if (this.agro.inside) {
      const rm = this.agro.room;
      this.hud.setArea({ key: `agro-${rm?.id ?? (this.agro.level ? 'f1' : 'f0')}`, name: 'ইভিসি এগ্রো রিসার্চ ইনস্টিটিউট', kind: rm ? `${rm.bn} · ${this.agro.level ? 'দোতলা' : 'নিচতলা'}` : `কৃষি গবেষণা · ${this.agro.level ? 'দোতলা' : 'নিচতলা'}`, color: '#22c55e' });
      return;
    }
    if (this.world.terrain.agro.inside(p.x, p.z)) {
      this.hud.setArea({ key: 'agro-grounds', name: 'ইভিসি এগ্রো রিসার্চ ইনস্টিটিউট', kind: 'গবেষণা মাঠ ও প্রাঙ্গণ', color: '#22c55e' });
      return;
    }
    const fld = this.farm.info(p.x, p.z);
    if (fld) {
      this.hud.setArea({ key: `farm-${fld.field.id}`, name: `কৃষি জমি — ${fld.crop}`, kind: fld.work ? `${fld.stage} · ${fld.work}` : fld.stage, color: '#84cc16' });
      return;
    }
    const plant = this.infra.nameAt(p.x, p.z);
    if (plant) {
      this.hud.setArea({ key: plant.id, name: plant.name, kind: 'ইঞ্জিনিয়ারিং অবকাঠামো', color: plant.color });
      return;
    }
    if (this.world.terrain.evlab.inside(p.x, p.z)) {
      this.hud.setArea({ key: 'evlab', name: 'ইভিল্যাব রিসার্চ ক্যাম্পাস', kind: 'ইঞ্জিনিয়ারিং ল্যাব', color: '#3a9be8' });
      return;
    }
    const st = this.rail.stationAt(p.x, p.z);
    if (st) {
      this.hud.setArea({ key: `rail-${st.id}`, name: bn.rail.station[st.id] ?? st.id, kind: `${bn.rail.stationArea} · ${bn.rail.stationKind[st.kind]}`, color: '#ffffff' });
      return;
    }
    const a = this.cityPlan.areaAt(p.x, p.z);
    if (a) {
      this.hud.setArea({
        key: a.id,
        name: bn.city.area[a.id] ?? a.id,
        kind: `${bn.city.site[a.site]} · ${bn.city.zone[a.kind]}`,
        color: ZONE_COLOR[a.kind],
      });
      return;
    }
    const w = getWorldZoneAt(p.x, p.z);
    this.hud.setArea({
      key: w.area ? w.area.id : w.id,
      name: w.area ? bn.worldZones.facility[w.area.id] ?? w.area.id : bn.worldZones.names[w.id] ?? w.id,
      kind: w.area ? bn.worldZones.names[w.id] : w.kind === 'engineering' ? bn.worldZones.engineeringGroup[ENGINEERING_BY_ID.get(w.id)?.group ?? ''] ?? bn.worldZones.kind[w.kind] : bn.worldZones.kind[w.kind],
      color: worldZoneHitColor(w),
    });
  }

  /** Quick buttons of the 0-key box: the Engineering Institute campus (arrive inside its gate) and a "Real Site Visit" button for every engineering site (arrive on dry ground just outside its pad). */
  private gotoPlaces(): GotoPlace[] {
    const t = this.world.terrain;
    const out: GotoPlace[] = [];
    // after the jump the engineering tour menu opens by itself, the site just visited on top
    const openTours = (id: string) => (): void => {
      window.setTimeout(() => this.tour.openMenu(id), 600);
    };
    const campus = t.infra.find((s) => s.id === 'campus');
    if (campus) {
      const p = { x: 0, z: 0 };
      campus.toWorld(-90, 70, p);
      out.push({ label: '🏛️ ইঞ্জিনিয়ারিং ইনস্টিটিউট — বড় ক্যাম্পাসে যান', x: p.x, z: p.z, group: '🎓 ক্যাম্পাস', after: openTours('campus') });
    }
    const s = { h: 0, water: NaN, fx: 0, fz: 0 };
    const free = (x: number, z: number): boolean => {
      t.sample(x, z, s);
      const wet = !Number.isNaN(s.water) && s.h <= s.water + 0.5;
      return !wet && !t.infra.some((o) => o.contains(x, z, 2));
    };
    for (const site of t.infra) {
      if (site.id === 'campus' || site.floorFixed !== undefined) continue; // open-sea site (offshore): no dry ground to arrive on, a boat goes there
      const p = infraArrival(site, free);
      out.push({ label: '🏭 ' + site.nameBn, x: p.x, z: p.z, group: '🏭 বাস্তব সাইট ভিজিট (Real Site Visit)', after: openTours(site.id) });
    }
    // every named place (search only): a point in water is moved to the nearest dry ground
    const dry = (x: number, z: number): boolean => {
      t.sample(x, z, s);
      return Number.isNaN(s.water) || s.h > s.water + 0.5;
    };
    for (const n of namedPlaces()) {
      let x = n.x, z = n.z;
      // the harbour points stand on the port deck (built over the water): they are kept as they are
      const onDeck = n.keys.startsWith('fish processing') || n.keys.includes('harbour');
      search: for (let r = 0; r <= 600 && !onDeck; r += 15) {
        for (let k = 0; k < (r ? 16 : 1); k++) {
          const a = (k / 16) * Math.PI * 2, px = n.x + Math.cos(a) * r, pz = n.z + Math.sin(a) * r;
          if (dry(px, pz)) { x = px; z = pz; break search; }
        }
      }
      out.push({ ...n, x, z, searchOnly: true });
    }
    for (const p of out) p.elev = t.heightAt(p.x, p.z);
    return out;
  }

  /** Put the boats on water: the nearest deep water to the spawn point, and the first big lake (if it is a different place). */
  /**
   * N menu: bring vehicle `id` (a road vehicle, the tank or 'heli') next to the player, nose the way the player faces. Returns a Bangla message
   * when it cannot be done (inside a building, driving, swimming...), null when the vehicle now stands there.
   */
  /** 0 key: take the walking player to world (x, z). Returns null when done, or a Bangla message. */
  private gotoPosition(x: number, z: number, elev?: number): string | null {
    const half = Config.world.size / 2;
    if (!Number.isFinite(x) || !Number.isFinite(z) || !insidePlayable(x, z)) return Config.world.southSea.enabled ? `X আর Y মানচিত্রের ভেতরে হতে হবে (X ${PLAY_BOX.x0}..${PLAY_BOX.x1}, Y ${PLAY_BOX.z0}..${PLAY_BOX.z1}; দক্ষিণ সাগর Y ${Config.world.southSea.z0} থেকে)।` : `X আর Y দুটোই -${half} থেকে ${half}-এর মধ্যে হতে হবে।`;
    if (!this.player.ready) return 'একটু অপেক্ষা করুন — জায়গাটা এখনো লোড হচ্ছে।';
    // a little above the ground: the player drops down once the ground there has loaded (Player.teleportTo)
    // a given height (Z on screen) above the ground is used as it is (a bridge deck, a roof); else the ground
    const ground = this.world.terrain.heightAt(x, z) + 3;
    const y = elev !== undefined && Number.isFinite(elev) ? Math.min(1500, Math.max(ground, elev + 1.5)) : ground;
    this.player.teleportTo(new THREE.Vector3(x, y, z));
    this.toast.show(`📍 X ${Math.round(x)}, Y ${Math.round(z)}, Z ${Math.round(elev ?? ground - 3)} এ পৌঁছে গেছেন`, 3000);
    return null;
  }

  /**
   * N while swimming (or "Speedboat" in the N menu): a new speedboat appears on the water next to the player.
   * Swimming: the player is put behind the wheel at once. On the shore: the boat is put on the nearest open water (within 120 m) and F gets in.
   */
  private callSpeedboat(): string | null {
    const m = bn.vehicleMenu;
    if (!this.player.ready) return m.notReady;
    if (this.player.inVehicle || this.vehicles.driver || this.helis.pilot || this.boats.skipper) return m.busyDriving;
    if (this.mall.inside || this.agro.inside) return m.busyInside;
    const pw = this.player.getWorldPosition(new THREE.Vector3());
    const yaw = this.orbit.yaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (this.player.swimming) {
      const boat = this.boats.callNear(pw.x, pw.z, fx, fz);
      if (!boat) return bn.boat.noWater;
      this.boats.board(boat);
      this.toast.show(bn.boat.calledBoarded, 5000);
      return null;
    }
    const r = this.boats.callFromShore(pw.x, pw.z);
    if (!r) return bn.boat.noWater;
    this.toast.show(bn.boat.calledShore(Math.round(r.dist)), 5000);
    return null;
  }

  private summonVehicle(id: string): string | null {
    const m = bn.vehicleMenu;
    if (!this.player.ready) return m.notReady;
    if (this.player.inVehicle || this.helis.pilot || this.boats.skipper) return m.busyDriving;
    if (id === 'speedboat') return this.callSpeedboat();
    if (this.player.swimming) return m.busySwimming;
    if (this.mall.inside || this.agro.inside) return m.busyInside;
    const heli = id === 'heli';
    const spec = heli ? null : SPECS[id as keyof typeof SPECS];
    if (!heli && !spec) return null;
    // the same vehicle cannot be called again within a minute (it would otherwise be teleported to the player again and again)
    const now = performance.now();
    const wait = SUMMON_COOLDOWN_MS - (now - (this.lastSummon.get(id) ?? -Infinity));
    if (wait > 0) return `${m.cooldown} (${Math.ceil(wait / 1000)} ${m.seconds})`;
    const T = this.world.terrain;
    const pw = this.player.getWorldPosition(new THREE.Vector3());
    const yaw = this.orbit.yaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw); // the way the camera / player looks
    const rx = -fz, rz = fx; // to the player's right
    const hx = spec ? spec.half.x : 2.2, hz = spec ? spec.half.z : 4.5;
    const side = heli ? 9 : hx + 2.6;
    const ahead = heli ? 4 : hz * 0.4;
    // five candidate spots (right, left, a bit further forward on each side, straight ahead): take the flattest one
    const cand: [number, number][] = [[side, ahead], [-side, ahead], [side, ahead + hz + 2], [-side, ahead + hz + 2], [0, hz + 4]];
    const hp = T.heightAt(pw.x, pw.z);
    // standing on an elevated road (bridge): the car must go on the deck, not on the ground under it
    const elevated = !heli && pw.y - hp > 1.5;
    let deckY: number | undefined = elevated ? pw.y : undefined;
    let deckFound = false;
    let best = cand[0], bd = Infinity;
    for (const [k, f] of cand) {
      const x = pw.x + rx * k + fx * f, z = pw.z + rz * k + fz * f;
      if (elevated) {
        const dy = this.vehicles.deckHeight(x, z, pw.y);
        if (dy !== null && !deckFound) { deckFound = true; deckY = dy; best = [k, f]; }
        continue;
      }
      const d = Math.abs(T.heightAt(x, z) - hp) + Math.abs(T.heightAt(x + fx * hz, z + fz * hz) - hp) + Math.abs(T.heightAt(x - fx * hz, z - fz * hz) - hp);
      if (d < bd) { bd = d; best = [k, f]; }
    }
    const x = pw.x + rx * best[0] + fx * best[1], z = pw.z + rz * best[0] + fz * best[1];
    const nose = Math.atan2(fx, fz);
    if (heli) this.helis.summon(new THREE.Vector3(x, T.heightAt(x, z) + 1.5, z), nose);
    else {
      const body = this.vehicleMenu.paintOf(id); // colour picked in the 3D viewer
      this.vehicles.summon(body === undefined ? spec! : { ...spec!, look: { ...spec!.look, body } }, x, z, nose, deckY);
    }
    this.lastSummon.set(id, now);
    return null;
  }

  /** When each vehicle id was last called from the N menu (performance.now()). */
  private lastSummon = new Map<string, number>();

  /** Day-night cycle / always night / always day (settings menu or the backslash key). */
  private setTimeMode(mode: TimeMode): void {
    this.environment.setTimeMode(mode);
    this.toast.show(mode === 'cycle' ? '🔄 দিন-রাত চলবে' : mode === 'night' ? '🌙 সবসময় রাত' : '☀️ সবসময় দিন');
    this.settingsMenu?.refresh();
  }

  /** Sound and voice on / off: one switch for every sound maker (M key or the settings menu). */
  private setMuted(muted: boolean): void {
    if (this.voice.isMuted !== muted) this.voice.toggleMute();
    this.helis.setMuted(muted);
    this.playerJet.setMuted(muted);
    this.playerPlane.setMuted(muted);
    this.boats.setMuted(muted);
    this.vehicles.setMuted(muted);
    this.combat.setMuted(muted);
    this.explosions.setMuted(muted);
    this.weather?.setMuted(muted);
    this.fishing?.setMuted(muted);
    this.hudSettings.set('muted', muted);
    this.settingsMenu?.refresh();
  }

  /** HUNTING: an animal / bird was shot dead by the player: the fine (illegal hunting), and a shot bird falls into the hand. */
  private huntKilled(name: string, bird: boolean, kg: number): void {
    this.huntBag.shot++;
    const taken = this.economy.balance >= GoldConfig.huntFine ? GoldConfig.huntFine : this.economy.balance;
    this.economy.fineGold(GoldConfig.huntFine, `শিকারের জরিমানা (${name})`);
    this.huntBag.fined += taken;
    if (bird) {
      // CARGO: a shot bird falls where it was shot; it is kept only if a pickup stands near, else it is lost
      const p = this.player.getWorldPosition(this.huntPos);
      const r = this.cargo.stowMeat(p.x, p.z, BIRD_RANGE, name, kg, 'bird');
      if (r.r === 'ok') this.toast?.show(`🐦 ${name} পড়ল — গাড়িতে তুলে নিলেন · ${r.info}`, 3000);
      else if (r.r === 'full') this.toast?.show(`🐦 ${name} পড়ল, কিন্তু গাড়িতে জায়গা নেই — পাখিটা হারিয়ে গেল`, 3200);
      else this.toast?.show(`🐦 ${name} পড়ল, কিন্তু কাছে গাড়ি নেই — পাখিটা হারিয়ে গেল (আগে N চেপে পিকআপ ডাকুন)`, 3600);
    }
  }

  /** HUNTING: walk up to a shot animal and press F: it goes into the hunting bag. */
  private huntPickup(dt: number, onFoot: boolean): void {
    if (!onFoot || this.fishMarket.isOpen) { this.huntNear = null; return; }
    this.huntScanT -= dt;
    this.huntHintT -= dt;
    if (this.huntScanT <= 0) {
      this.huntScanT = 0.25;
      const p = this.player.getWorldPosition(this.huntPos);
      this.huntNear = this.animals.carcassNear(p.x, p.z, 3);
    }
    const c = this.huntNear;
    if (!c) { this.huntHintId = -1; return; }
    if (this.huntHintId !== c.id || this.huntHintT <= 0) {
      this.huntHintId = c.id; this.huntHintT = 5;
      const p = this.player.getWorldPosition(this.huntPos);
      const kg = carcassKg(c.sp, c.scale);
      const pk = this.cargo.peek(p.x, p.z, LOAD_RANGE, kg);
      this.toast?.show(pk.r === 'ok' ? `🦌 মৃত ${c.bn} (~${kg} কেজি) — F চেপে গাড়িতে তুলুন` : pk.r === 'full' ? `🦌 মৃত ${c.bn} (~${kg} কেজি) — গাড়িতে জায়গা নেই (খালি ${pk.free} কেজি)` : `🦌 মৃত ${c.bn} (~${kg} কেজি) — N চেপে পিকআপ ডাকুন, গাড়ি কাছে রেখে F চাপুন`, 3000);
    }
  }

  /** CARGO: F next to a shot animal puts it on the bed of the pickup / truck standing near (nothing is carried by hand). Runs BEFORE the vehicle keys: F then does not board. */
  private huntLoadKey(): void {
    const c = this.huntNear;
    if (!c || !this.input.wasPressed('KeyF') || this.vehicles.driver || this.fishMarket.isOpen) return;
    const p = this.player.getWorldPosition(this.huntPos);
    const kg = carcassKg(c.sp, c.scale);
    const pk = this.cargo.peek(p.x, p.z, LOAD_RANGE, kg);
    if (pk.r === 'none') { this.toast?.show('🚚 কাছে পিকআপ নেই — N চেপে পিকআপ ডাকুন, গাড়ি মৃত প্রাণীর কাছে রেখে আবার F চাপুন', 3600); return; }
    this.input.swallow('KeyF');
    if (pk.r === 'full') { this.toast?.show(`🚚 গাড়িতে জায়গা নেই — ${c.bn} ~${kg} কেজি, খালি ${pk.free} কেজি (বাজারে মাল বেচে আসুন)`, 3600); return; }
    if (!this.animals.takeCarcass(c.id)) { this.huntNear = null; return; }
    const r = this.cargo.stowMeat(p.x, p.z, LOAD_RANGE, c.bn, kg, 'animal', c.sp);
    this.toast?.show(`🚚 ${c.bn} (~${kg} কেজি) গাড়িতে তুললেন · ${r.info}`, 3200);
    this.huntNear = null;
  }
  private huntPos = new THREE.Vector3();

  private setMapZoom(zoom: number): void {
    this.minimap.setZoom(zoom);
    this.hudSettings.set('mapZoom', this.minimap.zoomLevel);
    this.settingsMenu?.refresh();
  }

  /** What stays on the screen (crosshair, Gold chip, weapon chip + stars, area name) follows the settings. */
  private applyHudOptions(): void {
    const v = this.hudSettings.values;
    if (this.waterFx && this.waterFx.qualityLevel !== v.waterQuality) this.waterFx.setQuality(v.waterQuality);
    this.weather?.configure({ mode: v.rainMode, level: v.rainLevel, quality: v.rainQuality });
    this.hud.setOptions({ crosshair: v.crosshair, weapon: v.weapon, areaAlways: v.areaAlways });
    this.economy.setBalanceVisible(v.gold);
    this.evlab?.setClockCountry(v.clockCountry);
    this.roadCentre?.setNames(v.roadNumbers); // Settings > road names: pole + name of every road on the key-3 view
  }

  /** Parked start fleet: origin FLEET_POS, nose (yaw FLEET_YAW) to the road; lat = metres to the right of the nose, back = metres away from the road, turn = extra yaw. */
  private fleetSlot(lat: number, back: number, turn: number): { x: number; z: number; yaw: number } {
    const fx = Math.sin(FLEET_YAW), fz = Math.cos(FLEET_YAW);
    return { x: FLEET_POS.x - fx * back + fz * lat, z: FLEET_POS.z - fz * back - fx * lat, yaw: FLEET_YAW + turn };
  }

  private spawnBoats(): void {
    const terrain = this.world.terrain;
    const first = findWaterSpot(terrain, this.startPoint.x, this.startPoint.z);
    if (first) this.boats.spawn(first.x, first.z, first.level, first.yaw);
    const lake = terrain.lakes.lakes.find((l) => !l.isPond);
    if (lake) {
      const spot = findWaterSpot(terrain, lake.x, lake.z, lake.R, 2);
      if (spot && (!first || Math.hypot(spot.x - first.x, spot.z - first.z) > 150)) this.boats.spawn(spot.x, spot.z, spot.level, spot.yaw);
    }
  }

  /** C: chase camera -> low -> hood -> side -> front -> drone -> cine -> chase camera. */
  private cycleVehicleView(): void {
    if (!this.cameraController.isVehicleView) {
      if (!this.cameraController.enterVehicleView()) return;
      this.vehicleCam.setView('low');
      this.toast.show('🎥 ' + VEHICLE_VIEW_NAMES.low, 2000);
      return;
    }
    const n = this.vehicleCam.next();
    if (n) this.toast.show('🎥 ' + VEHICLE_VIEW_NAMES[n], 2000);
    else {
      this.cameraController.exitVehicleView();
      this.toast.show('🎥 চেজ ক্যামেরা', 1600);
    }
  }

  private setDriverView(on: boolean): void {
    const v = this.vehicles.driver;
    if (on) {
      if (!v || this.helis.pilot || this.boats.skipper) return;
      if (this.cameraController.enterDriverView()) v.setPlayerVisible(false);
    } else {
      this.cameraController.exitDriverView();
      v?.setPlayerVisible(true);
    }
  }

  /** First person is possible only on foot, on the ground that has loaded, not swimming, and from the orbit camera. */
  private canFirstPerson(): boolean {
    const p = this.player;
    return (
      p.active && p.ready && !p.inVehicle && !p.swimming && !this.cameraController.isFreeFly && !this.vehicles.driver && !this.helis.pilot && !this.boats.skipper &&
      !this.trainRider.riding && !this.planeRider.riding && !this.anyJetRiding
    );
  }

  private setFirstPerson(on: boolean): void {
    if (on) {
      if (this.fpActive || !this.canFirstPerson() || !this.cameraController.enterFirstPerson()) return;
      this.fpActive = true;
      this.player.model.setFirstPerson(true);
      this.player.setLookFacing(this.firstPerson.heading);
      this.toast.show(bn.camera.firstPersonOn, 2400);
    } else {
      if (!this.fpActive) return;
      this.fpActive = false;
      this.cameraController.exitFirstPerson();
      this.player.model.setFirstPerson(false);
      this.player.setLookFacing(null);
    }
  }

  private toggleFreeFly(): void {
    if (this.fpActive) this.setFirstPerson(false); // free-fly starts from the orbit camera's yaw / pitch, which the eye camera has kept
    this.cameraController.toggle();
    this.player.active = !this.cameraController.isFreeFly;
  }

  /** Pixel ratio of the picture: normal (device, max 2), high, and 4K (the canvas is rendered with at least 3840 pixels across, max 3x). Heavy on weak GPUs. */
  private applyRenderScale(): void {
    const w = Math.max(1, this.container.clientWidth);
    const dpr = window.devicePixelRatio || 1;
    const h = Math.max(1, this.container.clientHeight);
    let ratio: number;
    if (this.renderQuality === 0) {
      // normal: the preset's ratio cap and pixel budget, times the automatic resolution factor
      const budget = Math.sqrt(Q.maxPixels / (w * h));
      ratio = Math.max(0.5, Math.min(dpr, Q.maxDpr, budget) * this.dynRes.scale);
    } else {
      // high / 4K: chosen by the player on purpose, left as it was
      ratio = this.renderQuality === 1 ? Math.min(Math.max(dpr, 1.5), 2) : Math.min(Math.max(dpr, 3840 / w), 3);
    }
    // Safari / iOS refuse canvases of more than ~16.7 M pixels (blank or lost context): stay below that in every mode
    ratio = Math.min(ratio, Math.sqrt(14_000_000 / (w * h)));
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, this.container.clientHeight);
  }

  private cycleRenderQuality(): void {
    this.renderQuality = (this.renderQuality + 1) % 3;
    this.applyRenderScale();
    const names = ['সাধারণ কোয়ালিটি', 'হাই কোয়ালিটি', '4K আল্ট্রা কোয়ালিটি (ভারী — পিসি ধীর হলে ` চেপে কমান)'];
    this.toast.show('🖥️ ' + names[this.renderQuality] + ` · ${this.renderer.domElement.width}×${this.renderer.domElement.height}`, 3600);
  }

  private onResize = (): void => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  dispose(): void {
    this.nature.dispose();
    this.loop.stop();
    window.removeEventListener('resize', this.onResize);
    this.tour.dispose();
    this.missions.dispose();
    this.missionMarkers.dispose();
    this.race.dispose();
    this.perf.dispose();
    this.unbindVisibility();
    this.ctxGuard.dispose();
    this.settingsMenu.dispose();
    this.exportPanel.dispose();
    this.waterFx.dispose();
    this.oxygenHud.dispose();
    this.vehicleMenu.dispose();
    this.gotoPanel.dispose();
    this.parking.dispose();
    this.stationStructures.dispose();
    this.mall.dispose();
    this.power.dispose();
    this.engBoundary.dispose();
    this.library.dispose();
    this.evlab.dispose();
    this.protoBuilding.dispose();
    this.placedBuildings.dispose();
    this.fillBuildings.dispose();
    this.plotYards.dispose();
    this.airport.dispose();
    this.airportSea.dispose();
    this.airplanes.dispose();
    this.planeRider.dispose();
    this.playerJet.dispose();
    this.playerPlane.dispose();
    this.army.dispose();
    this.agro.dispose();
    this.farm.dispose();
    this.infra.dispose();
    this.tankCannon.dispose();
    this.explosions.dispose();
    this.treeDestruction.dispose();
    this.busStops.dispose();
    this.trafficLights.dispose();
    this.j1Masts.dispose();
    this.streetLights.dispose();
    this.ringStructures.dispose();
    this.stackJ1.dispose();
    this.hkInterchange.dispose();
    this.groundJ1.dispose();
    this.autoPads.dispose();
    this.rteLayer.dispose();
    this.j300Layer.dispose();
    this.ringUTurnLayer.dispose();
    this.stationPhysics.dispose();
    this.roadSignPhysics.dispose();
    this.jumpRamps.dispose();
    this.ringStructurePhysics.dispose();
    this.buildingPhysics.dispose();
    this.lighthouseLight?.dispose();
    this.trainRider.dispose();
    this.ridePrompt.dispose();
    this.doorPrompt.dispose();
    this.buildingInteract.dispose();
    this.toast.dispose();
    this.jobs.dispose();
    this.fishTrade.dispose();
    this.cargo.dispose();
    this.sellHubs.dispose();
    this.extras.dispose();
    this.economy.dispose();
    this.birds.dispose();
    this.animals.dispose();
    this.police.dispose();
    
    this.input.dispose();
    for (const p of [...this.people.onFoot]) this.people.dispose(p);
    this.vehicles.dispose();
    this.helis.dispose();
    this.boats.dispose();
    this.ships.dispose();
    this.player.dispose();
    this.railPhysics.dispose();
    this.portPhysics.dispose();
    this.railDebug.dispose();
    this.roadCentre.dispose();
    this.plotLayer.dispose();
    this.photo360.dispose();
    this.videoRecorder.dispose();
    this.trainPhysics.dispose();
    this.signalLayer.dispose();
    this.stationSigns.dispose();
    if (this.stationArch) { this.world.root.remove(this.stationArch); this.stationArch.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); }
    this.roadSigns.dispose();
    this.centralPark.dispose();
    this.riverWalk.dispose();
    this.hkGarden.dispose();
    this.trains.dispose();
    this.trainLayer.dispose();
    this.world.dispose();
    this.physics.dispose();
    this.renderer.dispose();
  }
}
