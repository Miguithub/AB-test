"""Finish the native Excel source link without rewriting the workbook model."""
from pathlib import Path
from xml.etree import ElementTree as ET
import sys
from zipfile import ZipFile, ZIP_DEFLATED

SS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
P = "http://schemas.openxmlformats.org/package/2006/relationships"


def insert_source(path, target):
    """Add a static citation after sheet data and before print settings."""
    assert target.startswith("https://")
    path = Path(path)
    with ZipFile(path) as old:
        files = {k: old.read(k) for k in old.namelist()}
    sheet = "xl/worksheets/sheet2.xml"
    rels = "xl/worksheets/_rels/sheet2.xml.rels"
    rel_root = ET.fromstring(files[rels]) if rels in files else ET.Element(f"{{{P}}}Relationships")
    ET.SubElement(rel_root, f"{{{P}}}Relationship", {
        "Id": "rIdArticle", "Type": R + "/hyperlink", "Target": target, "TargetMode": "External"
    })
    ET.register_namespace("", P)
    files[rels] = ET.tostring(rel_root, encoding="UTF-8", xml_declaration=True)
    doc = ET.fromstring(files[sheet])
    assert doc.find(f"{{{SS}}}hyperlinks") is None
    links = ET.Element(f"{{{SS}}}hyperlinks")
    ET.SubElement(links, f"{{{SS}}}hyperlink", {"ref": "B5", f"{{{R}}}id": "rIdArticle"})
    successors = {"printOptions", "pageMargins", "pageSetup", "headerFooter", "rowBreaks",
                  "colBreaks", "customProperties", "cellWatches", "ignoredErrors", "smartTags",
                  "drawing", "legacyDrawing", "legacyDrawingHF", "picture", "oleObjects",
                  "controls", "webPublishItems", "tableParts", "extLst"}
    i = next((i for i, t in enumerate(doc) if t.tag.split("}")[-1] in successors), len(doc))
    doc.insert(i, links)
    ET.register_namespace("", SS)
    ET.register_namespace("r", R)
    files[sheet] = ET.tostring(doc, encoding="UTF-8", xml_declaration=True)
    tmp = path.with_suffix(".tmp")
    with ZipFile(tmp, "w", ZIP_DEFLATED) as out:
        for name, data in files.items():
            out.writestr(name, data)
    tmp.replace(path)
    with ZipFile(path) as verify:
        assert verify.testzip() is None
        assert any(el.attrib.get("Target") == target for el in ET.fromstring(verify.read(rels)))


if __name__ == "__main__":
    insert_source(*sys.argv[1:])
