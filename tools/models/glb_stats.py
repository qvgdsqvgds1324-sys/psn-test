"""Print a compact quality report for the web-ready PSN GLB files."""
import hashlib
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / "assets" / "models"

print("file\tbytes\tsha1\ttriangles\tvertices\tmaterials\ttextures\tmeshes\tnodes")
for f in sorted(MODELS.glob("psn-*.glb")):
    b = f.read_bytes()
    n = struct.unpack_from("<I", b, 12)[0]
    j = json.loads(b[20:20 + n])
    acc = j.get("accessors", [])
    tris = 0
    verts = 0
    for mesh in j.get("meshes", []):
        for prim in mesh.get("primitives", []):
            if prim.get("mode", 4) != 4:
                continue
            verts += acc[prim["attributes"]["POSITION"]]["count"]
            if "indices" in prim:
                tris += acc[prim["indices"]]["count"] // 3
            else:
                tris += acc[prim["attributes"]["POSITION"]]["count"] // 3
    print("\t".join(str(x) for x in [
        f.name, f.stat().st_size, hashlib.sha1(b).hexdigest()[:8], tris, verts,
        len(j.get("materials", [])), len(j.get("textures", [])), len(j.get("meshes", [])), len(j.get("nodes", [])),
    ]))
print("\nposters")
for f in sorted((MODELS / "posters").glob("*.webp")):
    print(f.name, f.stat().st_size)
