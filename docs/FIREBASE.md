# Firebase setup

Use a dedicated development Firebase project to verify live sign-in and cross-device sync before using a family project. The base build defaults to a local sample home.

1. Create a Firebase web app and a Firestore database. In Authentication, configure Email/Password. Provision two parent users and, when needed, a separate wall display user. Use unique credentials.
2. Apply the reviewed rules to the intended project explicitly with `npx firebase deploy --only firestore:rules --project YOUR_PROJECT_ID`. Review the target first because this replaces its Firestore rules.
3. From the Firebase console's Firestore editor, create each `households/YOUR_HOUSEHOLD_ID/members/USER_UID` document with a string `role` of `parent` or `display`. Use the exact Authentication UID. Role documents are admin-managed.
4. Copy `firebase.example.json` to `firebase.local.json` and fill in the Firebase web configuration and household ID. Run `npm run start:cloud` for the local cloud test at `http://127.0.0.1:4180/`. The regular `npm start` still builds and serves the device-local dashboard. Use `trusted: false` for shared or unknown browsers.
5. Sign in to the cloud preview. In Family apps, open My Kitchen and choose **Open shared shopping in My Kitchen**. In that view, create a fictional list and add an item. Open HomeHub's Today screen, check the item off there, and verify that it changes in the open My Kitchen view. The ordinary Kitchen lists stay in browser storage. This pilot does not import or upload them. The dedicated link is injected by the cloud preview server. Published My Kitchen still needs a deployment with its cloud integration.

For a future wall deployment, run `node build.js --cloud` and serve `dist-cloud/` over HTTPS. Use a separate browser profile and a display account. Revoke wall access by removing its membership and disabling its Firebase user. Clear a decommissioned display's browser profile locally because server revocation cannot erase cached data from a disconnected device.

The parent account is required for Kitchen edits. Online Firestore acknowledgement determines when a cloud write is committed. Trusted caches can hold prior authorized data on disk. Avoid switching accounts inside a trusted kiosk profile and clear the profile when transferring the display.
