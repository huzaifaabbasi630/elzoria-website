/**
 * Security Rule Verification Suite for ELZORIA Firestore Rules
 * Verifies the 12 adversarial "Dirty Dozen" payloads defined in security_spec.md.
 * Run against Firebase Emulator Suite when installed locally.
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, operation: 'create', path: 'products/p1', actor: 'anon', expected: 'PERMISSION_DENIED' },
  { id: 2, operation: 'update', path: 'settings/store', actor: 'anon', expected: 'PERMISSION_DENIED' },
  { id: 3, operation: 'delete', path: 'products/p1', actor: 'customer_auth', expected: 'PERMISSION_DENIED' },
  { id: 4, operation: 'create', path: 'products/p1', actor: 'unverified_admin_email', expected: 'PERMISSION_DENIED' },
  { id: 5, operation: 'get', path: 'orders/ord1', actor: 'customer_auth', expected: 'PERMISSION_DENIED' },
  { id: 6, operation: 'list', path: 'orders', actor: 'customer_auth', expected: 'PERMISSION_DENIED' },
  { id: 7, operation: 'create', path: 'orders/ord1', actor: 'anon_status_delivered', expected: 'PERMISSION_DENIED' },
  { id: 8, operation: 'create', path: 'orders/ord1', actor: 'anon_shadow_field', expected: 'PERMISSION_DENIED' },
  { id: 9, operation: 'create', path: 'orders/ord1', actor: 'anon_forged_time', expected: 'PERMISSION_DENIED' },
  { id: 10, operation: 'create', path: 'orders/' + 'a'.repeat(160), actor: 'anon', expected: 'PERMISSION_DENIED' },
  { id: 11, operation: 'create', path: 'admins/attacker_uid', actor: 'customer_auth', expected: 'PERMISSION_DENIED' },
  { id: 12, operation: 'update', path: 'orders/ord1', actor: 'admin_mutate_createdAt', expected: 'PERMISSION_DENIED' },
] as const;
