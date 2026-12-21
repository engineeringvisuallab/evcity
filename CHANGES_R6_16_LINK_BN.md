# R6-16: R4-13 theke R6-8 porjonto notun 6 lane road (21 Dec 2026)
- Notun: `src/roads/r6/R6LinkData.ts`, `scripts/r6-16-link.ts`. Changed: `src/roads/RoadNetwork.ts` (R6_LINK_DATA jora), `src/core/Config.ts` (`roads.r6Link`, ar ager river change gulo; eita latest Config, tai ei zip ta SHESH e paste koro), `HANDOFF_RIVER.md` (section 10).
- Road: 840 m, 6 lane, ~150 m nodi bridge, grade <= 3.5 %, min radius 317 m. Off: `Config.roads.r6Link.enabled = false`.
- Test: tsc, road / R6 / bridge checks ager moto, bigwater-test ar river-reconnect-test ALL OK. Game e dekha NOT verified.
- File delete lagbe na (kono .bat nai).
