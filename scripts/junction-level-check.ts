// ROAD LEVEL 1 check (2026-12-02): grade breaks of the road surface through the junctions. For every junction point (the centreline on another
// road's asphalt, not on a bridge) the grade 10 m before and 10 m after is compared; a change of more than 3 % is listed.
// MAJOR=1: only where this road is the BIGGER one (its line must stay smooth); default: where it is the smaller one (its approach).
// Run: MAJOR=1 npx tsx scripts/junction-level-check.ts   (numbers only, nothing is changed)
import { TerrainGenerator } from '../src/terrain/TerrainGenerator';
import { Config } from '../src/core/Config';
const g = new TerrainGenerator(Config.world.seed);
const net = g.roads as any; const sc = g.makeSample();
const out: any[] = []; let jtot = 0;
for (let ri = 0; ri < net.roads.length; ri++) {
  const r = net.roads[ri]; if (r.earth) continue;
  const n = r.xs.length, last = r.closed ? n : n - 1;
  const P: {s:number;x:number;z:number;y:number;h:number;deck:boolean}[] = [];
  for (let i = 0; i < last; i++) { const j=(i+1)%n; const len=Math.hypot(r.xs[j]-r.xs[i],r.zs[j]-r.zs[i]); const k=Math.max(1,Math.ceil(len/2));
    for (let m=0;m<k;m++){const t=m/k; const x=r.xs[i]+(r.xs[j]-r.xs[i])*t, z=r.zs[i]+(r.zs[j]-r.zs[i])*t; g.sample(x,z,sc); P.push({s:r.cum[i]+len*t,x,z,y:r.ys[i]+(r.ys[j]-r.ys[i])*t,h:sc.h,deck:r.bridgeOf[i]>=0||r.bridgeOf[j]>=0});}}
  const W = 5; // 10 m windows (2 m spacing)
  for (let q = W; q < P.length - W; q++) {
    if (!(net.otherAsphaltAt(P[q].x,P[q].z,P[q].y,0,999,ri) === (process.env.MAJOR ? 1 : 2))) continue; // centre on a junction, this road the bigger (MAJOR=1) or the smaller one
    if (P.slice(q-W,q+W+1).some(p=>p.deck)) continue;
    jtot++;
    for (const key of ['y','h'] as const) {
      const g1 = (P[q][key]-P[q-W][key])/(P[q].s-P[q-W].s), g2 = (P[q+W][key]-P[q][key])/(P[q+W].s-P[q].s);
      const dg = Math.abs(g2-g1);
      if (dg > 0.03) out.push({ road:r.name, tier:r.tier, key, s:Math.round(P[q].s), x:Math.round(P[q].x), z:Math.round(P[q].z), g1:+(g1*100).toFixed(1), g2:+(g2*100).toFixed(1) });
    }
  }
}
const cl: any[] = []; for (const b of out) { const c = cl.find(c=>c.road===b.road&&c.key===b.key&&Math.hypot(c.x-b.x,c.z-b.z)<40); if (c) { if (Math.abs(b.g2-b.g1)>Math.abs(c.g2-c.g1)) Object.assign(c,b); } else cl.push(b); }
cl.sort((a,b)=>Math.abs(b.g2-b.g1)-Math.abs(a.g2-a.g1));
console.log('levelInfo', JSON.stringify(net.levelInfo)); console.log('junction points checked', jtot, 'grade breaks > 3% (design y):', cl.filter(c=>c.key==='y').length, '(ground h):', cl.filter(c=>c.key==='h').length);
for (const c of cl.slice(0,45)) console.log(JSON.stringify(c));
