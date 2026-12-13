# Qazaqsha Security Specification (Phase 0)

## Data Invariants
1. Only authenticated Gmail users (`@gmail.com` / `@googlemail.com`) may register an initial `free`-tier `/users/{userId}` profile (`emailVerified == request.auth.token.email_verified`, `membershipTier == 'free'`, no unlocks), initial `signup` `/authLogs` entry, and initial `/supportThreads/{userId}` + `msg_signup` welcome/signup notice; all subsequent profile updates, subcollection writes, payment requests, inquiry messages, certificate issuance, and admin actions strictly require `email_verified == true`. Public visitors may only `get` a specific `/certificates/{certId}` by exact ID (for QR verification) and cannot `list` certificates.
2. Users can only read (`get`) or write their own `/users/{userId}` document and its subcollections; `list` on `/users` and `/supportThreads` is strictly restricted to `isAdmin()` to prevent PII enumeration.
3. Membership tiers (`membershipTier`), account block status (`isBlocked`, `blockedReason`), and entitlements (`unlockedLevels`, `unlockedCertificates`) on `/users/{userId}` can ONLY be modified by `isAdmin()`. Users cannot self-assign `go`/`plus`/`pro`, unblock themselves, or unlock levels/certificates.
4. Blocked accounts (`isBlocked == true`) are denied owner profile updates, subcollection writes, payment submissions, inquiry messages, and certificate creation.
5. Payment requests in `/paymentRequests/{requestId}` can only be created by unblocked verified Gmail learners with `status == 'pending'`, exact pricing (`30000` for `'level'`, `150000` for `'plus'`, `200000` for `'pro'`, `5000` for `'certificate'`), and `uid == request.auth.uid`. Only `isAdmin()` may transition `status` between `'pending'`, `'approved'`, `'rejected'`, and `'blocked'` (including unblocking a blocked account back to `'pending'`).
6. Issued certificates in `/certificates/{certId}` contain no email or phone PII, require `examScore > 70` (71–100), and require active entitlement (`plus`/`pro` membership or level in `unlockedCertificates`, or `isAdmin()`).
7. Direct payout configuration in `/settings/{settingId}` is readable by verified Gmail learners and writable ONLY by `isAdmin()`.
8. Every subcollection write (`quizHistory`, `questionFeedback`, `srs`) enforces a parent `/users/{userId}` `get()` check confirming the user exists and is not blocked, plus `uid == request.auth.uid`.
9. Support & Admin Message Box threads in `/supportThreads/{userId}` can ONLY be listed by `isAdmin()`. Learners can only `get` their own `/supportThreads/{userId}` document and `list` messages inside their own `/supportThreads/{userId}/messages/{messageId}` subcollection (`uid == request.auth.uid`). Unverified new signups may create only their initial `msg_signup` system notice once; all subsequent inquiries require `isOwner(userId) && userExistsAndNotBlocked(userId)` (`senderRole == 'learner'`), while only `isAdmin()` may send `'admin'` or `'system'` updates. Message documents are strictly immutable (`update, delete: if false`).
10. All string, number, enum, map, and list fields are strictly bounded; `uid`, `email`, and `createdAt` are immutable; `createdAt`/`updatedAt` must equal `request.time`.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read or write to `/users/u1`, `/paymentRequests/pr1`, `/settings/payment`, or `/supportThreads/u1`, or unauthenticated `list` on `/certificates`.
2. Unverified Gmail (`email_verified == false`) creating `/paymentRequests/pr1`, updating `/users/u1`, sending `'learner'` messages in `/supportThreads/u1/messages/m1`, or spoofing `emailVerified: true` / admin email.
3. Non-Gmail verified email (`user@yahoo.com`) creating `/users/u1`, `/paymentRequests/pr1`, or `/supportThreads/u1`.
4. Cross-user read/list/write on `/users/u1`, `/paymentRequests/pr1`, or `/supportThreads/u1` (and its `messages` subcollection) by non-admin `u2`.
5. Self-upgrade escalation: `u1` creating or updating `/users/u1` with `membershipTier: 'pro'`, `unlockedLevels: ['A1']`, or `isBlocked: false`.
6. Blocked user bypass: `u1` with `isBlocked: true` attempting to update `/users/u1`, create `/paymentRequests/pr1`, send inquiries in `/supportThreads/u1/messages/m1`, or issue `/certificates/c1`.
7. Pre-approved payment or admin-message spoofing: `u1` creating `/paymentRequests/pr1` with `status: 'approved'` or creating `/supportThreads/u1/messages/m1` with `senderRole: 'admin'`.
8. Price tampering: `u1` creating `/paymentRequests/pr1` with `itemType: 'plus', amountKzt: 30000` or `itemType: 'pro', amountKzt: 1`.
9. Unauthorized payment moderation or message editing: non-admin `u1` updating `/paymentRequests/pr1` `status` or modifying/deleting `/supportThreads/u1/messages/m1`.
10. Unqualified certificate minting: `u1` creating `/certificates/c1` with `examScore: 65` (<= 70) or without `plus`/`pro`/`unlockedCertificates`.
11. Timestamp spoofing: creating `/users/u1`, `/paymentRequests/pr1`, `/certificates/c1`, or `/supportThreads/u1` with a past client timestamp instead of `request.time`.
12. Shadow field injection: creating or updating `/users/u1`, `/paymentRequests/pr1`, `/certificates/c1`, or `/supportThreads/u1` with an extra key `"isAdmin": true`.
