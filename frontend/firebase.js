import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getFirestore,
  serverTimestamp,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase.config.js";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const createAccount = async (email, password, profile) => {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName: profile.displayName });

  const businessRef = doc(collection(db, "businesses"));
  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.set(businessRef, {
    name: profile.businessName,
    type: profile.businessType,
    ownerUserId: credential.user.uid,
    contactEmail: email,
    createdAt: now,
    settings: {
      currency: "USD",
      timezone: "UTC",
    },
  });
  batch.set(doc(db, "users", credential.user.uid), {
    uid: credential.user.uid,
    email,
    displayName: profile.displayName,
    businessId: businessRef.id,
    createdAt: now,
  });
  batch.set(doc(db, "businesses", businessRef.id, "members", credential.user.uid), {
    uid: credential.user.uid,
    email,
    displayName: profile.displayName,
    role: "owner",
    joinedAt: now,
  });

  await batch.commit();
  return credential;
};
export const logIn = (email, password) =>
  signInWithEmailAndPassword(auth, email, password);
export const logOut = () => signOut(auth);
export const resetPassword = (email) => sendPasswordResetEmail(auth, email);
export const sendVerificationEmail = (user) => sendEmailVerification(user);
export const watchAuthState = (instance, callback, onError) =>
  onAuthStateChanged(instance, callback, onError);
export const getUserProfile = async (uid) => {
  const userSnapshot = await getDoc(doc(db, "users", uid));
  return userSnapshot.exists() ? userSnapshot.data() : null;
};
export const getBusinessProfile = async (businessId) => {
  const businessSnapshot = await getDoc(doc(db, "businesses", businessId));
  return businessSnapshot.exists() ? businessSnapshot.data() : null;
};
