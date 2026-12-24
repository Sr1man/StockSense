# StockSense

StockSense is an inventory decision-support platform for independent retailers.

## Technology choices

- HTML, CSS, and vanilla JavaScript
- Firebase Authentication
- Cloud Firestore
- Python built-in `http.server`
- Firebase Admin SDK for Python

Firebase Cloud Storage is not used. StockSense does not require a Storage bucket.
CSV importing is reserved for a future phase. CSV files will be selected locally,
sent to the Python backend, validated and processed there, and approved records
will be saved to Cloud Firestore. Temporary browser uploads will not be stored
in a paid file-storage service.

No React, TypeScript, Node.js framework, PostgreSQL, Supabase, Django, Flask,
Bootstrap, or Tailwind is used.

## Public Firebase configuration

`frontend/firebase.config.js` contains the existing public Firebase Web App
configuration for project `stocksense-f7bc3`.

Browser-safe values include:

- `apiKey`
- `authDomain`
- `projectId`
- `messagingSenderId`
- `appId`
- `measurementId`

These values identify the Firebase project. They are not service-account credentials.
To connect another project, copy its Web App configuration from
**Firebase Console > Project settings > Your apps > Web app** into
`frontend/firebase.config.js`.

Never place a private key or service-account JSON file in browser JavaScript or
commit it to Git.

## Firebase Console setup

1. Open the existing Firebase project or select a replacement project.
2. Under **Authentication > Sign-in method**, enable **Email/Password**.
3. Under **Authentication > Settings > Authorized domains**, add `localhost`
   and the deployment domain if needed.
4. Create a Cloud Firestore database.
5. Deploy the Firestore rules.

Do not create or configure a Firebase Storage bucket for this phase.

## Run the frontend

From the project root:

```powershell
python -m http.server 5500
```

Open `http://127.0.0.1:5500/index.html`.

## Run the Python backend

Install dependencies:

```powershell
python -m pip install -r backend\requirements.txt
```

Start the server:

```powershell
python backend\app.py
```

Check `http://127.0.0.1:8000/health`.

The protected endpoint expects a Firebase ID token:

```text
POST /api/auth/verify
Authorization: Bearer <Firebase ID token>
```

Missing, malformed, expired, or invalid tokens receive HTTP 401. The server never
trusts a user ID supplied by the frontend as proof of identity.

## Python Admin SDK credentials

Keep service-account credentials outside the Git repository. For local development:

```powershell
$env:FIREBASE_PROJECT_ID="stocksense-f7bc3"
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\secure\outside-the-repo\service-account.json"
python backend\app.py
```

Do not commit the JSON file. In hosted environments, use Application Default
Credentials or the platform secret manager instead.

The `.env.example` file is documentation only; the built-in server does not
automatically load `.env`.

## Firestore data structure

- `users/{uid}`: profile, email, display name, business ID, creation date
- `businesses/{businessId}`: name, type, owner, contact email, settings, creation date
- `businesses/{businessId}/members/{uid}`: member role and join date
- `businesses/{businessId}/products/{productId}`
- `businesses/{businessId}/inventory/{itemId}`
- `businesses/{businessId}/sales/{saleId}`
- `businesses/{businessId}/suppliers/{supplierId}`
- `businesses/{businessId}/purchaseOrders/{orderId}`
- `businesses/{businessId}/budgets/{budgetId}`
- `businesses/{businessId}/forecasts/{forecastId}`
- `businesses/{businessId}/purchasingRecommendations/{recommendationId}`

Registration creates the business, owner membership, and user profile in one
Firestore batch. Passwords are never written to Firestore.

## Firestore security rules

Deploy only the Firestore rules:

```powershell
firebase login
firebase use stocksense-f7bc3
firebase deploy --only firestore:rules --project stocksense-f7bc3
```

The rules:

- Require authentication for protected data
- Allow a user to access only their own user profile
- Require business membership for business subcollections
- Prevent normal updates from changing business ownership or creation dates
- Deny unmatched paths by default

For emulator testing:

```powershell
firebase emulators:start --only firestore,auth
```

## Test registration and login

1. Start the frontend.
2. Select **Get started**.
3. Enter first name, last name, business name, business type, email, password,
   and confirm the password.
4. Submit and check for account-created and verification-email feedback.
5. Open the verification email and verify the address.
6. Use **Log in** with the same credentials.
7. Confirm the dashboard shows the user and business profile.
8. Log out and confirm the public page returns.
9. Test password reset through **Forgot your password?**.

When **Other** is selected for business type, enter a custom business type before
submission.

Open **Settings** after login to test account name, email, password, and business
profile updates. Sensitive email and password changes require the current password
for Firebase reauthentication.

## Registration data repair

Registration uses the authenticated Firebase UID as the business document ID:
`businesses/{uid}`. It creates the business first, then writes the user profile and
owner membership atomically. This prevents a retry from creating duplicate
businesses.

If a previous registration created the business but stopped before writing the
remaining profile records, login attempts to repair the missing user profile and
owner membership. Passwords are never written to Firestore.

## Main application dashboard

The authenticated application includes a responsive sidebar, top navigation,
business name, account menu, logout action, and overview page.

The Overview page reads real Firestore counts and totals for the signed-in user's
business. It displays product, inventory, sales, purchase-order, budget, and
recommendation information where those records exist. Empty collections display
empty states rather than sample data.

Inventory, Sales & Analytics, Forecasting, Smart Purchasing, Budget Intelligence,
Suppliers, Reports, and Settings display a "future phase" state. They do not
contain fake functionality.
