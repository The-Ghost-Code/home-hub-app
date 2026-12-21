# HomeHub architecture

## Existing applications

| Repository | Runtime and storage | Integration implication |
| --- | --- | --- |
| My Kitchen | Static PWA from `dist/`. `app.js` persists `kitchen-shelf-v1` in localStorage. `library.js` upgrades recipe IDs and `planner.js` uses local calendar dates and stable occurrence IDs. The service worker caches a relative app shell. | Read the existing JSON backup with a reviewed projection. Keep named lists, store, text and checked status. Assign IDs to legacy lists and items at import. |
| My Fitness | Static mobile PWA served from repository root. `storage.js` owns `miletracker-v1`, migrations and backup validation. Its working tree includes serialized writes and conflict recovery for concurrent tabs. | Leave fitness history and private metrics on-device. Design an explicit opt-in projection for household calendar entries later. |
| HomeHub | Small bundled web app with an offline shell and separate local and Firebase adapters. | Own the Firebase rules, shared Kitchen projection and revision contract. |

Both existing service workers and backup formats remain independent. Their current deployments continue to serve their existing features. Firebase Auth browser sessions are origin-scoped. Cross-origin apps will sign in against the same Firebase project independently and use the same household ID. Same-origin subpaths are an optional later deployment decision. Test service-worker scope before using this topology.

## Identity and household permissions

Parents each have a Firebase Auth account. Membership documents at `households/{household}/members/{uid}` identify a parent or a dedicated display account. Trusted administrative tooling provisions and revokes membership. Clients can read their own membership. The wall device uses a display account with read-only access to the shared Kitchen projection. Treat the two children as future household profiles with an icon and display name. This phase creates no child accounts, birthdates or profile documents. Future child interactions require a narrowly scoped write permission and explicit product review. The display account may see everything in the shared Kitchen projection.

## Data and synchronization

The `households/{household}/kitchen/{kind}_{id}` document holds `id`, `kind`, integer `rev` and `data`. Each list, shopping item, recipe and meal occurrence is its own document, so unrelated updates can synchronize independently. Kind identifies the payload schema in `firestore.rules`. Meal occurrences reference a recipe ID and local `YYYY-MM-DD` and slot. A removed meal retains a tombstone with its incremented revision. Use the same household timezone on phones and the Pi for consistent interpretation of “today.” Future events with times should carry an instant and IANA time zone.

Firebase snapshots drive the UI, including cache and pending-write metadata. The rules reject updates unless the revision increments exactly once. A competing update rolls back when the server rejects it, and the open client prompts for review and retry. Pending Firestore writes are durable only with trusted persistent cache. If a rejection arrives after a restart, the client will show server state and has no durable rejected-draft journal in this phase. Ordinary sessions use memory cache. The local preview uses browser Web Locks to serialize writes, with a generation check to stop stale tab writes. Service-worker updates are tied to a build content hash.

## Kitchen cutover

The loopback preview now mounts Kitchen and Fitness at separate subpaths on HomeHub's browser origin. My Kitchen owns its existing browser storage document. HomeHub projects lists, items, recipes, favorites and meal occurrences from that document, and writes supported shopping or planning updates back to it. Storage events refresh open tabs. The linked preview uses a Web Lock and a raw-snapshot check at commit time so stale edits request a retry. List and item positions serve as identifiers for the current snapshot only. The Fitness view derives a count for today's local date from the local schedule, and uses no cloud writes. Serving both apps on one origin requires trusting their code with that origin's browser storage.

The steps below cover the separate cross-device Firebase migration. A local backup restored inside My Kitchen is enough to carry existing data into the loopback preview.

1. Keep the My Kitchen backup as the recovery point. Review converted record counts and approve migration.
2. Import into a clean cloud household. The importer writes an atomic batch with a one-time marker. Existing matching record IDs or the marker cause the entire batch to fail. Import a maximum of 450 records in this version.
3. Use HomeHub for the shared list and plan while My Kitchen still edits its local copy. Imported recipes include ingredients, directions and basic metadata. Family notes, preferences, photos and history are excluded from the shared projection.
4. In the next integration, release a tagged version of the shared adapter and schema, pin it in My Kitchen, and switch its shared views to Firestore after a cutover review. Use a compatibility fixture from a fictional Kitchen backup and test independent deployment and rollback. My Kitchen remains the source for advanced recipe tooling.
5. Keep fitness local. If the user opts in, publish a separate parent-controlled calendar projection such as a generic “Workout” event. Avoid putting personal records in any collection readable by display accounts.

The initial UI bundles only a household identifier and public Firebase client configuration. The app serves private data through authenticated database calls. Keep public hosting artifacts free of household data, and keep privileged credentials on the administrative side.
