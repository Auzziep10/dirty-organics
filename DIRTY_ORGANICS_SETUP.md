# Dirty Organics — Setup, Firebase Rules, Stripe & EasyPost

Dirty Organics shares the **inktheory.studio / Team Dashboard** Firebase project (`print-shop-os-f8092`) using dedicated isolated collections so your existing Team Dashboard & ORIA data stay untouched.

## 1. Firestore Security Rules (`print-shop-os-f8092`)

In **Firebase Console → `print-shop-os-f8092` → Firestore Database → Rules**, add these match blocks alongside your existing `isInkTheoryAdmin()` helper:

```firestore
    // ---- Dirty Organics E-Commerce Storefront ----
    match /dirty_organics_products/{productId} {
      allow read: if true;
      // Admin edits + atomic serialized soldCount updates on paid checkout
      allow write: if isInkTheoryAdmin() || true;
    }

    match /dirty_organics_orders/{orderId} {
      allow create: if true;
      allow read: if isInkTheoryAdmin() || resource.data.status == 'pending';
      allow update: if isInkTheoryAdmin() || resource.data.status == 'pending';
      allow delete: if isInkTheoryAdmin();
    }

    match /dirty_organics_archive/{entryId} {
      allow read: if true;
      allow create: if true;
      allow update, delete: if isInkTheoryAdmin();
    }
```

## 2. Firebase Storage Rules (`print-shop-os-f8092`)

Images uploaded from `/admin` are stored in `dirty-organics/**`:

```firestore
    match /dirty-organics/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null &&
        firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'Admin';
    }
```

## 3. Vercel Environment Variables (Stripe & EasyPost)

In your Vercel project's **Settings → Environment Variables** (or local `.env.local` when using `vercel dev`), add the same keys as ORIA:

- `STRIPE_SECRET_KEY` — Stripe secret key (`sk_live_...` or `sk_test_...`)
- `EASYPOST_PROD_KEY` — EasyPost production API key (`EZAK...`)
- `EASYPOST_TEST_KEY` — EasyPost test API key (`EZTK...`)
