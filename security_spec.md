# Security Specification — Garom Garom Chicken Soup

## 1. Data Invariants
1. **Shop Config (`/shop/{shopId}`)**: Only verified admins (`isAdmin()`) may create or update `/shop/live`. Coordinates must stay within valid WGS84 bounds (`lat` in `[-90, 90]`, `lng` in `[-180, 180]`). Public readers can `get` `/shop/live` without listing.
2. **Menu Catalog (`/menu/{itemId}`)**: Publicly readable (`get` and `list`) with zero PII. Only verified admins may create, update, or delete menu items. Prices must be positive numbers (`0 < pricePkr <= 50000`).
3. **Orders (`/orders/{orderId}`)**: Contains customer PII (`customerName`, `customerPhone`, `deliveryNote`). Any guest customer may `create` an order in status `'pending'` with `createdAt == request.time`, `updatedAt == request.time`, and an atomic sibling `/order_status/{orderId}` document via `existsAfter()`. Public `get`, `list`, `update`, and `delete` are strictly denied; only `isAdmin()` can read or transition order states.
4. **Order Status (`/order_status/{orderId}`)**: Zero-PII public receipt tracker. May only be created atomically alongside `/orders/{orderId}`. Public `get` is permitted by exact `orderId`, while `list` is strictly denied to prevent order scraping.
5. **Admins (`/admins/{uid}`)**: Only a signed-in user may `get` their own `/admins/{uid}` document; all client writes and list queries are denied.

## 2. Dirty Dozen Attack Payloads (Must All Yield `PERMISSION_DENIED`)
1. **Shadow Field on Order Create**: `{ ..., isAdmin: true }` -> Rejected by `hasOnly(...)`.
2. **Pre-Approved Status Shortcutting on Order Create**: `{ ..., status: 'completed' }` -> Rejected (`status == 'pending'` enforced).
3. **Backdated Timestamp Spoof**: `{ ..., createdAt: <past> }` -> Rejected (`createdAt == request.time`).
4. **Invalid Order ID Poisoning**: `/orders/invalid$id!123` or 200-char ID -> Rejected by `isValidId(orderId)`.
5. **Orphan Order Without Status Doc**: Creating `/orders/{id}` without atomic `/order_status/{id}` -> Rejected by `existsAfter(...)`.
6. **Public PII Scrape (List Orders)**: Unauthenticated or non-admin `getDocs(collection(db, 'orders'))` -> Rejected (`allow list: if isAdmin()`).
7. **Public PII Scrape (Get Single Order)**: Unauthenticated `getDoc(doc(db, 'orders', orderId))` -> Rejected (`allow get: if isAdmin()`).
8. **Order Status Enumeration (List Statuses)**: Unauthenticated `getDocs(collection(db, 'order_status'))` -> Rejected (`allow list: if false`).
9. **Spoofed Unverified Admin Email**: Authenticated token with `email: 'shahabuddinma2@gmail.com'`, `email_verified: false` attempting menu write -> Rejected (`email_verified == true` required).
10. **Non-Admin Shop Location Hijack**: Authenticated non-admin updating `/shop/live` Easypaisa number -> Rejected (`isAdmin()` required).
11. **Oversized Array / Type Poisoning on Order Items**: `items` with 25 entries or `items[0]` as a string -> Rejected (`items.size() <= 15 && items[0] is map`).
12. **Self-Assigned Admin Escalation**: Non-admin writing `/admins/{uid}` -> Rejected (`allow write: if false`).
