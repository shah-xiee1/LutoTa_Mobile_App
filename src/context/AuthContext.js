import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../services/firebase';
import {
  upsertUserProfile,
  subscribeUserProfile,
} from '../services/firestoreService';

const GUEST_STORAGE_KEY = '@lutota_guest_mode';

function mapAuthError(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network connection error. Please check your internet.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Firebase Authentication (Email/Password) is not enabled yet in Firebase Console. Open Authentication → Get Started → Enable Email/Password for lutota-cookbook-app.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    let unsubProfile = () => {};

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      unsubProfile();
      setFirebaseUser(fbUser);

      if (fbUser) {
        setIsGuest(false);
        await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});

        const baseProfile = {
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Home Chef',
          email: fbUser.email || '',
          dormLocation: 'Campus Boarding House',
          dailyBudget: 75,
          defaultCookware: '1 burner',
          mealsCookedCount: 0,
          bio: 'Cooking warm, budget-friendly meals one recipe at a time.',
          avatarUrl: fbUser.photoURL || null,
        };
        setProfile(baseProfile);

        unsubProfile = subscribeUserProfile(
          fbUser.uid,
          (remote) => {
            if (remote) {
              setProfile((prev) => ({ ...baseProfile, ...prev, ...remote }));
            } else {
              // Ensure user document exists on first sign-in
              upsertUserProfile(fbUser.uid, {
                ...baseProfile,
                createdAt: new Date().toISOString(),
              }).catch(() => {});
            }
          },
          () => {}
        );
        setLoading(false);
      } else {
        setProfile(null);
        try {
          const guestFlag = await AsyncStorage.getItem(GUEST_STORAGE_KEY);
          setIsGuest(guestFlag === 'true');
        } catch {
          setIsGuest(false);
        }
        setLoading(false);
      }
    });

    return () => {
      unsubProfile();
      unsubAuth();
    };
  }, []);

  const login = async (email, password) => {
    setAuthError(null);
    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      setIsGuest(false);
      return { success: true, user: cred.user };
    } catch (e) {
      const msg = mapAuthError(e);
      setAuthError(msg);
      return { success: false, error: msg };
    }
  };

  const signup = async ({ name, email, password, dormLocation, dailyBudget }) => {
    setAuthError(null);
    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanName = (name || '').trim() || 'Home Chef';
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);

      await updateFirebaseAuthProfile(cred.user, {
        displayName: cleanName,
      });

      const userDoc = {
        uid: cred.user.uid,
        name: cleanName,
        email: cleanEmail,
        dormLocation: (dormLocation || '').trim() || 'Campus Boarding House',
        dailyBudget: Number(dailyBudget) || 75,
        defaultCookware: '1 burner',
        mealsCookedCount: 0,
        bio: 'Building my personal LutoTa digital cookbook.',
        avatarUrl: null,
        pantry: ['rice', 'egg', 'garlic', 'onion', 'soy_sauce', 'vinegar', 'cooking_oil'],
        createdAt: new Date().toISOString(),
      };

      await upsertUserProfile(cred.user.uid, userDoc);
      setProfile(userDoc);
      setIsGuest(false);
      return { success: true, user: cred.user };
    } catch (e) {
      const msg = mapAuthError(e);
      setAuthError(msg);
      return { success: false, error: msg };
    }
  };

  const resetPassword = async (email) => {
    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      if (!cleanEmail) return { success: false, error: 'Please enter your email first.' };
      await sendPasswordResetEmail(auth, cleanEmail);
      return { success: true };
    } catch (e) {
      return { success: false, error: mapAuthError(e) };
    }
  };

  const logout = async () => {
    await signOut(auth);
    await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});
    setIsGuest(false);
    setProfile(null);
  };

  const continueAsGuest = async () => {
    setIsGuest(true);
    await AsyncStorage.setItem(GUEST_STORAGE_KEY, 'true').catch(() => {});
  };

  const resetGuest = async () => {
    setIsGuest(false);
    await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});
  };

  const updateProfile = async (updates) => {
    if (!firebaseUser) return;
    setProfile((prev) => ({ ...(prev || {}), ...updates }));

    if (updates.name || updates.avatarUrl) {
      await updateFirebaseAuthProfile(firebaseUser, {
        ...(updates.name ? { displayName: updates.name } : {}),
        ...(updates.avatarUrl ? { photoURL: updates.avatarUrl } : {}),
      }).catch(() => {});
    }

    await upsertUserProfile(firebaseUser.uid, updates);
  };

  const recordMealCooked = async () => {
    if (!firebaseUser || !profile) return;
    const nextCount = (Number(profile.mealsCookedCount) || 0) + 1;
    await updateProfile({ mealsCookedCount: nextCount });
  };

  return (
    <AuthContext.Provider
      value={{
        user: profile,
        firebaseUser,
        isAuthenticated: Boolean(firebaseUser),
        isGuest,
        loading,
        authError,
        login,
        signup,
        resetPassword,
        logout,
        continueAsGuest,
        resetGuest,
        updateProfile,
        recordMealCooked,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
