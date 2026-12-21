# QA standards

| Check | How to verify |
| --- | --- |
| Local data and preview | Run `npm test`. Tests cover projection, invalid import rejection, phone width, Kitchen import, recipe display, meal planning and shopping across an offline reload. Use Playwright Chromium, or set `HOMEHUB_BROWSER=msedge` in the environment to use installed Edge. |
| Firestore permissions | Run `npm run test:rules` with Java 25 on PATH for this Firebase CLI version. The suite uses the `demo-homehub` project. Check parent, wall, unrelated household, anonymous, denied fields, stale revision and private paths. |
| Live sync | Use two parent browser profiles and one display profile in a development project. Edit different records, then compete on one revision. Inspect pending, cached, acknowledged and rollback states. Disconnect and reload the trusted profile. Reconnect and check convergence. Revoke the display membership while connected and verify the app removes protected content. |
| Family usability | Verify keyboard navigation, visible focus, modal close, 390px phone and 1024×600 landscape layouts, and controls that can be tapped with a finger. Use short labels and clear text plus icons for younger viewers. |
| Physical wall display | Verify Chromium on the intended Pi and touchscreen. Check startup after a power cycle, time zone, touch accuracy, screen wake, Wi-Fi loss, and sign-out and cache-clearing behavior. |
| Upgrade and recovery | Keep a backup, deploy a shell-only update, close old tabs, and check offline restart. Confirm a bad import does not replace data and a second cloud import does not duplicate it. |

Record the actual browser and device, data store, test results and skipped checks in the release summary. Use synthetic backup fixtures. Test with a dedicated Firebase project before applying rules to family data.
