/**
 * App fixes 16 and 30 (2026-12-16; 30 changed again by owner ruling 34) — the storage.rules
 * blocks as they were before and after. Older text-only rules tests that pin the SHA-256 of the rest of the
 * file put the "before" text back first, so they still prove that nothing ELSE
 * changed. Not a test file (no .test. in the name).
 */
export const STORAGE_RULES_APP_FIXES_20261216: ReadonlyArray<{ before: string; after: string }> = [
  {
    "before": "    // Lab equipment control documents\n    match /equipmentControl/{equipmentId}/{allPaths=**} {\n      allow read, write: if request.auth != null;\n    }",
    "after": "    // Lab equipment control documents. App fix 16 (2026-12-16): any signed-in user may\n    // add a file (registration wizard); replacing or deleting one needs Admin or\n    // equipmentControl.deleteDocuments, as the Equipment screen does (users + roles:\n    // two Firestore documents, within the Storage Rules limit).\n    match /equipmentControl/{equipmentId}/{allPaths=**} {\n      allow read: if request.auth != null;\n      allow create: if request.auth != null;\n      allow update, delete: if request.auth != null && (\n        firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin' ||\n        (firestore.exists(/databases/(default)/documents/roles/$(firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role)) &&\n          'equipmentControl.deleteDocuments' in firestore.get(/databases/(default)/documents/roles/$(firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role)).data.permissions));\n    }"
  },
  {
    "before": "    // Staff personnel documents\n    match /staff/{staffUid}/documents/{allPaths=**} {\n      allow read, write: if request.auth != null;\n    }",
    "after": "    // Staff personnel documents. App fix 30 (2026-12-16): read by the person it is\n    // about, an Admin, or a holder of a Staff permission; written by an Admin or a\n    // holder of staffTraining.manage (as on the Staff page). users + roles: two\n    // Firestore documents, within the Storage Rules limit.\n    match /staff/{staffUid}/documents/{allPaths=**} {\n      function callerRole() {\n        return firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role;\n      }\n      function callerHasPermission(action) {\n        return firestore.exists(/databases/(default)/documents/roles/$(callerRole())) &&\n          action in firestore.get(/databases/(default)/documents/roles/$(callerRole())).data.permissions;\n      }\n      // App fix 34 (owner, 2026-12-16): staffTraining.view sees no documents; one's own need\n      // staffPerformance.viewOwn.\n      allow read: if request.auth != null && (\n        (request.auth.uid == staffUid && callerHasPermission('staffPerformance.viewOwn')) ||\n        callerRole() == 'admin' ||\n        callerHasPermission('staffPerformance.view') ||\n        callerHasPermission('staffTraining.manage'));\n      allow write: if request.auth != null && (\n        callerRole() == 'admin' ||\n        callerHasPermission('staffTraining.manage'));\n    }"
  }
];

/** Put the pre-fix storage.rules text back (LF line endings expected). */
export function undoStorageRulesAppFixes20261216(text: string): string {
  let out = text;
  for (const { before, after } of STORAGE_RULES_APP_FIXES_20261216) {
    if (!out.includes(after)) throw new Error('App fix block not found in storage.rules');
    out = out.replace(after, before);
  }
  return out;
}
