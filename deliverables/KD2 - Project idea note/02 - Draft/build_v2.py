#!/usr/bin/env python3
"""Build T2_Project-ideas-draft-v2.docx: shared compiler, then column widths and unbroken rows."""
import subprocess, sys
from pathlib import Path
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
H = Path(__file__).resolve().parent
src, out = H / "T2_Project-ideas-draft-v2.md", H / "T2_Project-ideas-draft-v2.docx"
subprocess.run([sys.executable, str(H.parents[1] / "compile_outline_docx.py"), str(src), str(out)], check=True)
d = docx.Document(out)
W = {0: [6, 27, 42, 25], 1: [6, 15, 38, 15, 26], 2: [6, 20, 13, 18, 16, 13, 14], 3: [6, 16, 48, 30]}
for i, t in enumerate(d.tables):
    g = t._tbl.find(qn("w:tblGrid")).findall(qn("w:gridCol"))
    tot = sum(int(c.get(qn("w:w"))) for c in g)
    if i in W:
        ws = [tot * x // 100 for x in W[i]]
        for c, w in zip(g, ws):
            c.set(qn("w:w"), str(w))
        for r in t.rows:
            for c, w in zip(r.cells, ws):
                c._tc.tcPr.find(qn("w:tcW")).set(qn("w:w"), str(w))
    for n, r in enumerate(t.rows):
        pr = r._tr.get_or_add_trPr()
        if pr.find(qn("w:cantSplit")) is None:
            pr.insert(0, OxmlElement("w:cantSplit"))
        if n == 0 and pr.find(qn("w:tblHeader")) is None:
            pr.append(OxmlElement("w:tblHeader"))
for q in d.paragraphs:
    if q.text.startswith(("Table ", "Figure ")) and q.runs and q.runs[0].bold:
        q.paragraph_format.keep_with_next = True
d.save(out)
