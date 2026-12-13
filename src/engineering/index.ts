/**
 * Public entry of the engineering module. The game (or the preview) only imports from here.
 * To add a new infrastructure: create its folder, export an InfrastructureDef, and add ONE line below.
 */
import { registerInfrastructure } from './core/registry';
import { swtpDef } from './civil/water-supply/swtp';
import { stpDef } from './civil/wastewater/stp';
import { thermalDef, gridDef, techDef } from './electrical';
import { mechDef, autoDef, vehicleDef, aircraftDef } from './mechanical';
import { damDef, pumpStationDef, mineLoadDef, geotechDef } from './civil';
import { chemDef } from './chemical';
import { renewDef } from './renewable';
import { textileDef } from './materials';
import { nuclearDef } from './nuclear';
import { gasFieldDef } from './resource';
import { offshoreDef } from './offshore';
import { campusDef } from './education';
import { wasteDef } from './environmental';
import { transportDef } from './civil/transport';
import { structuresDef } from './civil/structures';
import { steelDef } from './materials/steel';
import { aerospaceDef } from './aerospace';
import { biomedDef } from './biomedical';
import { fireDef } from './safety';
import { ruralDef } from './rural';
import { quarryDef } from './resource/quarry';
import { shipyardDef } from './marine/shipyard';
import { saltWorksDef } from './chemical';

export * from './core/types';
export { InfraTour, estimateSpeech } from './core/InfraTour';
export { PIPE_COLORS } from './core/materials';
export { getInfrastructureDef, listInfrastructure, registerInfrastructure } from './core/registry';

export function registerBuiltinInfrastructure(): void {
  registerInfrastructure(swtpDef);
  registerInfrastructure(stpDef);
  registerInfrastructure(thermalDef);
  registerInfrastructure(gridDef);
  registerInfrastructure(mechDef);
  registerInfrastructure(aircraftDef);
  registerInfrastructure(damDef);
  registerInfrastructure(pumpStationDef);
  registerInfrastructure(mineLoadDef);
  registerInfrastructure(geotechDef);
  registerInfrastructure(chemDef);
  registerInfrastructure(autoDef);
  registerInfrastructure(renewDef);
  registerInfrastructure(vehicleDef);
  registerInfrastructure(techDef);
  registerInfrastructure(textileDef);
  registerInfrastructure(nuclearDef);
  registerInfrastructure(gasFieldDef);
  registerInfrastructure(offshoreDef);
  registerInfrastructure(campusDef);
  registerInfrastructure(wasteDef);
  registerInfrastructure(transportDef);
  registerInfrastructure(structuresDef);
  registerInfrastructure(steelDef);
  registerInfrastructure(aerospaceDef);
  registerInfrastructure(biomedDef);
  registerInfrastructure(fireDef);
  registerInfrastructure(ruralDef);
  registerInfrastructure(quarryDef);
  registerInfrastructure(shipyardDef);
  registerInfrastructure(saltWorksDef);
  // registerInfrastructure(wtpGroundwaterDef);  // later ...
}
