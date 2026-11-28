#!/usr/bin/env python3
"""Extract plain text from an EPUB in reading order, keeping printed page markers.

Used to re-check a citation or to add a new book to the taocp-engineering skill.
Standard library only. Run with `python3 -I`, and keep the EPUB and the output
outside any directory that holds scripts you rely on.

Usage:
  python3 -I epub_extract.py BOOK.epub OUTDIR            # write one .txt per spine item
  python3 -I epub_extract.py BOOK.epub --find "text"      # print file, line, printed page

Printed page markers come from anchors such as <a id="page_394"/> in the XHTML. The
output carries them as [p.394]. Figures become [fig:...] placeholders, and tables are
flattened with " | " between cells. Equations and listings that the publisher supplied as
images are lost, and the text says so.
"""
import os
import posixpath
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

NS = {
    "opf": "http://www.idpf.org/2007/opf",
    "c": "urn:oasis:names:tc:opendocument:xmlns:container",
}
PAGE_ID = re.compile(r"page_(\d+)$")


class _Text(HTMLParser):
    """Turn one XHTML document into text, keeping preformatted blocks and printed page markers."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out = []
        self.pre = 0
        self.skip = 0
        self.cell = None
        self.row = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and PAGE_ID.match(a.get("id", "") or ""):
            self.out.append(" [p.%s] " % PAGE_ID.match(a["id"]).group(1))
            return
        if tag in ("script", "style"):
            self.skip += 1
        elif tag == "pre":
            self.pre += 1
            self.out.append("\n")
        elif tag in ("br", "h1", "h2", "h3", "h4", "h5", "h6", "p", "div", "li", "section", "blockquote", "table"):
            self.out.append("\n")
        elif tag == "tr":
            self.row = []
        elif tag in ("td", "th"):
            self.cell = []
        elif tag == "img":
            alt = (a.get("alt") or "").strip()
            self.out.append("[fig:%s]" % alt[:60] if alt else "[fig:Image]")

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self.skip -= 1
        elif tag == "pre":
            self.pre -= 1
            self.out.append("\n")
        elif tag in ("td", "th"):
            if self.row is not None and self.cell is not None:
                self.row.append("".join(self.cell).strip())
            self.cell = None
        elif tag == "tr":
            if self.row:
                self.out.append(" | ".join(self.row) + "\n")
            self.row = None
        elif tag in ("h1", "h2", "h3", "h4", "h5", "h6", "p", "div", "li", "blockquote", "table"):
            self.out.append("\n")

    def handle_data(self, data):
        if self.skip:
            return
        if self.cell is not None:
            self.cell.append(re.sub(r"\s+", " ", data))
        elif self.pre:
            self.out.append(data)
        else:
            self.out.append(re.sub(r"[ \t\r\n]+", " ", data))


def html_to_text(html):
    parser = _Text()
    parser.feed(html)
    text = "".join(parser.out)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip() + "\n"


def spine_documents(zf):
    """Yield (archive path, text) for each XHTML document in reading order."""
    container = ET.fromstring(zf.read("META-INF/container.xml"))
    opf_path = container.find(".//c:rootfile", NS).attrib["full-path"]
    opf = ET.fromstring(zf.read(opf_path))
    base = posixpath.dirname(opf_path)
    manifest = {i.attrib["id"]: i.attrib["href"] for i in opf.findall(".//opf:manifest/opf:item", NS)}
    for ref in opf.findall(".//opf:spine/opf:itemref", NS):
        href = manifest.get(ref.attrib["idref"])
        if not href:
            continue
        full = posixpath.normpath(posixpath.join(base, href))
        if not full.lower().endswith((".html", ".xhtml")):
            continue
        try:
            html = zf.read(full).decode("utf-8", "replace")
        except KeyError:
            continue
        yield full, html_to_text(html)


def write_outdir(epub, outdir):
    os.makedirs(outdir, exist_ok=True)
    count = 0
    placeholders = 0
    with zipfile.ZipFile(epub) as zf:
        for i, (path, text) in enumerate(spine_documents(zf)):
            name = "%03d_%s.txt" % (i, posixpath.basename(path).rsplit(".", 1)[0])
            with open(os.path.join(outdir, name), "w", encoding="utf-8") as fh:
                fh.write(text)
            placeholders += text.count("[fig:")
            count += 1
    print("wrote %d documents to %s" % (count, outdir))
    print("figure placeholders (figures, listings, equations supplied as images): %d" % placeholders)


def find(epub, needle):
    """Print file, line number, and the printed page in effect at each match."""
    page = None
    with zipfile.ZipFile(epub) as zf:
        for path, text in spine_documents(zf):
            for ln, line in enumerate(text.splitlines(), 1):
                idx = line.find(needle)
                if idx >= 0:
                    before = [int(m) for m in re.findall(r"\[p\.(\d+)\]", line[:idx])]
                    print("%s:%d  p.%s" % (posixpath.basename(path), ln, before[-1] if before else page))
                marks = re.findall(r"\[p\.(\d+)\]", line)
                if marks:
                    page = int(marks[-1])


def main(argv):
    # Two forms: BOOK.epub OUTDIR   or   BOOK.epub --find "text"
    if len(argv) == 3 and argv[2] != "--find":
        write_outdir(argv[1], argv[2])
        return 0
    if len(argv) == 4 and argv[2] == "--find":
        find(argv[1], argv[3])
        return 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
