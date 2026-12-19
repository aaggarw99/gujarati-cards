/**
 * Kem Cho — Firebase Auth (Google Sign-In) & Cloud Firestore Sync
 * Loads Firebase Modular SDK v11 directly via ESM CDN (no build step required).
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import {
  initializeAuth,
  browserLocalPersistence,
  indexedDBLocalPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBKlR2ZlteQDm4z_XoVtEhcd8T4OkEaGks',
  authDomain: 'kem-cho-aaggarw.firebaseapp.com',
  projectId: 'kem-cho-aaggarw',
  storageBucket: 'kem-cho-aaggarw.firebasestorage.app',
  messagingSenderId: '937100504400',
  appId: '1:937100504400:web:5b7fcb46fce92000599055'
};

const app = initializeApp(FIREBASE_CONFIG);
// Prefer localStorage persistence first: iOS Home Screen PWAs often drop or hang IndexedDB auth sessions on relaunch.
const auth = initializeAuth(app, {
  persistence: [browserLocalPersistence, indexedDBLocalPersistence],
  popupRedirectResolver: browserPopupRedirectResolver
});
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

let currentUser = null;
let syncTimer = null;
let listeners = [];

function notify(status, extra = {}) {
  listeners.forEach((fn) => {
    try {
      fn({ user: currentUser, status, ...extra });
    } catch (e) {
      console.warn('Cloud listener error:', e);
    }
  });
}

function mergeStates(localState, cloudState) {
  if (!cloudState || !Array.isArray(cloudState.cards)) {
    return localState;
  }

  // Merge cards by normalized Gujarati key (preserve starred if true on either side)
  const cardMap = new Map();
  const norm = (s) => String(s || '').toLowerCase().replace(/[?.!,—–-]/g, '').replace(/\s+/g, ' ').trim();

  for (const c of cloudState.cards) {
    cardMap.set(norm(c.gujarati), { ...c, starred: Boolean(c.starred) });
  }
  for (const c of localState.cards) {
    const k = norm(c.gujarati);
    if (cardMap.has(k)) {
      const existing = cardMap.get(k);
      existing.starred = Boolean(existing.starred || c.starred);
      if (!existing.pronunciation && c.pronunciation) existing.pronunciation = c.pronunciation;
    } else {
      cardMap.set(k, { ...c, starred: Boolean(c.starred) });
    }
  }

  // Merge progress per card id (keep higher reps or more recent dueAt)
  const mergedProgress = { ...(cloudState.progress || {}) };
  for (const [id, lp] of Object.entries(localState.progress || {})) {
    const cp = mergedProgress[id];
    if (!cp) {
      mergedProgress[id] = lp;
    } else if ((lp.reps || 0) > (cp.reps || 0) || (lp.dueAt || 0) > (cp.dueAt || 0)) {
      mergedProgress[id] = lp;
    }
  }

  // Merge stats
  const ls = localState.stats || {};
  const cs = cloudState.stats || {};
  let mergedStats;
  if ((cs.todayDate || '') > (ls.todayDate || '')) {
    mergedStats = { ...cs, streak: Math.max(cs.streak || 0, ls.streak || 0) };
  } else if ((ls.todayDate || '') > (cs.todayDate || '')) {
    mergedStats = { ...ls, streak: Math.max(cs.streak || 0, ls.streak || 0) };
  } else {
    mergedStats = {
      streak: Math.max(ls.streak || 0, cs.streak || 0),
      lastStudyDate: [ls.lastStudyDate, cs.lastStudyDate].filter(Boolean).sort().pop() || null,
      todayDate: ls.todayDate || cs.todayDate,
      todayXp: Math.max(ls.todayXp || 0, cs.todayXp || 0),
      todayReviewed: Math.max(ls.todayReviewed || 0, cs.todayReviewed || 0),
      todayNewStudied: Math.max(ls.todayNewStudied || 0, cs.todayNewStudied || 0)
    };
  }

  return {
    cards: Array.from(cardMap.values()),
    progress: mergedProgress,
    settings: { ...(cloudState.settings || {}), ...(localState.settings || {}) },
    stats: mergedStats
  };
}

async function pushStateToCloud(stateObj) {
  if (!currentUser) return false;
  notify('syncing');
  try {
    const ref = doc(db, 'users', currentUser.uid);
    await setDoc(ref, {
      cards: stateObj.cards,
      progress: stateObj.progress,
      settings: stateObj.settings,
      stats: stateObj.stats,
      updatedAt: Date.now()
    });
    notify('synced');
    return true;
  } catch (err) {
    console.warn('Cloud push failed:', err);
    notify('error', { error: err.message });
    return false;
  }
}

async function pullAndMerge(localState) {
  if (!currentUser) return null;
  notify('syncing');
  try {
    const ref = doc(db, 'users', currentUser.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const merged = mergeStates(localState, snap.data());
      await pushStateToCloud(merged);
      return merged;
    } else {
      await pushStateToCloud(localState);
      return localState;
    }
  } catch (err) {
    console.warn('Cloud pull failed:', err);
    notify('error', { error: err.message });
    return null;
  }
}

function schedulePush(stateObj) {
  if (!currentUser) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    pushStateToCloud(stateObj);
  }, 600);
}

async function signInWithGoogle() {
  try {
    const result = await signInWithPopup(auth, provider);
    return { ok: true, user: result.user };
  } catch (err) {
    if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
      return { ok: false, cancelled: true };
    }
    return { ok: false, error: err.message || 'Sign-in failed' };
  }
}

async function signOutUser() {
  await signOut(auth);
}

onAuthStateChanged(auth, (user) => {
  currentUser = user || null;
  notify(user ? 'signed-in' : 'signed-out');
});

window.KemChoCloud = {
  signInWithGoogle,
  signOutUser,
  pullAndMerge,
  pushStateToCloud,
  schedulePush,
  getUser: () => currentUser,
  onStatusChange: (fn) => {
    listeners.push(fn);
    fn({ user: currentUser, status: currentUser ? 'signed-in' : 'signed-out' });
  }
};
