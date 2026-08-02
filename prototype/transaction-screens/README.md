# Prototype — Transaction add / edit / detail UI (5 options)

**Throwaway.** Explore modern layouts for Add, Edit, and read-only Detail transaction screens **inside the app**, with real fonts, safe areas, and phone width.

## Why in-app (not HTML-only) for this screen

| | In-app RN prototype | HTML-only (`prototype/*.html`) |
|--|---------------------|--------------------------------|
| Feels like real form density | Yes | Approximate |
| Catches field truncation on device | Yes | Easy to miss |
| Keyboard / safe area | Real | Fake |
| Risk to production UI | None if isolated (this folder) | None |
| Effort for 5 options | ~half day of static UI | ~1–2 hours |

**Recommendation:** use **this in-app prototype** for form-heavy screens (add / edit / detail). Keep **HTML** for list/gallery/IA experiments (ledger, analysis) where the project already does that.

Production form code (`ui/components/TransactionForm.tsx`, `TransactionDetailView.tsx`) is **not** modified by this folder.

## How to open

Settings → **Prototypes** → pick an option → switch **Detail / Edit / Add** on the preview.

## The five options

| Id | Name | Idea | Footer experiment (Edit/Add) |
|----|------|------|------------------------------|
| A | SMS hero + grouped wells | Hero = account · date/time · amount (SMS core); body soft wells | **Production** `FormFooter` (baseline — do not change) |
| B | Definition stack | Label above full-width wrapping value | **Dual** — 50/50 Cancel\|Save; Delete text under |
| C | Sticky amount bar | Amount + type pinned; body soft wells | **Stack** — full-width Save; secondary Cancel/Delete row |
| D | Sectioned journey | When → Money path → Classify → Extras | **Trailing** — iOS Cancel left · solid Save right |
| E | Soft floating cards | Airy Monzo-style cards | **Thirds** — equal 3-column dock (layout-safe slots) |

Footer code lives in `prototypeFooters.tsx` only. Production forms keep using `ui/components/formFooterStyles.tsx` until you pick a winner.

### Research notes (why these four)

| Pattern | Sources | Why |
|---------|---------|-----|
| Dual 50/50 | Luke Wroblewski form design; most fintech edit screens | Clear Cancel vs Save; Delete kept off the primary row (destructive friction) |
| Stacked primary | Material bottom actions; banking CTAs | One full-width primary in the thumb zone |
| Trailing Save | Apple HIG toolbars / buttons | Primary on trailing edge; Cancel leading; destructive never primary |
| Equal thirds | Material bottom app bar; production FormFooter slot layout | Three actions equally reachable; flex on View slots only (not Pressable) |

**Layout fix:** `flex: 1` must live on a plain `View` slot; `AppPressable` always uses `width/height: '100%'`. Putting flex on Pressable collapses buttons to the left on Yoga/Android.

**Anti-truncation rule (all options):** master names, payee, remarks, and linked labels use **wrapping text** (`numberOfLines` not set / high). Prefer label-above-value over label\|value columns that ellipsize.

## Sample data

Uses deliberately **long** account / category / payee strings so truncation is obvious if a layout regresses.

## Delete this prototype (restore live app)

1. Delete folder: `prototype/transaction-screens/`
2. Delete routes: `app/settings/prototypes.tsx`, `app/settings/prototype-preview.tsx`
3. Remove the **Prototypes** `SettingsGroup` from `app/(tabs)/settings.tsx`
4. Remove `prototypes` + `prototype-preview` `Stack.Screen` entries from `app/settings/_layout.tsx`

No production form or token files need reverting.

## What this reuses (read-only)

- `@/ui/theme/tokens` (colors, space, fonts, moneyFlow)
- `@/ui/components/Screen`, `AppPressable`, `FormFooter` (import only — not edited)
- Expo Router for navigation glue only
