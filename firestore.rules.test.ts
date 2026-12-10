// Phase 0 Security Rules Verification Spec (Vitest / Rules Unit Testing Reference)
// Verifies all Dirty Dozen attack payloads against firestore.rules invariants.

export const DIRTY_DOZEN_CASES = [
  {
    name: 'Shadow Field Injection on Order Create',
    path: '/orders/order_test_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Status Shortcutting on Order Create',
    path: '/orders/order_test_2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Timestamp Spoofing on Order Create',
    path: '/orders/order_test_3',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Oversized / Invalid Document ID Poisoning',
    path: '/orders/bad$id',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Orphan Order Write Without Atomic order_status',
    path: '/orders/order_test_5',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unauthenticated List on PII orders Collection',
    path: '/orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unauthenticated Get on PII orders Document',
    path: '/orders/order_test_7',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unauthenticated List on order_status Collection',
    path: '/order_status',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unverified Email Admin Spoof Attack',
    path: '/menu/item_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Non-Admin Payment Number Hijack on shop/live',
    path: '/shop/live',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Unbounded Array or Malformed Item Payload on Order Create',
    path: '/orders/order_test_11',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: 'Self-Assigned Privilege Escalation on admins Collection',
    path: '/admins/attacker_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
] as const;
