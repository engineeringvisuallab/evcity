# Prompt for the next chat (copy everything below the line)

---

EVCity project (Three.js + TypeScript). Ami ekta notun chat shuru korchi. Upload kora files: `277evcity.zip` (amar original project) ar `EVCity_ALL_CHANGED_FILES_v2.zip` (ager chat er shob notun / changed file, prothom theke shesh porjonto).

**Age ja hoyeche (ager chat):**
1. Engineering Institute campus (`eng-campus`): C0-C5c + FIX1 (mosque + medical side by side) + FIX2 (big lake) shesh. Details: `HANDOFF_CAMPUS_BN.md`, `CHANGES_CAMPUS_BN.md`, plan image `docs/campus_plan.png`. Campus ta ekta display campus; lab / workshop gulo prototype; real site alada.
2. "Real Site Visit": `0` key er box e campus + 17 ti engineering site er button (`src/engineering/InfraArrival.ts`, `src/ui/GotoPanel.ts`), jump er pore Tour menu khule (`src/tour/TourManager.ts` `openMenu`). `src/core/Engine.ts` zip e nei: `ENGINE_PATCH_C5.txt` er 3 ti edit hate korte hobe.
3. Waste Management Complex (`eng-waste`, pad 320 x 210 at (210, -2735)): W0, W1 (gate, weighbridge, wheel wash, admin, lab, trucks), W2 (tipping hall, recycling MRF, bays, forklift, fire tank), W3 (waste-to-energy plant, compost yard, biogas plant) shesh. Details: `HANDOFF_WASTE_BN.md`, plan image `docs/waste_plan.png`.

**Baki kaj (ei order e, ek step ek chat e):**
- **W4:** sanitary landfill cell (liner, leachate collection, leachate pond + treatment, gas wells, cover soil, working face with compactor), x 25..150, z -95..-40; ar gate theke R6-13 porjonto access drive (site drive, campus drive er moto: `campus/parts/drive.ts` + `keep` rect).
- **W5:** voiced tour (inline text ke `src/i18n/voice/waste.en.ts` e anbo), `scripts/waste-test.ts` (campus-test er moto), `CHANGES_WASTE_BN.md`.
- **Campus e chhoto kaj:** Shaheed Minar er pashe chhoto pond (100, 73) rakhbo na shoriye bagan korbo (amar decision lagbe); jodi chai access drive ke real road banano (RoadNetwork e alada step, road rules mene); Bengali narration; real mp3 file.
- **Baki 12 ti blank engineering area** (site check age korechi, `scripts/campus-site-check.ts` `AREA=eng-xxx W=300 H=200 MIN_ROAD=30 EDGE=30 npx tsx scripts/campus-site-check.ts`): best next = `eng-transport` (relief 6 m, road dure). `eng-structures` (relief 10.7), `eng-nuclear` (13.5) kothin; `eng-steel` M8 motorway diye kata + dhalu; `eng-aerospace`, `eng-fire-safety`, `eng-rural` e 300 x 200 pad fit hoy na (choto pad lagbe); `eng-biomed` relief 26, `eng-geotech` 69. Baki: gas field, offshore, shipyard (nodi / jol dorkar).

**Kaj korar niyom (ager chat e jemon cholechhe):**
- Banglish, chhoto ar sohoj vashay. Prothome 5-6 line plan, tarpor kaj, shesh e STOP ar amar OK chaibe.
- Shudhu changed file er zip dibe. Notun site er pattern = campus / waste module (`src/engineering/<group>/<site>/`, `InfraSites.ts` placement, `EngineeringZones.ts` gate, `src/engineering/index.ts` register, tests e site add).
- Je test / build chalaio tar PASS / FAIL likhbe, ja chalao ni sheta "NOT RUN" likhbe. Nijer vul pele nijer vul bolbe.
- Known purono problem (amar original zip e o ache): `tsc` e 3 ti `src/agro` error (tai `npm run build` thame, `npx vite build` kaj kore); `eng-zones-test` e 3 ti FAIL (eng-automation water + rail, eng-tech-park rail); `engineering-tour-test` e headless `classList` TypeError; `infra-test` e onek site e "road touches the pad".
- Ami game e 3D te dekhe ja bolbo sheta age thik korbo.

Prothome `HANDOFF_WASTE_BN.md` pore W4 er plan (5-6 line) dao.
