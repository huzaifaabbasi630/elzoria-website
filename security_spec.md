# ELZORIA Security Specification (Phase 0)

## 1. Data Invariants
1. **Catalog Integrity (`products`, `categories`, `settings`)**: Only verified administrators (`isAdmin()`) may create, update, or delete products, categories, or store settings. Visitors have read-only access.
2. **PII Isolation (`orders`)**: Customer orders contain PII (`fullName`, `phone`, `city`, `address`). Visitors may only submit a new order with `status == 'Pending'` and server timestamps (`request.time`). Visitors cannot read, list, update, or delete any orders; only verified admins (`isAdmin()`) may read, update status, or delete orders.
3. **Admin Registry (`admins`)**: Clients can never self-assign admin privileges via `admins/{uid}` writes.
4. **Payload Boundaries**: All document IDs match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), all strings enforce explicit `.size()` limits, all numbers enforce realistic bounds, and all creates/updates enforce strict `keys().hasAll(...)` / `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)` checks.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated `create` on `/products/p1` -> Rejected (`!isAdmin()`).
2. Unauthenticated `update` on `/settings/store` -> Rejected (`!isAdmin()`).
3. Signed-in non-admin `delete` on `/products/p1` -> Rejected (`!isAdmin()`).
4. Unverified admin email token (`email: 'usaid027@gmail.com', email_verified: false`) writing to `/products/p1` -> Rejected (`email_verified == true` required).
5. Non-admin `get` on `/orders/ord1` -> Rejected (`!isAdmin()`, PII protected).
6. Non-admin `list` on `/orders` -> Rejected (`!isAdmin()`, PII protected).
7. Customer `create` on `/orders/ord1` setting `status: 'Delivered'` -> Rejected (`status == 'Pending'` required).
8. Customer `create` on `/orders/ord1` injecting shadow field `isAdmin: true` -> Rejected (`keys().hasOnly(...)` blocks extra fields).
9. Customer `create` on `/orders/ord1` with forged `createdAt` timestamp != `request.time` -> Rejected.
10. Customer `create` on `/orders/bad..id/../../x` or 200-char ID -> Rejected (`isValidId()`).
11. Non-admin `create` on `/admins/myUid` to escalate privilege -> Rejected (`allow write: if false`).
12. Admin `update` on `/orders/ord1` mutating immutable `createdAt` or omitting `updatedAt == request.time` -> Rejected.
