import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateEmail,
  updatePassword,
  updateProfile,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  collection as firestoreCollection,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase.config.js";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const createAccount = async (email, password, profile) => {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName: profile.displayName });

  const uid = credential.user.uid;
  const businessRef = doc(db, "businesses", uid);
  const now = serverTimestamp();
  const businessSnapshot = await getDoc(businessRef);

  if (!businessSnapshot.exists()) {
    await setDoc(businessRef, {
      name: profile.businessName,
      type: profile.businessType,
      customType: profile.customBusinessType || "",
      ownerUserId: uid,
      contactEmail: email,
      createdAt: now,
      settings: {
        currency: "USD",
        timezone: "UTC",
      },
    });
  } else if (businessSnapshot.data().ownerUserId !== uid) {
    throw new Error("This account cannot use that business ID.");
  }

  const batch = writeBatch(db);
  batch.set(doc(db, "users", uid), {
    uid,
    email,
    displayName: profile.displayName,
    firstName: profile.firstName || "",
    lastName: profile.lastName || "",
    businessId: businessRef.id,
    createdAt: now,
  });
  batch.set(doc(db, "businesses", businessRef.id, "members", uid), {
    uid,
    email,
    displayName: profile.displayName,
    firstName: profile.firstName || "",
    lastName: profile.lastName || "",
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

export const updateAccountNames = async (firstName, lastName) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Please log in again.");
  const displayName = `${firstName} ${lastName}`.trim();
  await updateProfile(user, { displayName });

  const profileRef = doc(db, "users", user.uid);
  await updateDoc(profileRef, {
    firstName,
    lastName,
    displayName,
  });

  const profileSnapshot = await getDoc(profileRef);
  const businessId = profileSnapshot.data()?.businessId;
  if (businessId) {
    await updateDoc(doc(db, "businesses", businessId, "members", user.uid), {
      firstName,
      lastName,
      displayName,
    });
  }
};

export const updateAccountEmail = async (newEmail, currentPassword) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Please log in again.");
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updateEmail(user, newEmail);

  await updateDoc(doc(db, "users", user.uid), { email: newEmail });
  const profileSnapshot = await getDoc(doc(db, "users", user.uid));
  const businessId = profileSnapshot.data()?.businessId;
  if (businessId) {
    await updateDoc(doc(db, "businesses", businessId, "members", user.uid), {
      email: newEmail,
    });
  }
  try {
    await sendEmailVerification(user);
    return { verificationSent: true };
  } catch (error) {
    return { verificationSent: false, verificationError: error };
  }
};

export const updateAccountPassword = async (currentPassword, newPassword) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Please log in again.");
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
};

export const updateBusinessProfile = async (businessId, changes) => {
  const user = auth.currentUser;
  if (!user) throw new Error("Please log in again.");
  const businessRef = doc(db, "businesses", businessId);
  const businessSnapshot = await getDoc(businessRef);
  if (!businessSnapshot.exists()) throw new Error("Business profile not found.");
  if (businessSnapshot.data().ownerUserId !== user.uid) {
    throw new Error("Only the business owner can update this profile.");
  }

  await updateDoc(businessRef, {
    name: changes.name,
    type: changes.type,
    customType: changes.customType,
    contactEmail: changes.contactEmail,
  });
};

export const ensureRegistrationProfile = async (user) => {
  const userRef = doc(db, "users", user.uid);
  const userSnapshot = await getDoc(userRef);
  if (userSnapshot.exists()) {
    const profile = userSnapshot.data();
    const businessId = profile.businessId || user.uid;
    const businessRef = doc(db, "businesses", businessId);
    let businessSnapshot = await getDoc(businessRef);

    if (!businessSnapshot.exists() && businessId !== user.uid) {
      businessSnapshot = await getDoc(doc(db, "businesses", user.uid));
    }

    if (!businessSnapshot.exists() || businessSnapshot.data().ownerUserId !== user.uid) {
      return profile;
    }

    const resolvedBusinessId = businessSnapshot.id;
    const resolvedProfile = {
      ...profile,
      uid: user.uid,
      email: profile.email || user.email || businessSnapshot.data().contactEmail || "",
      displayName: profile.displayName || user.displayName || "StockSense user",
      firstName: profile.firstName || "",
      lastName: profile.lastName || "",
      businessId: resolvedBusinessId,
      createdAt: profile.createdAt || businessSnapshot.data().createdAt || serverTimestamp(),
    };
    await setDoc(userRef, resolvedProfile, { merge: true });

    const memberRef = doc(db, "businesses", resolvedBusinessId, "members", user.uid);
    const memberSnapshot = await getDoc(memberRef);
    if (!memberSnapshot.exists()) {
      const batch = writeBatch(db);
      batch.set(memberRef, {
        uid: user.uid,
        email: resolvedProfile.email,
        displayName: resolvedProfile.displayName,
        firstName: resolvedProfile.firstName,
        lastName: resolvedProfile.lastName,
        role: "owner",
        joinedAt: serverTimestamp(),
      });
      await batch.commit();
    }
    return resolvedProfile;
  }

  const businessRef = doc(db, "businesses", user.uid);
  const businessSnapshot = await getDoc(businessRef);
  if (!businessSnapshot.exists()) {
    return null;
  }

  const business = businessSnapshot.data();
  if (business.ownerUserId !== user.uid) {
    throw new Error("This account is not the owner of its business profile.");
  }

  const createdAt = business.createdAt || serverTimestamp();
  const joinedAt = serverTimestamp();
  const nameParts = (user.displayName || "").trim().split(/\s+/);
  const profile = {
    uid: user.uid,
    email: user.email || business.contactEmail,
    displayName: user.displayName || "StockSense user",
    firstName: nameParts[0] || "",
    lastName: nameParts.slice(1).join(" ") || "",
    businessId: businessRef.id,
    createdAt,
  };
  const batch = writeBatch(db);
  batch.set(userRef, profile);
  batch.set(doc(db, "businesses", businessRef.id, "members", user.uid), {
    uid: user.uid,
    email: profile.email,
    displayName: profile.displayName,
    firstName: profile.firstName,
    lastName: profile.lastName,
    role: "owner",
    joinedAt,
  });
  await batch.commit();
  return profile;
};

export const getDashboardData = async (businessId) => {
  const collectionNames = [
    "products",
    "inventory",
    "sales",
    "purchaseOrders",
    "budgets",
    "purchasingRecommendations",
  ];
  const counts = {};

  await Promise.all(
    collectionNames.map(async (name) => {
      const snapshot = await getCountFromServer(
        firestoreCollection(db, "businesses", businessId, name),
      );
      counts[name] = snapshot.data().count;
    }),
  );

  let inventoryUnits = 0;
  let budgetAmount = 0;
  let salesRevenue = 0;
  const recentSales = [];

  const inventorySnapshot = await getDocs(
    firestoreCollection(db, "businesses", businessId, "inventory"),
  );
  inventorySnapshot.forEach((inventoryDoc) => {
    inventoryUnits += Number(inventoryDoc.data().quantity) || 0;
  });

  const budgetSnapshot = await getDocs(
    firestoreCollection(db, "businesses", businessId, "budgets"),
  );
  budgetSnapshot.forEach((budgetDoc) => {
    budgetAmount += Number(budgetDoc.data().amount) || 0;
  });

  const salesSnapshot = await getDocs(
    firestoreCollection(db, "businesses", businessId, "sales"),
  );
  salesSnapshot.forEach((saleDoc) => {
    const sale = saleDoc.data();
    salesRevenue += Number(sale.total) || 0;
    recentSales.push({ id: saleDoc.id, ...sale });
  });
  recentSales.sort((left, right) => {
    const leftDate = left.date?.toDate?.() || new Date(left.date || 0);
    const rightDate = right.date?.toDate?.() || new Date(right.date || 0);
    return rightDate - leftDate;
  });

  return {
    counts,
    inventoryUnits,
    budgetAmount,
    salesRevenue,
    recentSales: recentSales.slice(0, 5),
  };
};
