# HomeHub

A family dashboard for today's meals, the week ahead, recipes, and store-grouped shopping lists. The local preview opens with fictional data and works offline after the browser caches the app.

```powershell
npm ci
npm start
```

Open [the local dashboard](http://127.0.0.1:4173/). With dependencies already installed, run only `npm start`. In Settings, choose a My Kitchen JSON backup, review the record counts, then confirm. Import replaces the sample home in that browser. Keep the original Kitchen backup.

Choose **Family apps** from Today. The local preview opens My Kitchen and My Fitness on the same browser address as HomeHub. Once My Kitchen opens, both apps use its lists, recipes and meal plan. Adding, checking or selecting a list is reflected in the other open tab. Today shows Kitchen favorites and the count of today's scheduled workouts. Dribble Quest opens its existing online game. Add future game links in `src/games.js`.

If your current Kitchen or Fitness data lives on GitHub Pages or a different device, export a backup there and restore it inside the corresponding app opened from HomeHub. Restore replaces that app's current data on this browser address. Earlier HomeHub sample and imported data stay separate from the linked Kitchen store. This preview syncs between tabs of the same browser profile. Cross-device sync needs a shared Firebase project and a My Kitchen cloud adapter. The hosted static HomeHub build opens the standalone public apps instead.

- [Architecture](docs/ARCHITECTURE.md) covers all three repositories and the shared data contract.
- [Firebase setup](docs/FIREBASE.md) covers provisioning and access.
- [QA standards](docs/QA.md) cover release checks and testing commands.
- [AGENTS.md](AGENTS.md) routes contributors to the project skills.

HomeHub has its own Git repository. To share a live household, configure Firebase and build for an HTTPS origin. The shipped local preview requires only Node to build and serve. Java is used by the optional Firebase emulator suite.

## Family profiles

Open **Family** in HomeHub to create the family, add parents and kids, and update their display names. My Lists uses those profiles on the same Pages origin and browser profile. HomeHub stores the roster under `homehub.family.v1`. Profile IDs are stable across renames. The roster stays in browser storage, and local roles do not grant account access. The cloud build uses its existing access model.
