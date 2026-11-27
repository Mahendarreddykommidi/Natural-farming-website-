# NatureRoots Firestore Security Specification

## 1. Data Invariants
1. A user document `/users/{userId}` can only be read or modified by its owner (`request.auth.uid == userId`) or an admin, and a non-admin user cannot escalate `role` beyond `'customer'`.
2. A farmer profile `/farmers/{farmerId}` created by a regular user MUST start with `verificationStatus == 'pending'` and `userId == request.auth.uid`; only an admin can transition `verificationStatus` to `'verified'` or `'rejected'`.
3. A product `/products/{productId}` created by a farmer MUST start with `approvalStatus == 'pending'` and `farmerUserId == request.auth.uid`; only an admin can approve products (`approvalStatus == 'approved'`).
4. Subcollections `/users/{userId}/addresses`, `/users/{userId}/cart`, and `/users/{userId}/wishlist` are strictly private to `userId` (and admins).
5. Orders `/orders/{orderId}` contain PII (`shippingAddress`) and can only be read by `resource.data.userId == request.auth.uid` or an admin; customers can only cancel eligible orders (`Order Placed` or `Payment Confirmed`) and cannot forge `paymentStatus: 'paid'` on client updates.
6. Reviews `/reviews/{reviewId}` require `userId == request.auth.uid` on create and integer `rating` between 1 and 5.
7. Categories, coupons, and siteSettings can only be created/modified/deleted by admins.
8. Every `allow list` rule validates `resource.data` or public visibility status without `get()` calls inside list rules.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Role Escalation on Create**: Customer creates `/users/{uid}` with `{ role: "admin" }`.
2. **Self-Role Escalation on Update**: Customer updates `/users/{uid}` changing `{ role: "admin" }`.
3. **Cross-User PII Read**: Authenticated User A attempts `get` on `/users/{userB}`.
4. **Unverified Farmer Self-Approval**: User creates `/farmers/{id}` with `{ verificationStatus: "verified" }`.
5. **Farmer Approving Own Product**: Farmer updates `/products/{id}` changing `approvalStatus` from `'pending'` to `'approved'`.
6. **Shadow Field Injection on Order**: Customer creates `/orders/{id}` with extra ghost field `{ adminVerified: true }`.
7. **Payment Forgery on Order Update**: Customer updates `/orders/{id}` to set `{ paymentStatus: "paid" }` after creation.
8. **Invalid ID Poisoning**: User attempts write to `/users/${'a'.repeat(300)}` or `/products/bad$id`.
9. **Rating Out of Range**: User creates `/reviews/{id}` with `{ rating: 99 }`.
10. **Cross-User Order Scraping**: User A queries `list` on `/orders` without `userId == request.auth.uid`.
11. **Unauthenticated Review Spoof**: Unauthenticated user attempts `create` on `/reviews/{id}`.
12. **Customer Coupon Tampering**: Non-admin user attempts `create` or `update` on `/coupons/HARVEST10`.
