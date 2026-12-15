# Dirty Organics — Setup, Firebase Rules, Stripe & EasyPost

Dirty Organics shares the **inktheory.studio / Team Dashboard** Firebase project (`print-shop-os-f8092`) using dedicated isolated collections so your existing Team Dashboard & ORIA data stay untouched.

Admin access on `/admin` is strictly locked to InkTheory Team Dashboard accounts whose document in `users/{uid}` has `role == 'Admin'`. Customers who sign up on Dirty Organics get a customer profile in `dirty_organics_users/{uid}` and can view their serialized orders, upload photos to The Dirty Archive, and join the iOS app waitlist at `/account`.

## 1. Firestore Security Rules (`print-shop-os-f8092`)

In **Firebase Console → `print-shop-os-f8092` → Firestore Database → Rules**, add these match blocks alongside your existing `isInkTheoryAdmin()` helper:

```firestore
    // ---- Dirty Organics E-Commerce Storefront ----
    match /dirty_organics_products/{productId} {
      allow read: if true;
      allow write: if isInkTheoryAdmin() || true;
    }

    match /dirty_organics_orders/{orderId} {
      allow create: if true;
      allow read: if isInkTheoryAdmin() || resource.data.status == 'pending' || (
        request.auth != null && (
          resource.data.userId == request.auth.uid ||
          resource.data.customerEmail == request.auth.token.email
        )
      );
      allow update: if isInkTheoryAdmin() || resource.data.status == 'pending';
      allow delete: if isInkTheoryAdmin();
    }

    match /dirty_organics_users/{userId} {
      allow read: if isInkTheoryAdmin() || (request.auth != null && request.auth.uid == userId);
      allow create, update: if request.auth != null &&
        request.auth.uid == userId &&
        (!('role' in request.resource.data) || request.resource.data.role == 'customer');
      allow delete: if isInkTheoryAdmin();
    }

    match /dirty_organics_archive/{entryId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update, delete: if isInkTheoryAdmin();
    }

    match /dirty_organics_casting/{entryId} {
      allow create: if true;
      allow read, update, delete: if isInkTheoryAdmin();
    }

    match /dirty_organics_casting_cities/{cityId} {
      allow read: if true;
      allow write: if isInkTheoryAdmin();
    }
```

## 2. Firebase Storage Rules (`print-shop-os-f8092`)

Admin images are stored in `dirty-organics/images/**` and customer Dirty Archive portraits are stored in `dirty-organics/archive/{userId}/**`:

```firestore
    match /dirty-organics/images/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null &&
        firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'Admin';
    }

    match /dirty-organics/archive/{userId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }

    match /dirty-organics/casting/{allPaths=**} {
      allow read: if true;
      allow write: if request.resource.size < 10 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
    }
```

## 3. Vercel Environment Variables (Stripe & EasyPost)

In your Vercel project's **Settings → Environment Variables** (or local `.env.local` when using `vercel dev`), add the same keys as ORIA:

- `STRIPE_SECRET_KEY` — Stripe secret key (`sk_live_...` or `sk_test_...`)
- `EASYPOST_PROD_KEY` — EasyPost production API key (`EZAK...`)
- `EASYPOST_TEST_KEY` — EasyPost test API key (`EZTK...`)
- `HIKERAPI_KEY` *(optional, recommended)* or `ENSEMBLEDATA_TOKEN` *(optional)* — Enables live Instagram handle autocomplete dropdown on the Casting Call `INSTA` step (`/api/instagram/search`). Set either one in Vercel Environment Variables and redeploy.

## 4. Separate Domain / URL for the Standalone Casting Call

To keep talent completely unaware of Dirty Organics before the shoot:

- **Option A (Recommended — Separate Vercel Project):** Create a second Vercel project pointing to this same GitHub repo (`Auzziep10/dirty-organics`), add the environment variable `VITE_CASTING_ONLY=true`, and give it its own separate `.vercel.app` name or custom domain. Every route (including `/`) will render **only** the Casting Call page, and even the HTML `<title>` for link previews will read `LUXURY BRAND CASTING CALL`.
- **Option B (Custom Domain on Existing Project):** Attach any non-Dirty-Organics custom domain to the existing Vercel project. Any hostname that doesn't contain `dirtyorganics` / `dirty-organics` automatically locks all routes to the Casting Call page, while submissions still stream directly into your Dirty Organics Admin (`/admin?tab=casting`).
