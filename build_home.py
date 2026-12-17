"""Generate the GitHub Pages homepage from desk/index.html and its local assets."""
from base64 import b64encode
from pathlib import Path
import re
import json

root = Path(__file__).resolve().parent
template = (root / "desk/index.html").read_text()
style_tags = []
script_tags = []


def stylesheet_source(path):
    source = (root / path).read_text()
    if path != Path("desk/wall.css"):
        return source

    def embed_hardware(match):
        image = path.parent / Path(match[1]).with_suffix(".webp")
        payload = b64encode((root / image).read_bytes()).decode()
        return f'url("data:image/webp;base64,{payload}")'

    return re.sub(r"url\(((?:clip|clasp|silver|gold)\.png)\)", embed_hardware, source)


def script_source(path):
    source = (root / path).read_text()
    if path != Path("desk/interactive.js"):
        return source
    hand_renderer = (root / "desk/glass.js").read_text().replace("export function ", "function ")
    source = re.sub(r"^import \{makeHand,pointerPose\} from .*;\n", "", source, flags=re.M)
    source = source.replace(
        "import('./vision_bundle.mjs')",
        "import(new URL('./desk/vision_bundle.mjs', document.baseURI))",
    )
    source = re.sub(
        r"new URL\('\./(hand\.task|wasm)',import\.meta\.url\)",
        r"new URL('./desk/\1', document.baseURI)",
        source,
    )
    return hand_renderer + "\n" + source


# Keep a small, offline-ready copy of each print and both work samples.
previews = {
    photo.name.replace("-preview.webp", ".jpg"):
        "data:image/webp;base64," + b64encode(photo.read_bytes()).decode()
    for photo in sorted((root / "assets").glob("*-preview.webp"))
}
html = []
for line in template.splitlines():
    if re.match(r'\s*<(?:base\b|link rel="modulepreload")', line):
        continue
    style = re.match(r'\s*<link rel="stylesheet" href="([^"?]+)', line)
    if style:
        style_tags.append(stylesheet_source(Path(style[1])))
        continue
    script = re.match(r'\s*<script (?:defer|type="module") src="([^"?]+)', line)
    if script:
        kind = ' type="module"' if 'type="module"' in line else ''
        script_tags.append(f"<script{kind}>\n{script_source(Path(script[1]))}\n</script>")
        continue
    if line == "</head>":
        html.extend(['  <!-- startup-inline-v1 -->', '  <link rel="icon" href="data:,">',
                     "<style>\n" + "\n".join(style_tags) + "\n</style>"])
    if line == "</body>":
        html.extend(script_tags)
        html.append("<script>window.photoPreviews=" + json.dumps(previews) + "</script>")
    html.append(line)

(root / "index.html").write_text("\n".join(line.rstrip() for block in html for line in block.splitlines()) + "\n")
