# Watercan Delivery App

A shared Expo React Native app for water can delivery with Firebase Authentication and Firestore.

## Features
- Customer and owner login/signup
- Role-based navigation
- Customer order creation and tracking
- Owner order management and status updates
- Firebase Authentication + Firestore backend

## Setup
1. Install dependencies:
   ```bash
   cd watercan-app
   npm install
   ```
2. Replace `src/firebaseConfig.ts` with your Firebase project credentials.
3. Run the app:
   ```bash
   npm run web
   ```
   or
   ```bash
   npm start
   ```

## Firebase setup
- Enable Email/Password authentication in Firebase Authentication.
- Create Firestore database in production or test mode.
- Add these rules to Firestore:
  - `watercan-app/firebase.rules`

## Notes
- This starter app uses a shared codebase for web and mobile via Expo.
- The current implementation assigns new orders to the first available owner in Firestore and lets owners manage all orders.
- You can access the `Profile` screen from the home page after signing in.
