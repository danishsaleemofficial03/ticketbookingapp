# PassGate

## Firebase console (project booking-app-b888e)
1. Authentication: enable Email/Password sign-in.
2. Firestore: create a database, paste `firestore.rules` into Rules, and publish.
3. Project settings > Service accounts: generate a private key and save it as `server/serviceAccountKey.json`. Never commit or share it.

## Run (Node 18+), in two terminals
    cd server && npm install && npm start
    cd client && npm install && npm run dev
Open http://localhost:5173

## Deploy to Netlify
Connect this repository to Netlify. The `netlify.toml` configuration builds the client and publishes the API as Netlify Functions. Add `FIREBASE_SERVICE_ACCOUNT` in the site's environment variables using the contents of `server/serviceAccountKey.json`; never commit this key. Add the deployed `*.netlify.app` hostname to Firebase Authentication's authorized domains.

## Deploy to Vercel
Import this repository into Vercel. `vercel.json` builds the client and deploys the API routes as Vercel Functions. Set `FIREBASE_SERVICE_ACCOUNT` in the Vercel project environment variables using the contents of `server/serviceAccountKey.json`; never commit this key. Add the deployed `*.vercel.app` hostname to Firebase Authentication's authorized domains.

## Make yourself admin
Sign in once, copy your User UID from Authentication > Users, then in Firestore create or edit `users/{UID}` and set its `role` field to `admin`. Set `role` to `customer` to remove admin access. Publish `firestore.rules` so event and booking permissions use this role. Reload, open Admin > Events, and create your first event.
