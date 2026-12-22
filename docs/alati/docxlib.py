"""Mala biblioteka za pisanje .docx dokumenata na osnovu fakultetskog šablona.

Šablon se raspakuje, telo dokumenta se zameni generisanim sadržajem (stilovi
šablona ostaju: Heading1/Heading2 sa automatskim numerisanjem, ListParagraph,
TableGrid), a slike se dodaju kao relacije.
"""
import io
import os
import re
import shutil
import struct
import zipfile
from xml.sax.saxutils import escape

EMU = 914400  # EMU po inču
PAGE_W_IN = 6.5
MAX_H_IN = 8.2


def _png_size(path):
    with open(path, "rb") as f:
        head = f.read(24)
    w, h = struct.unpack(">II", head[16:24])
    return w, h


def _lang():
    return '<w:lang w:val="sr-Latn-RS"/>'


def _inline(text):
    """**podebljano**, `kod` i *kurziv* unutar teksta."""
    out = []
    for part in re.split(r"(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)", text):
        if not part:
            continue
        rpr = _lang()
        if part.startswith("**"):
            part, rpr = part[2:-2], "<w:b/>" + rpr
        elif part.startswith("`"):
            part = part[1:-1]
            rpr = '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:color w:val="9F1239"/><w:sz w:val="20"/>' + rpr
        elif part.startswith("*"):
            part, rpr = part[1:-1], "<w:i/>" + rpr
        out.append(f'<w:r><w:rPr>{rpr}</w:rPr><w:t xml:space="preserve">{escape(part)}</w:t></w:r>')
    return "".join(out)



# Članovi tima i GitHub link za tabelu na naslovnoj strani šablona (Rbr, Ime, Prezime, Broj indeksa).
TEAM = [
    ("Aleksa", "Stojković", "2023/0273"),
    ("Sergej", "Dokić", "2023/0173"),
    ("Aleksa", "Ćirović", "2023/0469"),
]
GITHUB_LINK = "github.com/BankaiMinazuk1/e-glasanje"


def _fill_cell(cell, text):
    """Upisuje tekst u prazan paragraf ćelije (zadržava formatiranje šablona)."""
    run = '<w:r><w:rPr><w:lang w:val="sr-Latn-RS"/></w:rPr><w:t xml:space="preserve">%s</w:t></w:r>' % (
        text.replace("&", "&amp;").replace("<", "&lt;")
    )
    i = cell.rindex("</w:p>")
    return cell[:i] + run + cell[i:]


def fill_title_table(xml):
    """Popunjava tabelu članova tima i GitHub link na naslovnoj strani."""
    i = xml.find("<w:tbl>")
    if i < 0:
        return xml
    j = xml.index("</w:tbl>", i)
    tbl = xml[i:j]
    rows = re.findall(r"<w:tr[ >].*?</w:tr>", tbl, re.S)
    out = tbl
    for row in rows:
        cells = re.findall(r"<w:tc>.*?</w:tc>", row, re.S)
        label = re.sub(r"<[^>]+>", "", cells[0]).strip()
        values = None
        if label in ("1.", "2.", "3."):
            values = TEAM[int(label[0]) - 1]
        elif label == "GitHub link":
            values = (GITHUB_LINK,)
        if not values:
            continue
        new_row = row
        for cell, text in zip(cells[1:], values):
            new_row = new_row.replace(cell, _fill_cell(cell, text), 1)
        out = out.replace(row, new_row, 1)
    return xml[:i] + out + xml[j:]

class Doc:
    def __init__(self, template):
        self.template = template
        self.body = []
        self.images = []  # (rid, putanja)
        self.nums = []  # novi numId-jevi za numerisane liste
        self.fig = 0
        self.tab = 0
        self._docpr = 100

    # ---------- osnovni elementi ----------
    def h1(self, text):
        self.body.append(f'<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr>{_inline(text)}</w:p>')

    def h2(self, text):
        self.body.append(f'<w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr>{_inline(text)}</w:p>')

    def h3(self, text):
        self.body.append(f'<w:p><w:pPr><w:pStyle w:val="Heading3"/></w:pPr>{_inline(text)}</w:p>')

    def h4(self, text):
        self.body.append(
            f'<w:p><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/></w:pPr>'
            f'<w:r><w:rPr><w:b/><w:color w:val="0F4761"/>{_lang()}</w:rPr><w:t xml:space="preserve">{escape(text)}</w:t></w:r></w:p>'
        )

    def p(self, text, align=None, keep_next=False):
        ppr = ""
        if align:
            ppr += f'<w:jc w:val="{align}"/>'
        if keep_next:
            ppr += "<w:keepNext/>"
        self.body.append(f"<w:p><w:pPr>{ppr}</w:pPr>{_inline(text)}</w:p>")

    def bullets(self, items, level=0):
        for it in items:
            if isinstance(it, (list, tuple)):
                self.bullets(it, level + 1)
                continue
            self.body.append(
                f'<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="{level}"/><w:numId w:val="1"/></w:numPr></w:pPr>{_inline(it)}</w:p>'
            )

    def numbered(self, items):
        num_id = 200 + len(self.nums)
        self.nums.append(num_id)
        for it in items:
            self.body.append(
                f'<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="{num_id}"/></w:numPr></w:pPr>{_inline(it)}</w:p>'
            )

    def page_break(self):
        self.body.append('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')

    def code(self, text, title=None):
        if title:
            self.body.append(
                f'<w:p><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="40"/></w:pPr>'
                f'<w:r><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:b/><w:sz w:val="18"/><w:color w:val="4338CA"/>{_lang()}</w:rPr><w:t xml:space="preserve">{escape(title)}</w:t></w:r></w:p>'
            )
        lines = text.strip("\n").split("\n")
        for i, line in enumerate(lines):
            last = i == len(lines) - 1
            spacing = '<w:spacing w:before="0" w:after="{}" w:line="240" w:lineRule="auto"/>'.format(160 if last else 0)
            keep = "" if last else "<w:keepNext/><w:keepLines/>"
            self.body.append(
                f'<w:p><w:pPr>{keep}{spacing}<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/><w:ind w:left="120" w:right="120"/></w:pPr>'
                f'<w:r><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="16"/><w:szCs w:val="16"/><w:lang w:val="en-US"/></w:rPr>'
                f'<w:t xml:space="preserve">{escape(line) if line else " "}</w:t></w:r></w:p>'
            )

    def src(self, path, ranges, hl=(), title=None):
        """Isečak pravog fajla sa brojevima linija; linije iz `hl` su žuto obeležene.
        ranges: lista parova (od, do), 1-based, uključivo; između delova ide red "…"."""
        with io.open(path, encoding="utf-8") as f:
            lines = f.read().split("\n")
        hl = set(hl)
        if title:
            self.body.append(
                f'<w:p><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="40"/></w:pPr>'
                f'<w:r><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:b/><w:sz w:val="18"/><w:color w:val="4338CA"/>{_lang()}</w:rPr><w:t xml:space="preserve">{escape(title)}</w:t></w:r></w:p>'
            )
        items = []
        for k, (a, b) in enumerate(ranges):
            if k:
                items.append((None, "…"))
            for n in range(a, b + 1):
                items.append((n, lines[n - 1].rstrip("\r")))
        for i, (n, text) in enumerate(items):
            last = i == len(items) - 1
            spacing = '<w:spacing w:before="0" w:after="{}" w:line="240" w:lineRule="auto"/>'.format(160 if last else 0)
            keep = "" if last else "<w:keepNext/><w:keepLines/>"
            fill = "FEF08A" if n in hl else "F1F5F9"
            num = "" if n is None else str(n)
            rpr = '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="16"/><w:szCs w:val="16"/><w:lang w:val="en-US"/>'
            self.body.append(
                f'<w:p><w:pPr>{keep}{spacing}<w:shd w:val="clear" w:color="auto" w:fill="{fill}"/><w:ind w:left="120" w:right="120"/></w:pPr>'
                f'<w:r><w:rPr>{rpr}<w:color w:val="94A3B8"/></w:rPr><w:t xml:space="preserve">{num.rjust(4)}  </w:t></w:r>'
                f'<w:r><w:rPr>{rpr}</w:rPr><w:t xml:space="preserve">{escape(text) if text else " "}</w:t></w:r></w:p>'
            )

    def note(self, title, text):
        """Istaknut okvir (npr. "Zapamtite")."""
        self.table([title], [[text]], [100], header_fill="FEF3C7")

    def caption(self, kind, text):
        if kind == "Slika":
            self.fig += 1
            n = self.fig
        else:
            self.tab += 1
            n = self.tab
        self.body.append(
            f'<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="60" w:after="240"/>{"<w:keepNext/>" if kind == "Tabela" else ""}</w:pPr>'
            f'<w:r><w:rPr><w:i/><w:color w:val="475569"/><w:sz w:val="20"/>{_lang()}</w:rPr><w:t xml:space="preserve">{kind} {n}: {escape(text)}</w:t></w:r></w:p>'
        )

    def image(self, path, caption=None, width_in=PAGE_W_IN, max_h_in=MAX_H_IN):
        rid = f"rIdImg{len(self.images) + 1}"
        self.images.append((rid, path))
        w, h = _png_size(path)
        width = width_in
        height = width * h / w
        if height > max_h_in:
            height = max_h_in
            width = height * w / h
        cx, cy = int(width * EMU), int(height * EMU)
        self._docpr += 1
        did = self._docpr
        name = os.path.basename(path)
        drawing = (
            f'<w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{cx}" cy="{cy}"/>'
            f'<wp:docPr id="{did}" name="{escape(name)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>'
            f'<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
            f'<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="{did}" name="{escape(name)}"/><pic:cNvPicPr/></pic:nvPicPr>'
            f'<pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
            f'<a:ln w="6350"><a:solidFill><a:srgbClr val="CBD5E1"/></a:solidFill></a:ln></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>'
        )
        self.body.append(f'<w:p><w:pPr><w:keepNext/><w:jc w:val="center"/><w:spacing w:before="120" w:after="0"/></w:pPr><w:r>{drawing}</w:r></w:p>')
        if caption:
            self.caption("Slika", caption)

    def table(self, header, rows, widths, caption=None, font_sz=20, header_fill="E0E7FF"):
        """widths u procentima (zbir 100) ili u dxa; tekst ćelija podržava \\n za nove pasuse i inline formatiranje."""
        total = 9360
        if sum(widths) <= 100:
            widths = [round(total * w / 100) for w in widths]
            widths[-1] = total - sum(widths[:-1])
        if caption:
            self.caption("Tabela", caption)
        grid = "".join(f'<w:gridCol w:w="{w}"/>' for w in widths)
        xml = [
            f'<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="{sum(widths)}" w:type="dxa"/><w:tblLayout w:type="fixed"/>'
            f'<w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar>'
            f'<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>{grid}</w:tblGrid>'
        ]

        def cell(text, w, fill=None, bold=False):
            shd = f'<w:shd w:val="clear" w:color="auto" w:fill="{fill}"/>' if fill else ""
            paras = []
            for line in str(text).split("\n"):
                content = _inline(f"**{line}**" if bold and line and "**" not in line else line)
                content = content.replace("<w:rPr>", f'<w:rPr><w:sz w:val="{font_sz}"/><w:szCs w:val="{font_sz}"/>')
                paras.append(f'<w:p><w:pPr><w:spacing w:before="0" w:after="40" w:line="252" w:lineRule="auto"/></w:pPr>{content}</w:p>')
            return f'<w:tc><w:tcPr><w:tcW w:w="{w}" w:type="dxa"/>{shd}</w:tcPr>{"".join(paras)}</w:tc>'

        if header:
            xml.append('<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>' + "".join(cell(h, w, header_fill, True) for h, w in zip(header, widths)) + "</w:tr>")
        for r in rows:
            first_fill = "F8FAFC" if not header else None
            xml.append(
                '<w:tr><w:trPr><w:cantSplit/></w:trPr>'
                + "".join(cell(c, w, first_fill if i == 0 else None, bold=(i == 0 and not header)) for i, (c, w) in enumerate(zip(r, widths)))
                + "</w:tr>"
            )
        xml.append("</w:tbl>")
        self.body.append("".join(xml))
        self.body.append('<w:p><w:pPr><w:spacing w:after="120"/></w:pPr></w:p>')

    def kv_table(self, rows, widths=(26, 74)):
        """Tabela ključ-vrednost (npr. opis slučaja korišćenja)."""
        self.table(None, rows, list(widths))

    # ---------- snimanje ----------
    def save(self, out_path, title_page_fn=None, core_title=None):
        work = out_path + ".tmp"
        if os.path.exists(work):
            shutil.rmtree(work)
        with zipfile.ZipFile(self.template) as z:
            z.extractall(work)
        docp = os.path.join(work, "word", "document.xml")
        s = io.open(docp, encoding="utf-8").read()

        # naslovna strana šablona = sve do prvog prelaska na novu stranu
        br = s.index('<w:br w:type="page"/>')
        end_p = s.index("</w:p>", br) + len("</w:p>")
        head = s[:end_p]
        if title_page_fn:
            head = title_page_fn(head)
        head = fill_title_table(head)
        sect = s[s.rindex("<w:sectPr"):]
        s = head + "".join(self.body) + sect
        io.open(docp, "w", encoding="utf-8", newline="").write(s)

        # numerisane liste: sopstvena apstraktna numeracija (decimalna) + po jedna instanca po listi
        nump = os.path.join(work, "word", "numbering.xml")
        n = io.open(nump, encoding="utf-8").read()
        abstract = (
            '<w:abstractNum w:abstractNumId="90"><w:multiLevelType w:val="singleLevel"/>'
            '<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/>'
            '<w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>'
        )
        first_num = n.index("<w:num ")
        n = n[:first_num] + abstract + n[first_num:]
        nums = "".join(
            f'<w:num w:numId="{i}"><w:abstractNumId w:val="90"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>'
            for i in self.nums
        )
        n = n.replace("</w:numbering>", nums + "</w:numbering>")
        io.open(nump, "w", encoding="utf-8", newline="").write(n)

        # slike
        media = os.path.join(work, "word", "media")
        os.makedirs(media, exist_ok=True)
        relp = os.path.join(work, "word", "_rels", "document.xml.rels")
        rels = io.open(relp, encoding="utf-8").read()
        add = []
        for i, (rid, path) in enumerate(self.images, 1):
            fname = f"image{i}.png"
            shutil.copy(path, os.path.join(media, fname))
            add.append(f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/{fname}"/>')
        rels = rels.replace("</Relationships>", "".join(add) + "</Relationships>")
        io.open(relp, "w", encoding="utf-8", newline="").write(rels)
        ctp = os.path.join(work, "[Content_Types].xml")
        ct = io.open(ctp, encoding="utf-8").read()
        if 'Extension="png"' not in ct:
            ct = ct.replace("<Default Extension=\"rels\"", '<Default Extension="png" ContentType="image/png"/><Default Extension="rels"')
        io.open(ctp, "w", encoding="utf-8", newline="").write(ct)

        # naslov u svojstvima dokumenta
        if core_title:
            corep = os.path.join(work, "docProps", "core.xml")
            if os.path.exists(corep):
                c = io.open(corep, encoding="utf-8").read()
                if "<dc:title>" in c:
                    c = re.sub(r"<dc:title>.*?</dc:title>", f"<dc:title>{escape(core_title)}</dc:title>", c)
                elif "<dc:title/>" in c:
                    c = c.replace("<dc:title/>", f"<dc:title>{escape(core_title)}</dc:title>")
                io.open(corep, "w", encoding="utf-8", newline="").write(c)

        # pakovanje (bez zapisa za foldere)
        if os.path.exists(out_path):
            os.remove(out_path)
        with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as z:
            for root, _, files in os.walk(work):
                for f in files:
                    full = os.path.join(root, f)
                    arc = os.path.relpath(full, work).replace(os.sep, "/")
                    z.write(full, arc)
        shutil.rmtree(work)
        return out_path
