"""Build the authored XML fixtures, never expected answers or reader output."""

import io
import json
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
fixtures = root / "suites/last-word/revisions/fixtures"
ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
ns += ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
relationship = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"

for case in json.loads((fixtures / "source.json").read_text(encoding="utf-8")):
    parts = {
        "[Content_Types].xml": (
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" '
            'ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            '<Default Extension="xml" ContentType="application/xml"/>'
            '<Override PartName="/word/document.xml" '
            'ContentType="application/vnd.openxmlformats-officedocument.'
            'wordprocessingml.document.main+xml"/>'
            "</Types>"
        ),
        "_rels/.rels": (
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            f'<Relationship Id="main" Type="{relationship}/officeDocument" '
            'Target="word/document.xml"/>'
            "</Relationships>"
        ),
        "word/document.xml": f"<w:document {ns}><w:body>{case['body']}</w:body></w:document>",
        **case["parts"],
    }
    # Header and footnote fixtures are complete OPC parts, not just XML that a
    # tolerant reader happens to accept.
    for name, kind in [("header1.xml", "header"), ("footnotes.xml", "footnotes")]:
        if "word/" + name in parts:
            declaration = (
                f'<Override PartName="/word/{name}" '
                'ContentType="application/vnd.openxmlformats-officedocument.'
                f'wordprocessingml.{kind}+xml"/>'
            )
            parts["[Content_Types].xml"] = parts["[Content_Types].xml"].replace(
                "</Types>", declaration + "</Types>"
            )
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_STORED) as archive:
        for name, text in parts.items():
            info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 0
            archive.writestr(info, text.encode("utf-8"))
    target = fixtures / case["name"]
    content = buffer.getvalue()
    if target.exists() and target.read_bytes() != content:
        raise RuntimeError(f"Refusing to overwrite changed fixture: {target.name}")
    target.write_bytes(content)
    print(target.name)
