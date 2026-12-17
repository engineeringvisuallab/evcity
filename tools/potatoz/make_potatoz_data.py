#!/usr/bin/env python3
"""
GLB (Blender export)  ->  src/vehicles/PotatoZData.ts   (EVCity "Potato Z")

Usage (repo root):   python3 tools/potatoz/make_potatoz_data.py  path/to/Untitled.glb

What it does
  * reads the glTF 2.0 binary (no textures needed: plain PBR colours),
  * flattens the node tree into world matrices and converts the model frame
    (GLB: nose = +X, across = Z, up = Y)  ->  game frame (nose = +Z, left = +X, up = Y, ground = y 0),
  * drops the showroom floor and the Look_Target empty,
  * sorts every mesh into a damage stage (see STAGE_RULES) and merges meshes of the same
    (stage, material) into ONE mesh (190 meshes -> a few dozen draw calls),
  * the four wheels are exported ONCE (wheel-local frame, axle = local Y) and the game spins them,
  * packs positions as Int16 (per-mesh bounding box) and normals as Int16, indices as Uint16, as base64.
Re-run it after every Blender export: nothing else has to change.
"""
import base64, json, struct, sys, re
import numpy as np

SRC = sys.argv[1] if len(sys.argv) > 1 else 'Untitled.glb'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'src/vehicles/PotatoZData.ts'

SKIP = re.compile(r'^(Studio_Floor|Look_Target)')
# first match wins. stage: 0 shell (always stays) | 1 comes off at 75 % damage | 2 at 50 % | 3 at 28 % | 4 only when it blows up
STAGE_RULES = [
    (r'^(Potato_Body)', None),  # decided per primitive (material), see below
    (r'^(Front_Splitter|Grille|HL_|Headlight|Badge|Ornament)', 1),
    (r'^(Rear_Diffuser|Diffuser_Fin|TL_|Taillight|Plate|Exhaust)', 2),
    (r'^(Mirror|WS_|Windshield)', 3),
    (r'^(Carpet|Console|Dash|Digital_Display|Gauge_|Headrest|Pedal_|Pod_Hood|Screen_|Seat_|Shifter_|Start_Button|SW_|SteeringWheel|Vent_|Rear_Deck|Rear_Fairing)', 4),
]
WHEEL_NODES = ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR']


def load(path):
    d = open(path, 'rb').read()
    jl = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + jl])
    off = 20 + jl
    bl = struct.unpack('<I', d[off:off + 4])[0]
    return j, d[off + 8:off + 8 + bl]


J, BIN = load(SRC)
ACC, BV = J['accessors'], J['bufferViews']


def accessor(i):
    a = ACC[i]
    v = BV[a['bufferView']]
    ncomp = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    dt = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}[a['componentType']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    arr = np.frombuffer(BIN, dtype=dt, count=a['count'] * ncomp, offset=o)
    return arr.reshape(a['count'], ncomp) if ncomp > 1 else arr


def trs(n):
    if 'matrix' in n:
        return np.array(n['matrix'], dtype=np.float64).reshape(4, 4).T
    t = n.get('translation', [0, 0, 0])
    q = n.get('rotation', [0, 0, 0, 1])
    s = n.get('scale', [1, 1, 1])
    x, y, z, w = q
    R = np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ])
    M = np.eye(4)
    M[:3, :3] = R @ np.diag(s)
    M[:3, 3] = t
    return M


NODES = J['nodes']
PARENT = {}
for i, n in enumerate(NODES):
    for c in n.get('children', []):
        PARENT[c] = i


def world(i):
    M = trs(NODES[i])
    while i in PARENT:
        i = PARENT[i]
        M = trs(NODES[i]) @ M
    return M


def under(i, name_idx):
    while True:
        if i == name_idx:
            return True
        if i not in PARENT:
            return False
        i = PARENT[i]


# GLB frame -> game frame: x_g = -z, y_g = y, z_g = x   (rotation of -90 deg about Y: nose +X -> +Z)
FRAME = np.array([[0, 0, -1, 0], [0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, 1]], dtype=np.float64)

MATS = J['materials']


def mat_def(i):
    m = MATS[i]
    pbr = m.get('pbrMetallicRoughness', {})
    ext = m.get('extensions', {})
    c = pbr.get('baseColorFactor', [1, 1, 1, 1])[:3]
    e = m.get('emissiveFactor', [0, 0, 0])
    es = ext.get('KHR_materials_emissive_strength', {}).get('emissiveStrength', 1.0)
    kind = 'std'
    if m['name'] == 'Potato_Skin':
        kind = 'paint'
    elif 'KHR_materials_transmission' in ext:
        kind = 'glass' if m['name'] == 'Glass' else 'lens'
    elif any(e):
        kind = 'emit'
    return {
        'n': m['name'], 'k': kind,
        'c': [round(v, 4) for v in c],
        'm': round(pbr.get('metallicFactor', 1.0), 3),
        'r': round(pbr.get('roughnessFactor', 1.0), 3),
        'e': [round(v, 4) for v in e], 'es': es,
        'cc': round(ext.get('KHR_materials_clearcoat', {}).get('clearcoatFactor', 0), 3),
    }


def prim_geometry(prim, M):
    P = accessor(prim['attributes']['POSITION']).astype(np.float64)
    N = accessor(prim['attributes']['NORMAL']).astype(np.float64)
    idx = accessor(prim['indices']).astype(np.int64)
    L = M[:3, :3]
    NM = np.linalg.inv(L).T
    Pw = P @ L.T + M[:3, 3]
    Nw = N @ NM.T
    Nw /= np.maximum(np.linalg.norm(Nw, axis=1, keepdims=True), 1e-12)
    # flip winding when the matrix mirrors (negative determinant)
    if np.linalg.det(L) < 0:
        idx = idx.reshape(-1, 3)[:, ::-1].reshape(-1)
    return Pw, Nw, idx


def stage_for(name, mat_name):
    for pat, st in STAGE_RULES:
        if re.match(pat, name):
            if st is None:  # Potato_Body: the skin is the shell, the cognac lining is interior, the wheel wells are shell
                return 4 if mat_name.startswith('Leather') else 0
            return st
    return 2  # unknown extras: treat as a rear/side add-on that can break off


body_groups = {}   # (stage, mat) -> lists
wheel_groups = {}  # mat -> lists
used_mats = {}


def mat_index(i):
    if i not in used_mats:
        used_mats[i] = len(used_mats)
    return used_mats[i]


def add(groups, key, Pw, Nw, idx):
    g = groups.setdefault(key, {'P': [], 'N': [], 'I': [], 'v': 0})
    g['P'].append(Pw)
    g['N'].append(Nw)
    g['I'].append(idx + g['v'])
    g['v'] += len(Pw)


wheel_root = {n: next(i for i, x in enumerate(NODES) if x.get('name') == n) for n in WHEEL_NODES}
ref = wheel_root['Wheel_FL']
wheel_centres = {}
for n, i in wheel_root.items():
    t = world(i)[:3, 3]
    wheel_centres[n] = [float(-t[2]), float(t[1]), float(t[0])]  # game frame

for i, n in enumerate(NODES):
    if 'mesh' not in n:
        continue
    name = n.get('name', '')
    if SKIP.match(name):
        continue
    in_wheel = [w for w, wi in wheel_root.items() if under(i, wi)]
    if in_wheel:
        if in_wheel[0] != 'Wheel_FL':
            continue  # the four wheels are identical: export the front-left one only
        M = np.linalg.inv(world(ref)) @ world(i)  # wheel-local frame (axle = local Y), NOT converted: the game rotates it
    else:
        M = FRAME @ world(i)
    for prim in J['meshes'][n['mesh']]['primitives']:
        mi = prim['material']
        Pw, Nw, idx = prim_geometry(prim, M)
        if in_wheel:
            add(wheel_groups, mi, Pw, Nw, idx)
        else:
            add(body_groups, (stage_for(name, MATS[mi]['name']), mi), Pw, Nw, idx)

blob = bytearray()
descr = {'body': [], 'wheel': []}


def pack(groups, kind):
    global blob
    for key in sorted(groups, key=lambda k: (k if isinstance(k, tuple) else (9, k))):
        g = groups[key]
        P = np.concatenate(g['P'])
        N = np.concatenate(g['N'])
        I = np.concatenate(g['I'])
        assert len(P) < 65536, 'too many vertices in one merged mesh: %s' % (key,)
        lo, hi = P.min(axis=0), P.max(axis=0)
        ext = np.maximum(hi - lo, 1e-6)
        q = np.round((P - lo) / ext * 65535 - 32768).astype(np.int16)
        nq = np.round(np.clip(N, -1, 1) * 32767).astype(np.int16)
        iq = I.astype(np.uint16)
        while len(blob) % 4:
            blob.append(0)
        po = len(blob); blob += q.tobytes()
        while len(blob) % 4:
            blob.append(0)
        no = len(blob); blob += nq.tobytes()
        while len(blob) % 4:
            blob.append(0)
        io = len(blob); blob += iq.tobytes()
        stage, mi = key if isinstance(key, tuple) else (None, key)
        d = {'m': mat_index(mi), 'v': int(len(P)), 'i': int(len(I)), 'po': po, 'no': no, 'io': io,
             'lo': [round(float(v), 5) for v in lo], 'ex': [round(float(v), 5) for v in ext]}
        if stage is not None:
            d['s'] = stage
        descr[kind].append(d)


pack(body_groups, 'body')
pack(wheel_groups, 'wheel')
mats = [None] * len(used_mats)
for src_i, dst_i in used_mats.items():
    mats[dst_i] = mat_def(src_i)

# measurements for the spec (game frame, metres)
allp = np.concatenate([np.concatenate(g['P']) for g in body_groups.values()])
info = {
    'wheel_centres': wheel_centres,
    'bbox_lo': [round(float(v), 3) for v in allp.min(axis=0)],
    'bbox_hi': [round(float(v), 3) for v in allp.max(axis=0)],
}

ts = []
ts.append('// GENERATED by tools/potatoz/make_potatoz_data.py from the Blender export (do not edit by hand: re-run the script).')
ts.append('// EVCity "Potato Z": game frame (nose = +Z, left = +X, up = Y, ground = y 0). Wheels are in their own frame (axle = local Y).')
ts.append('// Measured: ' + json.dumps(info))
ts.append('export interface PZMat { n: string; k: \'std\' | \'paint\' | \'glass\' | \'lens\' | \'emit\'; c: number[]; m: number; r: number; e: number[]; es: number; cc: number }')
ts.append('export interface PZMesh { m: number; v: number; i: number; po: number; no: number; io: number; lo: number[]; ex: number[]; s?: 0 | 1 | 2 | 3 | 4 }')
ts.append('export const PZ_MATS: PZMat[] = ' + json.dumps(mats, separators=(',', ':')) + ';')
ts.append('export const PZ_BODY: PZMesh[] = ' + json.dumps(descr['body'], separators=(',', ':')) + ';')
ts.append('export const PZ_WHEEL: PZMesh[] = ' + json.dumps(descr['wheel'], separators=(',', ':')) + ';')
ts.append('export const PZ_WHEEL_CENTRES: Record<string, number[]> = ' + json.dumps(wheel_centres, separators=(',', ':')) + ';')
ts.append("const PZ_B64 = '" + base64.b64encode(bytes(blob)).decode() + "';")
ts.append('''
let blobCache: Uint8Array | null = null;
function blobBytes(): Uint8Array {
  if (!blobCache) {
    const s = atob(PZ_B64);
    const u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    blobCache = u;
  }
  return blobCache;
}

export interface PZDecoded { pos: Float32Array; nrm: Float32Array; idx: Uint16Array }

/** Unpacks one merged mesh to plain Float32 buffers. `dy` is added to every height (body parts sit on the game's chassis-local ground, wheels get 0). */
export function decodePZ(mesh: PZMesh, dy = 0): PZDecoded {
  const u = blobBytes();
  const buf = u.buffer;
  const base = u.byteOffset;
  const q = new Int16Array(buf.slice(base + mesh.po, base + mesh.po + mesh.v * 6));
  const n = new Int16Array(buf.slice(base + mesh.no, base + mesh.no + mesh.v * 6));
  const idx = new Uint16Array(buf.slice(base + mesh.io, base + mesh.io + mesh.i * 2));
  const pos = new Float32Array(mesh.v * 3);
  const nrm = new Float32Array(mesh.v * 3);
  for (let i = 0; i < mesh.v; i++) {
    for (let a = 0; a < 3; a++) {
      pos[i * 3 + a] = mesh.lo[a] + ((q[i * 3 + a] + 32768) / 65535) * mesh.ex[a] + (a === 1 ? dy : 0);
      nrm[i * 3 + a] = n[i * 3 + a] / 32767;
    }
  }
  return { pos, nrm, idx };
}
''')
open(OUT, 'w', newline='\r\n').write('\n'.join(ts) + '\n')
print('wrote', OUT, 'bytes', len(open(OUT, 'rb').read()))
print(json.dumps(info))
print('materials', [(m['n'], m['k']) for m in mats])
print('body meshes', len(descr['body']), 'wheel meshes', len(descr['wheel']))
for d in descr['body']:
    print(' ', d['s'], mats[d['m']]['n'], d['v'], 'verts')
