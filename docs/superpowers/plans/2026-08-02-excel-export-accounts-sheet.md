# Excel export Accounts sheet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add export-only `Accounts` sheet when Include masters is ON (no template change).

**Architecture:** Extend `MasterExportPayload` + `appendMasterSheets`; compute current balances in `buildExportRunningBalanceMaps` / `loadExportData`; keep Import masters ignoring unknown sheets.

**Tech Stack:** ExcelJS, existing `importExport/excel`, Jest.

## Global Constraints

- Expo SDK 57 docs when touching Expo APIs (N/A for this pure export change).
- Exact header strings from approved design.
- Template workbook must NOT gain an Accounts sheet.

---

### Task 1: Headers + export payload + sheet writer

**Files:** `importExport/excel/masterHeaders.ts`, `importExport/excel/exportMasters.ts`, tests

- [ ] Add `MASTER_SHEET_ACCOUNTS` + `ACCOUNTS_HEADERS`
- [ ] Add `ExportAccountRow` + `accounts` on `MasterExportPayload`
- [ ] Write Accounts sheet **first** in `appendMasterSheets`
- [ ] Test: includeMasters writes Accounts headers/row; omit when no masters

### Task 2: Load current balances into masters payload

**Files:** `importExport/excel/exportRunningBalances.ts`, `loadExportData.ts`, tests

- [ ] Return `currentBalanceByAccountId` from running-balance builder (or equivalent)
- [ ] Map account fields → `ExportAccountRow` in `loadExportData`
- [ ] Unit test balance map includes final balance

### Task 3: Docs

**Files:** `PRD/PRD.md` §14.4 / §14.7, `docs/IMPLEMENTATION.md` §5.4a

- [ ] Document Accounts export sheet; note export-only; template unchanged
