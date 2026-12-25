// Phase 0 Rules Specification Test Matrix for Qazaqsha Firestore Security Rules
export const DIRTY_DOZEN_CASES = [
  { name: '1. Unauthenticated read/write to /users/u1, /paymentRequests/pr1, /settings/payment, /supportThreads/u1, or list /certificates', expected: 'PERMISSION_DENIED' },
  { name: '2. Unverified Gmail (email_verified: false) creating /paymentRequests/pr1, updating /users/u1, sending learner chat messages, or spoofing emailVerified/admin', expected: 'PERMISSION_DENIED' },
  { name: '3. Non-Gmail verified email (user@yahoo.com) creating /users/u1, /paymentRequests/pr1, or /supportThreads/u1', expected: 'PERMISSION_DENIED' },
  { name: '4. Cross-user read/list/update on /users/u1, /paymentRequests/pr1, or /supportThreads/u1 by non-admin u2', expected: 'PERMISSION_DENIED' },
  { name: '5. Self-upgrade escalation: u1 setting membershipTier: pro, unlockedLevels, unlockedCertificates, or isBlocked', expected: 'PERMISSION_DENIED' },
  { name: '6. Blocked user bypass: isBlocked user writing /users, /paymentRequests, /certificates, /supportThreads/u1/messages, or subcollections', expected: 'PERMISSION_DENIED' },
  { name: '7. Pre-approved payment or admin-message spoofing: u1 creating /paymentRequests/pr1 with status: approved or /supportThreads/u1/messages with senderRole: admin', expected: 'PERMISSION_DENIED' },
  { name: '8. Price tampering: creating /paymentRequests/pr1 with mismatched amountKzt for level/plus/pro/certificate', expected: 'PERMISSION_DENIED' },
  { name: '9. Non-admin u1 approving/blocking /paymentRequests/pr1 or updating/deleting immutable /supportThreads/u1/messages', expected: 'PERMISSION_DENIED' },
  { name: '10. Unqualified certificate minting: examScore <= 70 or missing entitlement on /certificates/c1', expected: 'PERMISSION_DENIED' },
  { name: '11. Timestamp spoofing (createdAt != request.time)', expected: 'PERMISSION_DENIED' },
  { name: '12. Shadow field injection (isAdmin: true) on /users/u1, /paymentRequests/pr1, /certificates/c1, or /supportThreads/u1', expected: 'PERMISSION_DENIED' },
  { name: '13. Non-admin reading/writing /culturalEvents, /culturalCarousels, slideArt, or /settings/culturalStudio', expected: 'PERMISSION_DENIED' },
] as const;
