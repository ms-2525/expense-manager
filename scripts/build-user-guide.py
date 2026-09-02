"""Build docs/Expense-Manager-User-Feature-Guide.docx from the as-built product.

Matches the phone app as of 17 August 2026. Print chrome uses the same navy
and action-blue hues as ui/theme/tokens.ts (readable on white paper).
"""

from __future__ import annotations

from pathlib import Path

from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

NAVY = RGBColor(0x04, 0x10, 0x28)
BLUE = RGBColor(0x1C, 0x6C, 0xFF)
TEXT = RGBColor(0x1A, 0x22, 0x33)
MUTED = RGBColor(0x5A, 0x67, 0x7A)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
ROW_ALT = "F0F4FA"
HEAD_FILL = "041028"
TIP_FILL = "E8F0FF"
WARN_FILL = "FFF4E5"

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "Expense-Manager-User-Feature-Guide.docx"


def set_run_font(run, *, size=11, bold=False, color=TEXT, italic=False):
    run.font.name = "Calibri"
    run._element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = color


def shade(cell, hex_color: str) -> None:
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    for child in tcPr.findall(qn("w:shd")):
        tcPr.remove(child)
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), hex_color)
    shd.set(qn("w:val"), "clear")
    tcPr.append(shd)


def set_cell_borders(cell, color="D0D7E2") -> None:
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    tcBorders = OxmlElement("w:tcBorders")
    for edge in ("top", "left", "bottom", "right"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "4")
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), color)
        tcBorders.append(el)
    tcPr.append(tcBorders)


def set_cell_margins(cell, top=60, bottom=60, left=80, right=80) -> None:
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for name, val in (("top", top), ("left", left), ("bottom", bottom), ("right", right)):
        node = OxmlElement(f"w:{name}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def prevent_row_split(row) -> None:
    tr = row._tr
    trPr = tr.get_or_add_trPr()
    cant = OxmlElement("w:cantSplit")
    trPr.append(cant)


def add_page_number(paragraph) -> None:
    run = paragraph.add_run()
    fld1 = OxmlElement("w:fldChar")
    fld1.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    fld2 = OxmlElement("w:fldChar")
    fld2.set(qn("w:fldCharType"), "end")
    run._r.append(fld1)
    run._r.append(instr)
    run._r.append(fld2)
    set_run_font(run, size=9, color=MUTED)


def para(doc, text, *, size=11, bold=False, color=TEXT, space_before=0, space_after=8, italic=False, align=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
    if align is not None:
        p.alignment = align
    run = p.add_run(text)
    set_run_font(run, size=size, bold=bold, color=color, italic=italic)
    return p


def mixed_para(doc, parts, *, space_before=0, space_after=8):
    """parts: list of (text, kwargs for set_run_font)."""
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
    for text, kwargs in parts:
        run = p.add_run(text)
        set_run_font(run, **kwargs)
    return p


def heading(doc, text, level=1):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(16 if level == 1 else 12)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    # Map to built-in heading so TOC / outline works
    p.style = doc.styles[f"Heading {level}"]
    # Clear default runs then add ours
    if p.runs:
        p.runs[0].text = text
        set_run_font(
            p.runs[0],
            size=16 if level == 1 else 13,
            bold=True,
            color=NAVY if level == 1 else BLUE,
        )
    else:
        run = p.add_run(text)
        set_run_font(run, size=16 if level == 1 else 13, bold=True, color=NAVY if level == 1 else BLUE)
    return p


def bullets(doc, items, *, bold_lead=False):
    for item in items:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.left_indent = Cm(1.0)
        if bold_lead and " — " in item:
            lead, rest = item.split(" — ", 1)
            r1 = p.add_run(lead)
            set_run_font(r1, size=11, bold=True, color=NAVY)
            r2 = p.add_run(" — " + rest)
            set_run_font(r2, size=11, color=TEXT)
        else:
            run = p.add_run(item)
            set_run_font(run, size=11, color=TEXT)


def table(doc, headers, rows, *, col_widths=None):
    tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    if col_widths:
        for i, w in enumerate(col_widths):
            for cell in tbl.columns[i].cells:
                cell.width = Cm(w)
    for i, h in enumerate(headers):
        cell = tbl.rows[0].cells[i]
        shade(cell, HEAD_FILL)
        set_cell_borders(cell, "041028")
        set_cell_margins(cell)
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(h)
        set_run_font(run, size=10, bold=True, color=WHITE)
    for r_i, row in enumerate(rows):
        prevent_row_split(tbl.rows[r_i + 1])
        for c_i, val in enumerate(row):
            cell = tbl.rows[r_i + 1].cells[c_i]
            if r_i % 2 == 1:
                shade(cell, ROW_ALT)
            else:
                shade(cell, "FFFFFF")
            set_cell_borders(cell)
            set_cell_margins(cell)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            run = p.add_run(val)
            set_run_font(run, size=10, color=TEXT)
    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(6)
    return tbl


def callout(doc, text, *, fill=TIP_FILL, label="Tip"):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.autofit = False
    cell = tbl.rows[0].cells[0]
    shade(cell, fill)
    set_cell_borders(cell, "1C6CFF" if fill == TIP_FILL else "C9AD55")
    set_cell_margins(cell, top=80, bottom=80, left=120, right=120)
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    r1 = p.add_run(label + "  ")
    set_run_font(r1, size=10, bold=True, color=BLUE if fill == TIP_FILL else RGBColor(0x8A, 0x6D, 0x1B))
    r2 = p.add_run(text)
    set_run_font(r2, size=10, color=TEXT)
    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(2)
    spacer.paragraph_format.space_after = Pt(8)


def configure_styles(doc: Document) -> None:
    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(11)
    normal.font.color.rgb = TEXT
    for level, size, color in ((1, 16, NAVY), (2, 13, BLUE), (3, 12, NAVY)):
        style = doc.styles[f"Heading {level}"]
        style.font.name = "Calibri"
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = color
        style.paragraph_format.space_before = Pt(16 if level == 1 else 12)
        style.paragraph_format.space_after = Pt(6)
        style.paragraph_format.keep_with_next = True


def build() -> None:
    doc = Document()
    configure_styles(doc)

    section = doc.sections[0]
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(1.8)
    section.right_margin = Cm(1.8)
    section.top_margin = Cm(2.0)
    section.bottom_margin = Cm(1.8)
    section.header_distance = Cm(0.7)
    section.footer_distance = Cm(0.6)

    header = section.header
    header.is_linked_to_previous = False
    hp = header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.LEFT
    r = hp.add_run("Where’d my money go (WM$G)")
    set_run_font(r, size=9, bold=True, color=NAVY)
    r2 = hp.add_run("   ·   User Feature Guide")
    set_run_font(r2, size=9, color=MUTED)
    pPr = hp._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "12")
    bottom.set(qn("w:space"), "6")
    bottom.set(qn("w:color"), "1C6CFF")
    pBdr.append(bottom)
    pPr.append(pBdr)

    footer = section.footer
    footer.is_linked_to_previous = False
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.LEFT
    fr = fp.add_run("Matches the phone app · 17 August 2026")
    set_run_font(fr, size=9, color=MUTED)
    fr2 = fp.add_run("\tPage ")
    set_run_font(fr2, size=9, color=MUTED)
    add_page_number(fp)
    fp.paragraph_format.tab_stops.add_tab_stop(Cm(17.4), WD_TAB_ALIGNMENT.RIGHT)

    # Title block
    para(doc, "WM$G", size=12, bold=True, color=BLUE, space_after=2)
    para(doc, "Where’d my money go", size=26, bold=True, color=NAVY, space_after=2)
    para(doc, "User Feature Guide", size=16, bold=True, color=NAVY, space_after=6)
    para(
        doc,
        "A plain-language tour of what the app can do today. Names of buttons and screens match what you see on the phone.",
        size=11,
        color=MUTED,
        italic=True,
        space_after=4,
    )
    para(doc, "Matches the phone app · 17 August 2026", size=10, color=MUTED, space_after=12)

    heading(doc, "1. What is this app?")
    para(
        doc,
        "A personal money app for one person. The name on the header is Where’d my money go (WM$G). The short mark WM$G appears on SMS permission text, Excel creator, and backup file names.",
    )
    bullets(
        doc,
        [
            "Keep accounts (bank, cash, wallet, credit card, and your own types)",
            "Record income, expenses, and transfers between your own accounts",
            "Mark some expense categories as Investment so reports can split lifestyle spend from investing",
            "See signed balances that stay correct after every change",
            "Search and filter your history",
            "Review reports and a cash-flow calendar (Analysis)",
            "See credit-card statement status (Cards)",
            "Import and export Excel files",
            "Back up the books on the phone, and back up photos separately",
            "Optionally turn bank SMS into draft transactions (Android)",
            "Attach photos or files to a transaction or to an account note",
            "Lock the app with an optional 4-digit PIN",
        ],
    )
    para(
        doc,
        "It is not meant for businesses, GST invoicing, or managing money for many clients.",
        space_before=4,
    )

    heading(doc, "2. Getting started")
    para(
        doc,
        "The first time you open the app, data is stored on this phone. There is no Offline / Online picker today. Cloud sign-in and sync across devices are not built yet. Everything works without an internet account.",
    )

    heading(doc, "3. The five tabs")
    para(doc, "The floating bar at the bottom has five tabs.")
    table(
        doc,
        ["Tab", "What it is"],
        [
            ["Home (Overview)", "Accounts and money for a time window you choose"],
            ["Transactions", "Recent movements across all accounts"],
            ["Analysis", "Reports, trends, investments, and a cash-flow calendar"],
            ["Cards", "Statement status for credit cards — a picture of the bills, not a second ledger"],
            ["Settings", "Display, lists, backup, recurring, SMS Helper, PIN"],
        ],
        col_widths=[4.4, 13.0],
    )

    heading(doc, "4. Home (Overview)")
    para(doc, "On Home you pick a time window:")
    bullets(
        doc,
        [
            "Day, Week, Month, Current financial year, Custom range (up to 360 days), or All time",
            "Step forward / back with the arrows (hidden for All time)",
            "Month is the first-launch default",
            "Your financial year start month (for example April) is set under Settings → Financial year",
        ],
    )
    para(doc, "Swipe the top summary card:", space_before=4)
    bullets(
        doc,
        [
            "Page 1 — Balance · Outstanding · Net (as of the end of the selected window). Amounts show + or −",
            "Page 2 — EXP · INV / INC · TRF for that window (count next to each amount)",
        ],
    )
    para(doc, "Each account card shows:", space_before=4)
    bullets(
        doc,
        [
            "Current balance with + or −. Credit-card debt shows as a minus (red), not as green wealth",
            "Income / Expense / Investment / Transfer totals for the selected window",
            "Last txn date with the weekday (for example 05-01-2026 · Mon) and a purple hint such as 3 days ago",
        ],
    )
    para(doc, "Tap a card to open that account’s ledger. If you have no accounts yet, the empty card says Add account.")
    para(
        doc,
        "Archived accounts sit under a dashed Show archive · N field at the bottom. Live totals ignore archived money.",
    )
    callout(
        doc,
        "Header icons on Home: Search, Add, and (Android) SMS. Search from Home looks through all history — it is not limited to the Home time window. Filters live inside Search, not as chips on Home.",
    )

    heading(doc, "5. Transactions tab")
    para(doc, "A recent list across every account — not a second Home.")
    bullets(
        doc,
        [
            "Rows show the account (or From → To for a transfer). Archived accounts use a grey pill",
            "Tap a row to open the view-only detail page. Change or delete from Edit",
            "Header Search opens the same Search screen as Home",
            "Load next 50 at the bottom while older rows remain",
            "Empty list points you back to Home",
        ],
    )
    callout(
        doc,
        "This tab does not have an SMS button. Capture SMS from Home or from an account ledger. This tab does not have filter chips — use Search when you want to narrow the list.",
        fill=WARN_FILL,
        label="How this tab works",
    )

    heading(doc, "6. Analysis")
    para(doc, "Reports for a period you choose. Flow chips at the top: All · Expense · Investment · Income · Transfer.")
    para(doc, "The gallery includes:")
    bullets(
        doc,
        [
            "Overview of the period",
            "Categories (and View all categories)",
            "Trends (bars plus exact period totals)",
            "Transfers",
            "Investments — only categories you marked as Investment",
            "Cash-flow calendar — default Type view (Income / Expense / Investment on each day); toggle to Cash flow (Inflow / Outflow / Net). Month arrows change the month. A rotate button opens a wide landscape grid. Other screens stay portrait",
        ],
    )
    para(
        doc,
        "Tap a day, a type column, or a cash-flow chip to see the transactions. Lists load 40 at a time (Showing N of M, then Load next 40). Tap a row to open the view-only transaction; Back returns to the same list.",
    )

    heading(doc, "7. Cards")
    para(doc, "A status picture of your credit cards — not a place to add payments.")
    para(doc, "On the Cards tab you see:")
    bullets(
        doc,
        [
            "Name and outstanding (signed minus when you owe)",
            "Last statement first: Due in N / Overdue N / Paid, plus Due · Paid · Pending",
            "Current statement: period, statement date, due date, with today / tomorrow / in next N days",
            "Limit · Used · Avail when you set a credit limit",
            "Incomplete cards show Set billing details until cycle day and grace are filled",
            "Archived cards sit under the same Show archive control as Home",
        ],
    )
    callout(
        doc,
        "Empty Cards has no Add button — add a credit-card account from Home or Settings → Accounts. Cards does not have its own search. Use Home or Transactions Search if you need to find a payment.",
        fill=WARN_FILL,
        label="How this tab works",
    )
    para(
        doc,
        "Tap a complete card to see every cycle (open first, then closed bills). The header has a notes icon for that card’s account pad. There is no Add, SMS, or Open ledger on this header.",
    )
    para(
        doc,
        "Tap a cycle to open that statement. Charges in the cycle and payments after close appear as ledger rows under Paid and Cycle charges; each title shows that group’s total in a green or red amount pill. If the cycle has no transactions, the empty card sits in from both sides like the rest of the app. You do not add transactions from a statement — use Home, the account ledger, or Transactions.",
    )
    para(
        doc,
        "Android: Settings → Account types → bell turns on an optional daily reminder when a closed bill is still unpaid, plus a “statement generated” ping the morning after close.",
    )

    heading(doc, "8. Recording money")
    heading(doc, "8.1 Types", 2)
    table(
        doc,
        ["Kind", "Meaning"],
        [
            ["Expense", "Money you spend"],
            ["Income", "Money you receive"],
            ["Transfer", "Move money between two of your own accounts (not income or expense)"],
            [
                "Investment",
                "Not a fourth type. It is an expense whose category is marked Investment. Lists show an Investment tag so it does not sit with lifestyle spend",
            ],
        ],
        col_widths=[3.6, 13.8],
    )

    heading(doc, "8.2 What you can fill in", 2)
    bullets(
        doc,
        [
            "Type chips, then the large amount, date and time, and account (plus To account on a transfer)",
            "On New (not Edit or Copy): the app opens each popup in order — type, account, amount, date, time, then category and subcategory if needed. Cancel on a popup stops that walk-through",
            "Category and subcategory (or From / To on a transfer)",
            "Remarks, payment mode, payee / payer, tags",
            "Optional cashback percentage (expense / income)",
            "Optional link to another transaction (useful for refunds). The chip sign matches the ledger: a spend shows −, a refund shows +",
            "Reconciled — a personal “I matched this to my statement” tick. It does not lock the row",
            "File attachments — photos, PDFs, or other files (up to 5), stored on the phone",
            "SMS block — only if this row came from SMS Helper",
        ],
    )

    heading(doc, "8.3 Amount calculator", 2)
    para(
        doc,
        "Tap any amount field. Use +, −, ×, and ÷, then the green tick to accept or the red cross to cancel. Money is stored as whole paise / cents — not floating-point guesswork.",
    )

    heading(doc, "8.4 View, then Edit, then Delete", 2)
    para(
        doc,
        "Tap a row → view-only page (it says View only page · Tap Edit…). Edit opens the form. Delete is on the Edit footer, not on the view page.",
    )
    para(
        doc,
        "Copy from the detail page starts a new transaction. Save creates a new row; it does not change the original.",
    )

    heading(doc, "8.5 Leaving a form", 2)
    para(
        doc,
        "If you leave with unsaved changes (Back or Cancel), you are asked: Keep editing (blue) or Discard (red). After a successful Save or Delete the app just leaves — there is no extra “saved” toast.",
    )

    heading(doc, "9. Finding transactions")
    para(doc, "Search from Home, the Transactions tab, or an account ledger. One shared screen.")
    bullets(
        doc,
        [
            "Type notes or a display id like T-000123 (fuzzy match)",
            "Open the filter sheet for type (Expense · Investment · Income · Transfer), time frame, accounts, hide archived, category, subcategory, payee, payment mode, amount range, link, reconciled, attachments, and source",
            "Active chips sit under the search box; tap × to drop one",
            "From an account ledger, that account (and the month, if you opened a month) is pre-selected. You can change it",
            "Home Search is unscoped on purpose — it does not lock to the Home period",
            "Tap a row to see details; Edit when you need to change it",
        ],
    )
    para(doc, "On a form, Link transaction uses the same Search in link mode.")

    heading(doc, "10. Accounts and ledgers")
    para(doc, "An account is a money bucket — for example Salary Bank, Cash, or a credit card.")
    bullets(
        doc,
        [
            "Create, rename, reorder, archive, and delete from Settings → Masters → Accounts",
            "Each account has an opening balance (or outstanding, for a card) and an as-of date",
            "Credit cards can store credit limit, billing cycle day, and payment grace days",
            "You can pick an emoji icon",
            "Opening and current amounts show + or −",
            "Archive keeps history but hides the pot from Home live totals and from new-transaction pickers. Recurring rules on that account pause. Unarchive leaves those rules paused until you turn them back on",
            "Delete asks twice and removes the account’s transactions",
        ],
    )

    heading(doc, "10.1 Account ledger", 2)
    para(doc, "Tap a Home card (or the metrics on Settings → Accounts).")
    bullets(
        doc,
        [
            "By month (default) — month list first; open a month for that month’s rows",
            "Recent — first 50 newest, then Load next 50",
            "Each line shows the running balance after that transaction",
            "Day headers show Net with + or − and a count",
            "Header: Search, Add, notes icon, and (Android) SMS. On the months list, Recent Transactions is a full-width dashed button under the year picker",
        ],
    )

    heading(doc, "10.2 Account notes", 2)
    para(doc, "Each account has one notes pad (text + the same kind of attachments as a transaction).")
    bullets(
        doc,
        [
            "Open it from the ledger header, from Settings → Accounts, or from the notes icon on that card’s Cards detail page",
            "Read first, then Edit. The same View only hint as a transaction",
        ],
    )

    heading(doc, "11. Lists you manage (masters)")
    para(doc, "These are the pick-lists used on forms. Manage them under Settings → Masters.")
    bullets(
        doc,
        [
            "Master scope — each list can be Global (shared) or Account-wise (separate per account). Categories and subcategories switch together",
            "Accounts and Account types (Bank, Cash, Wallet, Credit card, plus your own). Account types has Group accounts by type — Home and pickers then group by type",
            "Categories and subcategories (income vs expense). Expense categories can mark Investment (reporting only). System Others is protected",
            "Payment modes, tags, payees, cashback rate shortcuts",
        ],
    )
    para(doc, "On every master list:")
    bullets(
        doc,
        [
            "Drag to reorder, or tap A→Z / Z→A (one-shot sort, then you can drag again)",
            "Search icon opens a Search… box; the close X shuts it. No matches when nothing hits",
            "An empty list shows the same empty card as Home, plus Add …",
            "A gear on a form field opens that list; Back returns to your half-filled form",
        ],
    )

    heading(doc, "12. Recurring money")
    para(doc, "Settings → Intelligence → Recurring.")
    bullets(
        doc,
        [
            "Chips: All / Active / Ended / Paused",
            "Ended means the last scheduled date on or before the end date has passed (monthly 22 ending the 20th ends after the previous 22nd). Icon is green / amber / red",
            "With an end date, Last transaction under Ends on is that last scheduled date",
            "Patterns: daily, weekly (one day or several), monthly, annually",
            "Pause or stop a template anytime",
            "Tags on the rule are copied onto every future catch-up post",
            "You cannot start a rule from an existing transaction in this version",
        ],
    )
    para(
        doc,
        "When the app opens and due items are waiting, a catch-up screen appears (also linked from Home and the Recurring list).",
    )
    bullets(
        doc,
        [
            "Accept, Edit, or Cancel each due item — nothing posts silently",
            "Accept all / Cancel all ask first",
            "Cancel on a row means Skip this date — it will not return",
            "Close defers the rest; they come back next time",
            "Accept all may show Created N… then you leave",
        ],
    )

    heading(doc, "13. Excel import and export")
    para(doc, "Path: Settings → Data → Backup & Restore → Excel.")
    bullets(
        doc,
        [
            "Download a ready-made Excel template (header chip)",
            "Import transactions — the app checks the whole file first; if anything is wrong, nothing is saved. Import is add-only (new T-ids). The same file again creates duplicates. This is not a phone migrate",
            "Import masters — create missing categories, modes, tags, and so on from Excel sheets",
            "Export — share a workbook of your transactions. Include masters is off unless you turn it on (then Accounts plus the six master sheets come too)",
        ],
    )
    para(doc, "The Excel title uses Expense Manager. The creator mark is WM$G.")

    heading(doc, "14. Backup and restore")
    heading(doc, "14.1 Full app backup", 2)
    bullets(
        doc,
        [
            "Create a .embackup file (name starts WM$G-backup-…) and share it (Drive, Files, WhatsApp, and similar)",
            "Restore replaces local data with the backup (careful — this overwrites). You see a preview, then confirm",
            "Attachment file bytes are not inside the full backup; use the Attachments zip for those. After a books-only restore, missing photos show File not on this phone",
            "The backup does not copy your PIN. The restored phone starts with PIN off",
            "If the books have photo records, restore offers to pick the zip next",
        ],
    )
    heading(doc, "14.2 Attachments zip", 2)
    para(doc, "Settings → Backup & Restore → Attachments.")
    bullets(
        doc,
        [
            "Backup shares a zip of files on this phone",
            "Restore: pick the zip → confirm N file(s) will rematch to transactions and notes → optional overwrite → import",
            "All attachments is an index of every file. Tap the blue T-12 or Account notes · … to open that row. Tap the filename to open the picture",
        ],
    )
    callout(
        doc,
        "On Edit, trashing a photo only hides it until you Save. Cancel or Discard puts it back. A photo you just added this session is dropped immediately.",
    )

    heading(doc, "15. SMS Helper (Android)")
    para(
        doc,
        "Bank / UPI SMS can become draft transactions without typing the amount by hand. Hidden on iPhone (Apple does not allow reading SMS this way).",
    )
    bullets(
        doc,
        [
            "Open the SMS inbox from the Home header or an account ledger header — not from the Transactions tab",
            "Review each card — Add transaction (opens the normal form, pre-filled) or Dismiss",
            "Dismiss hides that SMS until you Hard refresh. Hard refresh copy says the dismissed SMS will be shown again",
            "Dismiss all asks first, then dismisses every pending row in scope (not only the ones on screen)",
            "Search (header icon) uses the same Search… box as Settings masters. It matches the SMS text, the matched account name, expense / income, and the date. No matches when nothing hits",
            "Live notifications can appear when a matching SMS arrives while the app can run. Clearing the Android shade does not dismiss the inbox card",
            "Settings → Intelligence → SMS Helper — keywords, per-account hints, Soft / Hard refresh, and optional learn-labels (Relearn / Clear)",
            "Permissions icon (top right) covers SMS read, notifications, and battery unrestricted",
            "Scan window: roughly last 90 days, up to 100 messages",
        ],
    )
    para(doc, "The first permission ask says WM$G reads bank SMS. Messages stay on your phone.")

    heading(doc, "16. Display preferences")
    para(doc, "Under Settings → Display:")
    bullets(
        doc,
        [
            "Currency symbol and code (display only — does not convert foreign currencies)",
            "Date and time formats",
            "Amount format (Indian grouping, Western grouping, or no commas)",
            "Financial year start month (drives Home → Current financial year)",
        ],
    )

    heading(doc, "17. Look and feel")
    para(
        doc,
        "Dark navy canvas, one action blue, green for money in / save, rose for money out / delete, amber for cancel and cautions. Soft wells, not neon buttons.",
    )
    para(doc, "If a list cannot load, you see the same error card and Try again — not a blank page.")

    heading(doc, "18. App PIN (privacy lock)")
    para(
        doc,
        "Settings → Security → App PIN. Optional 4-digit PIN so others cannot open your ledger if they pick up your phone.",
    )
    bullets(
        doc,
        [
            "Turn On: create a PIN, then enter it again to confirm",
            "The lock screen appears every time you open the app or return to it from the background",
            "Change or turn off the PIN only after entering the current PIN",
            "Forgot PIN: two warnings, then wipe all local data on this phone (PIN turns Off) — back up first",
            "No fingerprint or Face ID in this version",
        ],
    )

    heading(doc, "19. What is not ready yet")
    bullets(
        doc,
        [
            "Cloud sign-in and sync across devices",
            "Paid limits (everything is open today)",
            "Web version",
            "Budgets",
            "Creating a recurring rule from an existing transaction",
            "SMS Helper on iPhone",
            "Fingerprint or Face ID",
            "AI chat helpers",
        ],
    )

    heading(doc, "20. Quick tips")
    bullets(
        doc,
        [
            "Export Excel or create a full backup before big changes or a phone wipe. If you use photos, also share the Attachments zip",
            "Use Transfer for moving money between your accounts — not expense + income",
            "Keep categories simple; use tags for extra labels. Mark investing categories as Investment",
            "On Android, grant SMS permission only if you want SMS Helper. Use Dismiss, not a hope that clearing the notification removes the card",
            "Reconciled is a personal checklist — it does not freeze the transaction",
            "If you use App PIN, keep a backup — Forgot PIN wipes this phone’s data",
            "Home Search looks at all history. Ledger Search starts on that account",
            "Add credit cards from Home or Settings. Cards is for reading bills",
            "Tap a transaction to read it; Edit to change or delete it",
        ],
    )

    heading(doc, "21. Need more technical detail?")
    para(doc, "Developers and power users can read:")
    bullets(
        doc,
        [
            "docs/IMPLEMENTATION.md — exact as-built behaviour",
            "docs/UI.md — colours, type, and shared chrome",
            "PRD/PRD.md — full product rules",
            "PRD/PRD.md §29 — SMS Helper rules",
            "PRD/PRD.md §30 — Attachments rules",
        ],
    )
    para(doc, "— End of User Feature Guide —", italic=True, color=MUTED, space_before=16, align=WD_ALIGN_PARAGRAPH.CENTER)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(OUT)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    build()
