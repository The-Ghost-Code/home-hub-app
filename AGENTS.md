# HomeHub

Read [architecture](docs/ARCHITECTURE.md) and [QA](docs/QA.md) before changing shared behavior. Use the repo skills for [household data](.agents/skills/homehub-data/SKILL.md) and [touchscreen QA](skills/homehub-qa/SKILL.md).

- Keep HomeHub, My Kitchen and My Fitness independently installable and separately versioned. Change a sibling repository only when the user requests work there.
- Keep raw backups, child details, fitness history and credentials out of Git, logs and test fixtures. Use fictional fixtures.
- Preserve recipe and meal IDs, local-date semantics, store assignments and original ingredient wording. Keep recipe notes and fitness data outside the wall display.
- Use Firestore rules as the authorization boundary. Add an emulator assertion whenever access changes.
- Report local versus live cloud verification and simulated versus physical-device testing separately.
