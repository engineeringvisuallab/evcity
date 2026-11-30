# CHANGES_ISLANDS_S6_1_BN.md - Island upgrade (30 Nov 2026)

User er kotha: island aro barate hobe; 3/4 ta island boro (jate city banano jay, bridge pore); panir niche kono island na; kisu uchu, kisu pahari, kisu real pathure pahar (khara cliff, chobi er moto).

## Ki bodlalam
- EDIT src/terrain/SeaIslands.ts: notun kind `'cliff'` (real rock mountain). Khara dewal `wallW` m (default 26 m) er moddhe sagor theke uthe jay (80-85 deg), dewal er mathar lip ghure ghure uthe, upore pathure pahari top. Dewal er niche sagor sheedhe gobhir (shelf steep). Onno kind (flat / hilly / dune ...) hubohu ager moto.
- EDIT src/terrain/SeaAllIslands.ts: 12 -> 16 island (Island 14 .. 29).
- EDIT scripts/sea-all-islands-test.ts: notun check (nicher list) + ager blend-strip test bug fix (north / south strip ager x +-10000 chilo, ekhon core er width +-5700).
- NEW docs/sea_all_plan.png: notun map.

| Island | Dhoron | Land | Peak | Kothay |
|---|---|---|---|---|
| 14 | BORO pahari (city er jonno kichu nich ongsho) | 10.8 km2 | 141 m | uttor |
| 17 | ROCK MOUNTAIN (ager reef ring BAD, ekhon jol er upore) | 2.4 km2 | 252 m | purob |
| 18 | CITY island (flat, creek) | 8.9 km2 | 10 m | dokkhin-purob |
| 20 | CITY island (flat, lake) | 12.7 km2 | 10 m | poshchim |
| 21 | UCHU pahari | 9.1 km2 | 231 m (ager 96) | dokkhin |
| 25 | pahari (ektu uchu) | 2.2 km2 | 80 m (ager 48) | uttor-poshchim |
| 26 | NOTUN CITY island (flat, creek) | 12.3 km2 | 10 m | purob |
| 27 | NOTUN ROCK MOUNTAIN | 1.3 km2 | 180 m | poshchim-uttor |
| 28 | NOTUN ROCK MOUNTAIN, shobcheye uchu | 1.3 km2 | 304 m | dokkhin-poshchim |
| 29 | NOTUN ROCK MOUNTAIN | 1.2 km2 | 142 m | dokkhin-purob kone |
Baki (15, 16, 19, 22, 23, 24) ager moto.

## Test (shotti run, ei session e)
`tsx scripts/sea-all-islands-test.ts` ALL PASS: 16 island; kono island jol er niche na (shob island e dry land, shobcheye nichu peak 2.7 m); 4 ta boro (>= 7 km2); 3 city island er 98-99 % ground 3 deg er cheye flat; 4 rock mountain e 80-84 deg khara dewal; core theke min 1000 m; kono 2 island overlap na; map edge theke >= 300 m; ager square + ager south sea + 700 m blend e 13000 random point islands on / off IDENTICAL.
Ager test: sea-all-test, sea-south-check, sea-minimap-check, map-limit-test ALL PASS.
NOT run: `npx tsc --noEmit` / `npm run build` (ei session e node_modules nai), game e dekha, FPS, phone.

## Jante hobe
- Cliff er rong ekhon-o shared terrain shader er: khara jaygay rock (dhushor-beige) hoy, chobi er moto komla / shada limestone na. Pore alada step e tint dewa jabe.
- Notun island e ekhon-o gach / ghas / pakhi nai (age er moto). City bridge ekhon na (tomar kotha), pore.
- Island 26 / 18 / 20 core theke ~1.0-1.5 km dure (blend + shelf er jonno), bridge er shomoy ei duratto dhorte hobe.
