# Porer chat er prompt (copy kore din, sathe latest evcity.zip attach korun)

EVCity game (evcity.zip). Banglish e reply dibe.
Ek bar e ek ta step. Protita step er por shudhu changed file er zip, amar "ok" er por porer step.

AGE POROBE: HANDOFF_RIVER_SOUTH_BN.md, HANDOFF_RIVER.md, docs/river_south_trace.json, docs/river_south_plan.png

HOYE GECHE: RS-1 (dokkhin er choura mohona), RS-2a (M8 uchu lomba bridge), R2-28 er nodi-pasher loop bad.

BAKI STEP (ei order e)
1. RS-2b: R4-20 lomba bridge (pani theke kompokkhe 8 m, ramp 6% er moddhe). R6-3 er matha chhete dokkhin par e anbe.
2. RS-3a: station soriye dokkhin par e (prostab south-interchange), RailPlan.ts. Jayga age scan kore dekhabe. Check: rail-plan-test, rail vs building / road.
3. RS-3b: south-1 ar ring-south er rail bridge. Check: rail-mesh-test, clearance.
4. RS-4: 12 ta power tower dui par e. M8 er upor conductor clearance dekhbe.
5. RS-5: STP / SWTP er par bakano (plant sorbe na), intake pani pay kina, fill building, gach, protection wall.
6. RS-6: puro check + amar game screenshot.

ALADA BAKI (RS shesh hole, ba ami bolle)
- Screenshot er 3 ta lal dag (X chhara): ami ki bolbo seta mene: ______
- W1/W1b walkway: kinar e dhap (max 1.44 m), nala / culvert verify.
- N menu: EVCity logo "gari dakun" button er upor.
- T3b, T4, T5, T6; rail er notun poth e building / road check.
- HANDOFF_RIVER.md section 8 (airport er nodi, N0-N5): ekhono lagbe kina age jiggesh korbe.

NIYOM
- CRLF line ending thik rakhbe. Handoff update korbe.
- Je check chalao nai take PASS likhbe na. Game er chehara shudhu amar screenshot dekhe bolbe.
- scripts/power-route-check.ts PowerRoutesData.ts notun kore likhe; chalale git checkout diye ferot anbe (RS-4 chhara).
- Check baseline: bigwater-test (FAIL, road point), ring-drive-check (2 FAIL, ager), ring-bridge-mesh-check (7 FAIL, ager).
