# 05 — Retire silent Autofill + docs

**What to build:** Silent SMS Autofill is gone. SMS Helper sparkles no longer open Autofill. Observations / 90% / Relearn / Clear are not product. Docs and the agent ledger describe **SMS mappings**. Full backup carries mappings, not the old learner.

**Blocked by:** 04 — Suggestions screen

**Status:** ready-for-agent

**Parent spec:** `.scratch/sms-mappings/spec.md`

- [ ] SMS Helper header sparkles does not open Autofill; `/settings/sms-autofill` is removed or redirects to SMS mappings
- [ ] Autofill toggles, Relearn, and Clear learnings are not reachable
- [ ] SMS New does not call the old predict/observation learner
- [ ] Wipe and full backup lists match mappings; Autofill observation tables are unused or dropped per the feature README discard hooks
- [ ] Feature README lists host hooks and how to discard
- [ ] `docs/IMPLEMENTATION.md` and `AI_LEDGER.md` describe SMS mappings (Intelligence tile, Analyse, overlap) and no longer describe silent Autofill as what ships
- [ ] Prototype HTML is not copied into the app; chrome matches shipped primitives
- [ ] `npm test` and `npm run typecheck` green
