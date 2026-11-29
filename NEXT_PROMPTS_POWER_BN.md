# NEXT PROMPTS (copy-paste, ek chat-e ek ta)

Prottek chat-e `evcity_full.zip` attach koro. Prothom message-er sheshe jei prompt lagbe seta paste koro.

## Common (shob prompt-er shuru-te)
```
Ami evcity game korchi. evcity_full.zip attach korlam. Ami Banglish e likhi, tumio Banglish e, chhoto ar shohoj bhashay uttor dao. Ami coding jani na.
Niyom: ek chat-e ek step. Shudhu changed file dao (repo path soho, zip kore) + handoff md update. src bodlanor age shohoj bhashay bolo kon file-e ki bodlabe. Jei check chalano hoy ni shetake "NOT RUN" likho; "ALL PASS" shudhu headless chalanor por. Kono decision ami na bolle nijer matha theke nebe na, proshno koro (tappable hole bhalo). Rail plan, ring, J1 arm bodlabe na; Config.ts / RoadNetwork.ts shudhu dorkar hole, age bole. PERFORMANCE_RULES.md mane cholo.
```

## 0. Age tumi nijer PC-te chalao (ami sandbox-e pari ni)
```
npm install
npm run typecheck
npm run test:power-route
npm run test:power-mesh
npm run dev
```
Game-e: Engineering site-er kache jao (Thermal, Dam, Grid, Renew), tower ar cable dekho. Kono error / jhamela hole screenshot ba error text pathao.

## 1. Power P2 fix (game-e dekhe)
```
HANDOFF_POWER_LINES_BN.md pore nao (Part B, C, Done log P2). Step P2 fix: ami game chalie tower / cable dekhlam. Ja dekhlam: <ekhane likho: tower thik / cable jhule / tower mati-te dhuke / pahari-te vul jayga / lag / error text>. Ja ja thik korte hobe shob thik koro. npm run typecheck ar test:power-mesh error thakle shetao.
```

## 2. Power P3: site-e power + electric shock
```
HANDOFF_POWER_LINES_BN.md pore nao. Step P3: (a) prottek site-er terminal tower theke site-er bhetore gantry / substation, (b) line "live" hobe jodi plant theke grid-er sathe jora ar plant chalu thake, site "power pay" (light / indicator), (c) live cable-e chhunle / kache gele electric shock (player, gari, helicopter). Age proshno ek message-e jiggesh koro (tappable): power-er indicator kothay dekhabe, shock-e koto damage ar kon dure, power cut hole ki hobe, helicopter cable-e legele ki hobe.
```

## 3. Power P4: 11 kV pole line (road-er pashe, shohor ar pump station)
```
HANDOFF_POWER_LINES_BN.md pore nao. Step P4: real world-er moto 11 kV pole line, road-er pavement-er baire, ~40-50 m por por, bend-e dui pole, pump station ar shohor area-te. Age proshno: kon road / city area, transformer kothay, pole-e street light lagbe kina.
```

## 4. Power P5: map + performance + final
```
HANDOFF_POWER_LINES_BN.md pore nao. Step P5: map / minimap-e power line dekhano, draw call / triangle ginti, low / medium / high, mobile, full test, HANDOFF final update.
```
