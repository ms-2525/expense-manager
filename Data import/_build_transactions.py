"""Build Expense Manager transaction import files from Transaction_Report.xls."""
from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

import xlrd
from openpyxl import Workbook
from openpyxl.styles import Font

CUT = date(2025, 4, 1)
MAX_ROWS = 950
ROOT = Path(r"C:\Users\mayan\CascadeProjects\Expense Manager\Data import")
SRC = ROOT / "Transaction_Report.xls"
MASTERS = ROOT / "ExpenseManager_masters_from_Transaction_Report.xlsx"
OUT_DIR = ROOT / "import_transactions"

IMPORT_HEADERS = [
    "Date",
    "Type",
    "Income Amount",
    "Expense Amount",
    "Transfer Amount",
    "Outflow Account",
    "Inflow Account",
    "Category",
    "Subcategory",
    "Payment Mode",
    "Tags",
    "Payee Payer",
    "Remarks",
    "Cashback Percent",
    "Linked Transaction Id",
]

MODE_MAP = {
    "Amazon UPI": "UPI - Amazon Pay",
    "Card-xxxx": "Payment gateway",
    "CRED UPI": "UPI - CRED",
    "Google Pay": "UPI - Google Pay",
    "Paytm UPI": "UPI - Paytm",
    "NEFT": "NEFT",
    "Cash": "",  # blank
}

TAG_TO_MODE = {
    "Cheq": "Cheq",
    "FiMoney": "FiMoney",
    "Cred": "UPI - CRED",
    "GooglePay": "UPI - Google Pay",
    "Gpay": "UPI - Google Pay",
    "AxisBank": "Bank App/Website",
    "FedApp": "Bank App/Website",
    "SaraswatBank": "Bank App/Website",
}

TAG_TO_PAYEE = {
    "Amazon": "Amazon",
    "Bigbasket": "Bigbasket",
    "Blinkit": "Blinkit",
    "District": "District",
    "Flipkart": "Flipkart",
    "Groww": "Groww",
    "IndiaBond": "IndiaBond",
    "Indigo": "Indigo",
    "Indmoney": "Indmoney",
    "Irctc": "Irctc",
    "Ixigo": "Ixigo",
    "Makemytrip": "Makemytrip",
    "MyJio": "MyJio",
    "Myntra": "Myntra",
    "NammaYatri": "NammaYatri",
    "Nykaa": "Nykaa",
    "Offline": "Offline",
    "Ola": "Ola",
    "Olx": "Olx",
    "Playo": "Playo",
    "Rapido": "Rapido",
    "Revv": "Revv",
    "Samsung.com": "Samsung.com",
    "Snacc": "Snacc",
    "StableMoney": "StableMoney",
    "Swiggy": "Swiggy",
    "Swiggy Instamart": "Swiggy Instamart",
    "SwiggyInstamart": "Swiggy Instamart",
    "Uber": "Uber",
    "UTS": "UTS",
    "YatraBusiness": "YatraBusiness",
    "Zepto": "Zepto",
    "Zomato": "Zomato",
}

CAT_RENAME = {
    "Interest": "Interest & Dividend",
    "Phone Sold": "Item Sold",
}

# (source_cat, source_sub) -> (app_cat, app_sub)
SUB_SPECIAL = {
    ("Bank Charges", "AMC"): ("Bank Charges", "Flipkart SBI AMC"),
    ("Interest", "Bonds"): ("Interest & Dividend", "Bonds"),
    ("Interest", "Saving - Axis Acc"): ("Interest & Dividend", "Saving - Axis Acc"),
    ("Interest", "Saving - Federal Acc"): (
        "Interest & Dividend",
        "Saving - Federal Acc",
    ),
    ("Interest", "Saving - SBI Acc"): ("Interest & Dividend", "Saving - SBI Acc"),
    ("Investments", "Dividend"): ("Interest & Dividend", "Dividend"),
    ("Investments", "Bond Interest"): ("Interest & Dividend", "Bonds"),
    ("Phone Sold", "Galaxy Watch 4 Class"): ("Item Sold", "Galaxy Watch 4 Class"),
    ("Subs-App-Software", "ChatGPT"): ("Subs-App-Software", "ChatGPT OpenAI"),
    ("Subs-App-Software", "OpenAI"): ("Subs-App-Software", "ChatGPT OpenAI"),
    ("Subs-App-Software", "Template"): ("Subs-App-Software", "Templates"),
    ("Transportation", "Biz_cab"): ("Transportation", "Biz_Cab"),
}


def money(v) -> Decimal | None:
    if v in ("", None):
        return None
    try:
        return Decimal(str(v)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    except Exception:
        return None


def parse_dt(v):
    s = str(v)
    try:
        return datetime.strptime(s[:19], "%Y-%m-%d %H:%M:%S")
    except Exception:
        try:
            return datetime.strptime(s[:10], "%Y-%m-%d")
        except Exception:
            return None


def load_masters():
    from openpyxl import load_workbook

    wb = load_workbook(MASTERS, data_only=True)
    cat_kind = {}
    for r in range(2, wb["Categories"].max_row + 1):
        n = str(wb["Categories"].cell(r, 1).value or "").strip()
        k = str(wb["Categories"].cell(r, 2).value or "").strip()
        if n:
            cat_kind[n] = k
    subs = set()
    for r in range(2, wb["Subcategories"].max_row + 1):
        c = str(wb["Subcategories"].cell(r, 2).value or "").strip()
        n = str(wb["Subcategories"].cell(r, 3).value or "").strip()
        if c and n:
            subs.add((c, n))
    modes = set()
    for r in range(2, wb["Payment Modes"].max_row + 1):
        n = str(wb["Payment Modes"].cell(r, 1).value or "").strip()
        if n:
            modes.add(n)
    payees = set()
    for r in range(2, wb["Payees"].max_row + 1):
        n = str(wb["Payees"].cell(r, 1).value or "").strip()
        if n:
            payees.add(n)
    return cat_kind, subs, modes, payees


def map_cat_sub(src_cat: str, src_sub: str, tx_type: str):
    """Return (app_cat, app_sub, note)."""
    note = ""
    # Income under expense-only Investments GrowwBalance → Transfer (income)
    if (
        tx_type == "Income"
        and src_cat == "Investments"
        and src_sub == "GrowwBalance_Shares"
    ):
        return "Transfer", "", "GrowwBalance_Shares income → Transfer (no matching income sub)"

    if tx_type == "Income" and src_cat == "Credit Card Payment":
        # Use Transfer / same sub if exists, else Transfer blank
        if src_sub:
            return "Transfer", src_sub, "Credit Card Payment income → Transfer"
        return "Transfer", "", "Credit Card Payment income → Transfer"

    key = (src_cat, src_sub)
    if key in SUB_SPECIAL:
        return SUB_SPECIAL[key][0], SUB_SPECIAL[key][1], "special sub map"

    app_cat = CAT_RENAME.get(src_cat, src_cat)
    app_sub = src_sub
    if src_cat != app_cat:
        note = "category rename"
    return app_cat, app_sub, note


def split_tags(raw: str) -> list[str]:
    if not raw:
        return []
    out = []
    for t in raw.replace(";", ",").split(","):
        t = t.strip()
        if t:
            out.append(t)
    return out


def resolve_mode_and_payee(
    src_mode: str,
    tags: list[str],
    src_payee: str,
    src_payer: str,
    known_modes: set[str],
    known_payees: set[str],
):
    mode = MODE_MAP.get(src_mode, src_mode if src_mode else "")
    # Tag payment modes override (prefer last matching tag for specificity)
    for t in tags:
        if t in TAG_TO_MODE:
            mode = TAG_TO_MODE[t]

    if mode and mode not in known_modes:
        mode = ""  # drop unknown

    payees = []
    for raw in (src_payee, src_payer):
        raw = (raw or "").strip()
        if raw and raw in known_payees and raw not in payees:
            payees.append(raw)
    for t in tags:
        p = TAG_TO_PAYEE.get(t)
        if p and p in known_payees and p not in payees:
            payees.append(p)

    return mode, ", ".join(payees)


def main():
    cat_kind, known_subs, known_modes, known_payees = load_masters()
    wb = xlrd.open_workbook(str(SRC))

    normals = []  # non-transfer rows
    transfer_exp = []  # dicts
    transfer_inc = []
    skipped = []
    warnings = []

    for sheet_name in wb.sheet_names():
        s = wb.sheet_by_name(sheet_name)
        for r in range(1, s.nrows):
            dt = parse_dt(s.cell_value(r, 0))
            if not dt or dt.date() < CUT:
                continue
            typ = str(s.cell_value(r, 1)).strip()
            tacc = str(s.cell_value(r, 2)).strip()
            cat = str(s.cell_value(r, 3)).strip()
            sub = str(s.cell_value(r, 4)).strip()
            mode = str(s.cell_value(r, 5)).strip()
            rem = str(s.cell_value(r, 6)).strip()
            inc = money(s.cell_value(r, 7))
            exp = money(s.cell_value(r, 8))
            tags = split_tags(str(s.cell_value(r, 12)))
            payee = str(s.cell_value(r, 13)).strip()
            payer = str(s.cell_value(r, 14)).strip()

            if tacc == "STARTING BALANCE" or cat == "STARTING BALANCE" or typ == "":
                skipped.append((sheet_name, dt, "starting balance"))
                continue

            base = {
                "dt": dt,
                "sheet": sheet_name,
                "tacc": tacc,
                "cat": cat,
                "sub": sub,
                "mode": mode,
                "rem": rem,
                "inc": inc,
                "exp": exp,
                "tags": tags,
                "payee": payee,
                "payer": payer,
                "excel_row": r + 1,
            }

            if typ == "TransferExpense":
                transfer_exp.append(base)
            elif typ == "TransferIncome":
                transfer_inc.append(base)
            elif typ in ("Income", "Expense"):
                normals.append({**base, "typ": typ})
            else:
                warnings.append(f"Unknown type {typ!r} {sheet_name} {dt}")

    # Pair transfers
    used_inc = set()
    used_exp = set()
    transfer_rows = []
    unmatched_exp = []
    unmatched_inc = []

    # Index incomes by (from_sheet=tacc, to_sheet=sheet, amount)
    inc_index = defaultdict(list)
    for i, row in enumerate(transfer_inc):
        amt = row["inc"] if row["inc"] is not None else Decimal("0")
        key = (row["tacc"], row["sheet"], abs(amt))
        inc_index[key].append(i)

    for ei, erow in enumerate(transfer_exp):
        amt = erow["exp"] if erow["exp"] is not None else Decimal("0")
        key = (erow["sheet"], erow["tacc"], abs(amt))
        candidates = [
            i for i in inc_index.get(key, []) if i not in used_inc
        ]
        if not candidates:
            unmatched_exp.append(erow)
            continue
        # closest time
        best = min(
            candidates,
            key=lambda i: abs((transfer_inc[i]["dt"] - erow["dt"]).total_seconds()),
        )
        used_inc.add(best)
        used_exp.add(ei)
        irow = transfer_inc[best]
        # Prefer remarks from either side
        rem = erow["rem"] or irow["rem"]
        tags = list(dict.fromkeys(erow["tags"] + irow["tags"]))
        mode, payee = resolve_mode_and_payee(
            erow["mode"] or irow["mode"],
            tags,
            erow["payee"] or irow["payee"],
            erow["payer"] or irow["payer"],
            known_modes,
            known_payees,
        )
        transfer_rows.append(
            {
                "dt": min(erow["dt"], irow["dt"]),
                "type": "Transfer",
                "income": "",
                "expense": "",
                "transfer": float(abs(amt)),
                "outflow": erow["sheet"],
                "inflow": erow["tacc"],
                "category": "",
                "subcategory": "",
                "mode": mode,
                "tags": "",
                "payee": payee,
                "remarks": rem,
            }
        )

    for i, row in enumerate(transfer_inc):
        if i not in used_inc:
            unmatched_inc.append(row)

    # Unmatched transfers → fall back to Income/Expense with TRANSFERS skipped
    for erow in unmatched_exp:
        warnings.append(
            f"Unmatched TransferExpense {erow['sheet']}→{erow['tacc']} "
            f"{erow['dt'].date()} amt={erow['exp']} — kept as Expense/Miscellaneous"
        )
        normals.append(
            {
                **erow,
                "typ": "Expense",
                "cat": "Miscellaneous",
                "sub": "Temporary Transfer",
            }
        )
    for irow in unmatched_inc:
        warnings.append(
            f"Unmatched TransferIncome {irow['tacc']}→{irow['sheet']} "
            f"{irow['dt'].date()} amt={irow['inc']} — kept as Income/Transfer"
        )
        normals.append(
            {
                **irow,
                "typ": "Income",
                "cat": "Transfer",
                "sub": "",
            }
        )

    out_rows = list(transfer_rows)

    for row in normals:
        typ = row["typ"]
        src_cat = row["cat"]
        src_sub = row["sub"]
        if src_cat in ("", "TRANSFERS", "STARTING BALANCE"):
            warnings.append(
                f"Skip empty/TRANSFERS cat {row['sheet']} {row['dt']} {typ}"
            )
            continue

        app_cat, app_sub, note = map_cat_sub(src_cat, src_sub, typ)
        kind = cat_kind.get(app_cat)
        if not kind:
            warnings.append(
                f"Missing category {app_cat!r} for {row['sheet']} {row['dt']}"
            )
            continue
        need = "Income" if typ == "Income" else "Expense"
        if kind != need:
            warnings.append(
                f"Kind mismatch {typ} vs category {app_cat}({kind}) "
                f"{row['sheet']} {row['dt']} — skipped"
            )
            continue
        if app_sub and (app_cat, app_sub) not in known_subs:
            warnings.append(
                f"Unknown sub {app_cat}|{app_sub} → blank "
                f"({row['sheet']} {row['dt'].date()})"
            )
            app_sub = ""

        mode, payee = resolve_mode_and_payee(
            row["mode"],
            row["tags"],
            row["payee"],
            row["payer"],
            known_modes,
            known_payees,
        )

        income_amt = ""
        expense_amt = ""
        if typ == "Income":
            income_amt = float(row["inc"]) if row["inc"] is not None else ""
        else:
            expense_amt = float(row["exp"]) if row["exp"] is not None else ""

        out_rows.append(
            {
                "dt": row["dt"],
                "type": typ,
                "income": income_amt,
                "expense": expense_amt,
                "transfer": "",
                "outflow": row["sheet"] if typ == "Expense" else "",
                "inflow": row["sheet"] if typ == "Income" else "",
                "category": app_cat,
                "subcategory": app_sub,
                "mode": mode,
                "tags": "",
                "payee": payee,
                "remarks": row["rem"],
            }
        )

    # Sort by date then type priority
    type_order = {"Expense": 0, "Income": 1, "Transfer": 2}
    out_rows.sort(
        key=lambda r: (r["dt"], type_order.get(r["type"], 9), r.get("remarks", ""))
    )

    # Build excel rows
    excel_rows = []
    for r in out_rows:
        inc = r["income"]
        exp = r["expense"]
        tr = r["transfer"]

        if r["type"] == "Income" and (inc == "" or inc == 0):
            warnings.append(
                f"Blank income amount skipped {r['dt']} {r['category']}"
            )
            continue
        if r["type"] == "Expense" and (exp == "" or exp == 0):
            warnings.append(
                f"Blank expense amount skipped {r['dt']} {r['category']}"
            )
            continue
        if r["type"] == "Transfer" and (tr == "" or tr == 0):
            warnings.append(f"Blank transfer amount skipped {r['dt']}")
            continue

        excel_rows.append(
            [
                r["dt"].strftime("%Y-%m-%d"),
                r["type"],
                inc if r["type"] == "Income" else "",
                exp if r["type"] == "Expense" else "",
                tr if r["type"] == "Transfer" else "",
                r["outflow"],
                r["inflow"],
                r["category"],
                r["subcategory"],
                r["mode"],
                "",
                r["payee"],
                r["remarks"],
                "",
                "",
            ]
        )

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    # Clear old part files
    for old in OUT_DIR.glob("ExpenseManager_transactions_part*.xlsx"):
        old.unlink()

    parts = []
    for i in range(0, len(excel_rows), MAX_ROWS):
        chunk = excel_rows[i : i + MAX_ROWS]
        part_n = len(parts) + 1
        path = OUT_DIR / f"ExpenseManager_transactions_part{part_n}.xlsx"
        wb_out = Workbook()
        ws = wb_out.active
        ws.title = "Transactions"
        ws.append(list(IMPORT_HEADERS))
        for cell in ws[1]:
            cell.font = Font(bold=True)
        for row in chunk:
            ws.append(row)
        for idx, h in enumerate(IMPORT_HEADERS, 1):
            ws.column_dimensions[chr(64 + idx) if idx <= 26 else "A"].width = max(
                12, min(28, len(h) + 2)
            )
        # wider remarks
        ws.column_dimensions["M"].width = 40
        wb_out.save(path)
        parts.append((path.name, len(chunk), chunk[0][0], chunk[-1][0]))

    # Summary
    summary = OUT_DIR / "README_import_order.txt"
    lines = [
        "Expense Manager — transaction import files",
        f"Source: Transaction_Report.xls from {CUT.isoformat()}",
        f"Total rows after transfer collapse: {len(excel_rows)}",
        f"Transfers collapsed: {len(transfer_rows)}",
        f"Unmatched TransferExpense fallbacks: {len(unmatched_exp)}",
        f"Unmatched TransferIncome fallbacks: {len(unmatched_inc)}",
        "",
        "Import order (Settings → Excel → Import transactions), one file at a time:",
    ]
    for name, n, d0, d1 in parts:
        lines.append(f"  {name}  — {n} rows  ({d0} → {d1})")
    lines.append("")
    lines.append(f"Warnings: {len(warnings)}")
    for w in warnings[:80]:
        lines.append(f"  - {w}")
    if len(warnings) > 80:
        lines.append(f"  ... and {len(warnings) - 80} more")
    summary.write_text("\n".join(lines), encoding="utf-8")

    print(f"rows={len(excel_rows)} transfers={len(transfer_rows)} parts={len(parts)}")
    for name, n, d0, d1 in parts:
        print(f"  {name}: {n} ({d0}..{d1})")
    print(f"warnings={len(warnings)} unmatched_exp={len(unmatched_exp)} unmatched_inc={len(unmatched_inc)}")
    print("summary", summary)


if __name__ == "__main__":
    # fix typo in script before run - I'll fix cell_amt
    main()
