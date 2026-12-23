# StockSense

StockSense is an inventory decision-support platform for independent apparel
boutiques and specialty retailers. It is designed to help retailers decide what to
reorder, how much to purchase, which products deserve priority, how limited budgets
change recommendations, and why a product is recommended.

## Current status

The landing page, Firebase email/password authentication, and Python health endpoint
are implemented. Firestore and Cloud Storage are initialized for the browser, with
starter security rules. Inventory data workflows and file-upload screens are not
implemented yet.

## Technologies

- Python built-in `http.server` module for the backend
- HTML for page structure
- CSS for responsive styling
- Vanilla JavaScript for navigation and interface behavior
- Firebase Authentication, Cloud Firestore, and Cloud Storage
- Firebase Admin SDK for optional server-side Firestore access

No React, TypeScript, Node.js framework, PostgreSQL, Supabase, Bootstrap, or Tailwind
is used.

## Project structure

```text
StockSense/
  frontend/
    index.html
    css/
      style.css
    js/
      main.js
    firebase.js
    firebase.config.js
    assets/
      (reserved for images and icons)
  backend/
    app.py
    firebase_service.py
    requirements.txt
  .env.example
  .gitignore
  firebase.json
  firestore.rules
  storage.rules
  README.md
```

## Start the frontend

From the project root, run:

```powershell
python -m http.server 5500 --directory frontend
```

Then open `http://127.0.0.1:5500` in a browser.

## Start the Python backend

Install its dependencies once:

```powershell
python -m pip install -r backend\requirements.txt
```

From the project root, run:

```powershell
python backend\app.py
```

The backend starts at `http://127.0.0.1:8000`. Check it at:

- `http://127.0.0.1:8000/health`
- `http://127.0.0.1:8000/`

An example health response is:

```json
{
  "status": "ok",
  "service": "StockSense backend",
  "firebase_connected": false
}
```

Stop the backend with `Ctrl+C`.

## Firebase setup

The browser configuration in `frontend/firebase.config.js` contains public Firebase
web-app values for the existing `stocksense-f7bc3` project. Firebase web API keys
identify a project; they are not Admin credentials. If using another project, replace
these values with its web-app configuration.

In the Firebase console:

1. Enable **Email/Password** under Authentication > Sign-in method.
2. Create a Cloud Firestore database and a Cloud Storage bucket.
3. Deploy the included rules from the project root with the Firebase CLI:

   ```powershell
   firebase deploy --only firestore:rules,storage --project stocksense-f7bc3
   ```

The site supports email/password registration and login, sends verification and
password-reset emails, and tracks sign-in state. Firestore and Storage are initialized
but do not yet have inventory or upload workflows. The starter rules allow only a
verified user to access their own `users/{uid}` Firestore document and
`users/{uid}/...` Storage objects; all other paths stay denied until tenant membership
rules are designed.

The Python backend initializes Firebase Admin only when `FIREBASE_PROJECT_ID` or
`GOOGLE_APPLICATION_CREDENTIALS` is set. It uses Application Default Credentials,
including a local service-account file specified by `GOOGLE_APPLICATION_CREDENTIALS`;
the service-account file must remain outside the repository. Production should use
the hosting environment's identity/ADC. Set backend environment variables in the
process environment (the `.env.example` file is a reference, not automatically loaded).
Never put Admin credentials in browser code or commit `.env` or service-account files.

No privileged data API endpoints exist yet. Before adding any, verify each Firebase
ID token on the Python server before using the Admin SDK, because Admin operations
bypass Firestore and Storage security rules.
