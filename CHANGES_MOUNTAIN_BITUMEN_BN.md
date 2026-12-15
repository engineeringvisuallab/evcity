# পাহাড়ি রাস্তা + bitumen road — 2026-12-14
- সব পাহাড়ি road stretch: পাশে উঁচু খাড়া cliff, ৫ রকম রং (golden, slate, rust, সবুজ উপত্যকা, limestone), কিছু জায়গা খোলা view
- গাছ: শুধু পাহাড়ি road এর পাশে কমানো (style অনুযায়ী), লম্বা poplar ধরনের কিছু; অন্য জায়গা আগের মতো
- Road থেকে ১৬ মিটারের মধ্যে, পানি, rail, building, farm, power line এর জায়গায় মাটি বদলায় না
- Road texture: box-box বাদ, কালচে bitumen
- বন্ধ করতে: src/terrain/MountainRoads.ts → MOUNTAIN.enabled = false
- Tunnel: আলো কম (wall, lamp, glow), road এর উপর সাদা ত্রিভুজ দাগ fix (RoadTunnel.ts, RingStructureLayer.ts)
- সংশোধন: শুধু আগে থেকে থাকা পাহাড় বদলায়; সমতল জায়গায় নতুন পাহাড় বা গাছ কমানো নেই
