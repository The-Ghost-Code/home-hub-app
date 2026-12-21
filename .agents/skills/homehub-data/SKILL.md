---
name: homehub-data
description: Change HomeHub's shared Firebase contract, Kitchen migration, household permissions or offline reconciliation.
---

Read `docs/ARCHITECTURE.md` and check existing Kitchen and Fitness schemas before changing projection fields. Keep data boundaries explicit. Preserve child and fitness privacy, local dates, record IDs, original ingredient text and per-store items. Check the Firebase rules alongside any client change. Run synthetic import and emulator tests for affected paths. Treat pending, cached and committed writes as distinct states. Record any new cross-repository compatibility requirement.
