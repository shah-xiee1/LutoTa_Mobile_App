import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import {
  subscribeFavorites,
  setFavoriteRemote,
} from '../services/firestoreService';

const GUEST_FAVORITES_KEY = '@lutota_guest_favorites';

const FavoritesContext = createContext();

export const FavoritesProvider = ({ children }) => {
  const { firebaseUser } = useAuth();
  const uid = firebaseUser?.uid || null;
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (uid) {
      const unsub = subscribeFavorites(
        uid,
        (ids) => {
          setFavorites(ids);
          setLoading(false);
        },
        () => {
          setLoading(false);
        }
      );
      return () => unsub();
    }

    let active = true;
    AsyncStorage.getItem(GUEST_FAVORITES_KEY)
      .then((stored) => {
        if (!active) return;
        setFavorites(stored ? JSON.parse(stored) : []);
      })
      .catch(() => {
        if (active) setFavorites([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [uid]);

  const toggleFavorite = useCallback(
    async (recipeId) => {
      if (!recipeId) return;
      const currentlyFav = favorites.includes(recipeId);
      const next = currentlyFav
        ? favorites.filter((id) => id !== recipeId)
        : [recipeId, ...favorites];

      setFavorites(next);

      if (uid) {
        try {
          await setFavoriteRemote(uid, recipeId, !currentlyFav);
        } catch (e) {
          setFavorites(favorites);
          throw e;
        }
      } else {
        await AsyncStorage.setItem(GUEST_FAVORITES_KEY, JSON.stringify(next)).catch(() => {});
      }
    },
    [favorites, uid]
  );

  const isFavorite = useCallback(
    (recipeId) => favorites.includes(recipeId),
    [favorites]
  );

  const clearAllFavorites = useCallback(async () => {
    const previous = [...favorites];
    setFavorites([]);
    if (uid) {
      try {
        await Promise.all(previous.map((id) => setFavoriteRemote(uid, id, false)));
      } catch (e) {
        setFavorites(previous);
        throw e;
      }
    } else {
      await AsyncStorage.removeItem(GUEST_FAVORITES_KEY).catch(() => {});
    }
  }, [favorites, uid]);

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        toggleFavorite,
        isFavorite,
        clearAllFavorites,
        loading,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => useContext(FavoritesContext);
