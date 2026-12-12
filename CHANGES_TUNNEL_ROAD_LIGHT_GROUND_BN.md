# Tunnel fix (2026-12-12): road, light, niche pore jawa

1. Tunnel er vitore road: ribbon terrain height nicchilo (pahar er upore akto). Ekhon tunnel e road er nijer height.
2. Light: lining + lamp nijei jole (vertex glow), road er upor lamp er alo (additive sheet). Real light nai, tai halka.
3. Tunnel er pashe o mukhe niche pora: terrain hole puro 3.9 m triangle kete felto. Ekhon tube er baire r mukher ongsho chhoto piece e abar bosano (TunnelGround.ts, collider soho).

Files: src/roads/RoadMesh.ts, src/roads/sealink/RoadTunnel.ts, src/roads/sealink/TunnelGround.ts (notun), src/roads/ring/RingStructureLayer.ts, src/core/Engine.ts

## Round 2
- Portal er jhir jhir: ek jaygay duita face chilo, ekhon ekta.
- Tunnel er vitor unlit (rod dhoke na), holud band soru kora, wall light fixture + wall er upor alo.
- Vitorer "pathor" ta: chunk er skirt tunnel e jhulchilo, kete dewa (TerrainMeshData.ts).
- Extra cut: proti tunnel e ekta fuel lay-by r ekta charging lay-by (ulta dike), pump/charger, board, minimap icon. TunnelBays.ts, FuelAreas.ts.
