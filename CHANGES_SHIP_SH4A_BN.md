# SHIPS SH-4a: container ship (EVCity_Ships_SH4a_v1.0)

Purono static (box) container ship soriye ashol, cholar container ship dewa hoyeche.

1. Container ship model: src/ships/ContainerShipModel.ts
   300 m x 42 m, bluff hull, stern e accommodation + funnel + mast, hatch cover, 15 bay x 14 row, 3..7 tier = ~818 container (ek InstancedMesh). model.slots[i] = prottek box er jayga, model.setBox(i, false) = box tule nao (SH-4b te crane eta use korbe).
2. Approach channel (dredge): PortPlan CHANNEL + PortFormation. 17 m gobhir, 110 m chowra: sea theke breakwater er purbo pranto ar tanker berth er majh diye (x 2240), tarpor basin diye pashchime (z 3110). Agey ei jaygay pani 11-12 m chilo, draft 12 m er jahaj dhukte parto na. (Terrain change: port er chaaridik o ektu bodlabe.)
3. Route: ShipRoutes.containerRoute(): x 1890 e quay te (agey static ship jekhane chilo), starboard quay er dike. Basin e ghurar jayga nai (232 m < 300 m), tai bhitore forward ashe, berth theke STERN-FIRST peechhone sea porjonto jay (astern phase), shekhane ghure bahire jay.
4. Shared lane: ek shomoy shudhu ek ta ship channel/basin e chole (ShipTraffic.canStart + MOVING_PHASES); onno ta quay te opekkha kore.
5. ShipManager ekhon multi-ship: container + ferry, duita-i game shuru te quay te.
6. ShipPhysics: shob ship er hull solid collider (boat/shamtar player dhuke jabe na).
7. PortLayout: static container ship bad.
8. Preview: container ship o dekha jay (preview-ships.html).

Test (npx tsx scripts/ship-route-test.ts): ferry + container, pani (draft+margin) route er niche shob jayga e ok (container min 16.2 m, need 13.5), full call, speed/accel, 3 ghonta e duita ship ek shathe move kore na, ship duita 150 m er kachakachi ashe na. ship-walk-test (ferry) o abar pass.

Timing: container 15 min quay te thake, ferry 4 min. Container ship er ek ta call ~50 min.
Ekhono nai: crane diye container load/unload (SH-4b), truck/RTG (SH-4c), bulk/tanker dynamic.
