"""Create cacheable compressed gesture parts after updating the model or WASM."""
import gzip
import hashlib
import json
from pathlib import Path

desk = Path(__file__).resolve().parent / "desk"
out = desk / "hands"
out.mkdir(exist_ok=True)
manifest = {}
for source in [desk / "hand.task", *sorted((desk / "wasm").glob("*.wasm"))]:
    raw = source.read_bytes()
    encoded = gzip.compress(raw, compresslevel=9, mtime=0)
    parts = []
    for start in range(0, len(encoded), 384 * 1024):
        part = encoded[start:start + 384 * 1024]
        digest = hashlib.sha256(part).hexdigest()
        (out / (digest[:16] + ".bin")).write_bytes(part)
        parts.append([digest,len(part)])
    manifest[source.name] = parts
(out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
