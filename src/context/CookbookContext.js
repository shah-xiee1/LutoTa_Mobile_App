import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { RECIPES as CURATED_FALLBACK } from '../data/recipes';
import { normalizeRecipe, buildShoppingItemsFromRecipe } from '../utils/recipeUtils';
import {
  subscribeRecipes,
  seedCuratedRecipesIfNeeded,
  createPersonalRecipe,
  updatePersonalRecipe,
  deletePersonalRecipe,
  subscribeCollections,
  createCollectionRemote,
  toggleRecipeInCollectionRemote,
  deleteCollectionRemote,
  subscribeShoppingList,
  addShoppingItemsRemote,
  toggleShoppingItemRemote,
  removeShoppingItemRemote,
  clearPurchasedShoppingRemote,
  subscribeMealPlans,
  assignMealPlanRemote,
  removeMealPlanRemote,
  subscribeRecentlyViewed,
  recordRecentlyViewedRemote,
  upsertUserProfile,
} from '../services/firestoreService';

const GUEST_PANTRY_KEY = '@lutota_user_pantry';
const GUEST_RECENT_KEY = '@lutota_recent_recipes';
const DEFAULT_PANTRY = [
  'rice',
  'egg',
  'garlic',
  'onion',
  'soy_sauce',
  'vinegar',
  'chicken',
  'cabbage',
  'cooking_oil',
];

const CookbookContext = createContext();

export const CookbookProvider = ({ children }) => {
  const { firebaseUser, user, updateProfile } = useAuth();
  const uid = firebaseUser?.uid || null;

  const [recipes, setRecipes] = useState(() =>
    CURATED_FALLBACK.map((r) => normalizeRecipe(r, r.id))
  );
  const [recipesLoading, setRecipesLoading] = useState(true);
  const [syncError, setSyncError] = useState(null);

  const [remoteCollections, setRemoteCollections] = useState([]);
  const [remoteShoppingList, setRemoteShoppingList] = useState([]);
  const [remoteMealPlans, setRemoteMealPlans] = useState([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState([]);
  const [guestPantry, setGuestPantry] = useState(DEFAULT_PANTRY);

  // Real-time recipes subscription (Firestore public + user's private recipes)
  useEffect(() => {
    const curatedMap = new Map(
      CURATED_FALLBACK.map((r) => [r.id, normalizeRecipe(r, r.id)])
    );

    if (uid) {
      seedCuratedRecipesIfNeeded();
    }
    const unsub = subscribeRecipes(
      uid,
      (remoteRecipes) => {
        if (remoteRecipes && remoteRecipes.length > 0) {
          const merged = [];
          const seen = new Set();

          for (const remote of remoteRecipes) {
            if (remote.isCurated) {
              const verified = curatedMap.get(remote.id);
              if (verified) {
                merged.push({
                  ...verified,
                  ratingAvg: remote.ratingAvg || verified.ratingAvg,
                  ratingCount: remote.ratingCount || verified.ratingCount,
                });
                seen.add(remote.id);
              }
            } else {
              merged.push(remote);
              seen.add(remote.id);
            }
          }

          for (const [id, verified] of curatedMap.entries()) {
            if (!seen.has(id)) {
              merged.push(verified);
            }
          }

          merged.sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setRecipes(merged);
        } else {
          setRecipes(Array.from(curatedMap.values()));
        }
        setSyncError(null);
        setRecipesLoading(false);
      },
      (err) => {
        setSyncError(err?.message || 'Unable to sync recipes from Firestore.');
        setRecipesLoading(false);
      }
    );
    return () => unsub();
  }, [uid]);

  // Real-time user-scoped collections, shopping list, meal plans, recently viewed
  useEffect(() => {
    if (!uid) {
      AsyncStorage.getItem(GUEST_PANTRY_KEY)
        .then((s) => {
          if (s) {
            const parsed = JSON.parse(s);
            if (Array.isArray(parsed)) setGuestPantry(parsed);
          }
        })
        .catch(() => {});

      AsyncStorage.getItem(GUEST_RECENT_KEY)
        .then((s) => {
          if (s) setRecentlyViewedIds(JSON.parse(s));
        })
        .catch(() => {});

      return;
    }

    const unsubCols = subscribeCollections(uid, setRemoteCollections);
    const unsubShop = subscribeShoppingList(uid, setRemoteShoppingList);
    const unsubPlans = subscribeMealPlans(uid, setRemoteMealPlans);
    const unsubRecent = subscribeRecentlyViewed(uid, setRecentlyViewedIds);

    return () => {
      unsubCols();
      unsubShop();
      unsubPlans();
      unsubRecent();
    };
  }, [uid]);

  const collections = useMemo(() => (uid ? remoteCollections : []), [uid, remoteCollections]);
  const shoppingList = useMemo(() => (uid ? remoteShoppingList : []), [uid, remoteShoppingList]);
  const mealPlans = useMemo(() => (uid ? remoteMealPlans : []), [uid, remoteMealPlans]);
  const userPantry = useMemo(
    () => (uid && Array.isArray(user?.pantry) ? user.pantry : guestPantry),
    [uid, user, guestPantry]
  );

  const updatePantry = useCallback(
    async (nextPantry) => {
      if (uid) {
        updateProfile?.({ pantry: nextPantry }).catch(() => {});
        await upsertUserProfile(uid, { pantry: nextPantry }).catch(() => {});
      } else {
        setGuestPantry(nextPantry);
        await AsyncStorage.setItem(GUEST_PANTRY_KEY, JSON.stringify(nextPantry)).catch(() => {});
      }
    },
    [uid, updateProfile]
  );

  const trackRecentlyViewed = useCallback(
    async (recipeId) => {
      if (!recipeId) return;
      if (!uid) {
        setRecentlyViewedIds((prev) => {
          const next = [recipeId, ...prev.filter((id) => id !== recipeId)].slice(0, 12);
          AsyncStorage.setItem(GUEST_RECENT_KEY, JSON.stringify(next)).catch(() => {});
          return next;
        });
      } else {
        recordRecentlyViewedRemote(uid, recipeId).catch(() => {});
      }
    },
    [uid]
  );

  const addPersonalRecipe = useCallback(
    async (recipeInput) => {
      return createPersonalRecipe(uid, user?.name || 'Home Chef', recipeInput);
    },
    [uid, user?.name]
  );

  const editPersonalRecipe = useCallback(async (recipeId, recipeInput) => {
    return updatePersonalRecipe(recipeId, recipeInput);
  }, []);

  const removePersonalRecipe = useCallback(async (recipeId) => {
    return deletePersonalRecipe(recipeId);
  }, []);

  const createCollection = useCallback(
    async (name, description) => {
      return createCollectionRemote(uid, name, description);
    },
    [uid]
  );

  const toggleRecipeInCollection = useCallback(
    async (collectionId, recipeId) => {
      const col = collections.find((c) => c.id === collectionId);
      if (!col) return;
      return toggleRecipeInCollectionRemote(uid, collectionId, recipeId, col.recipeIds);
    },
    [uid, collections]
  );

  const deleteCollection = useCallback(
    async (collectionId) => deleteCollectionRemote(uid, collectionId),
    [uid]
  );

  const addItemsToShoppingList = useCallback(
    async (items) => addShoppingItemsRemote(uid, items, shoppingList),
    [uid, shoppingList]
  );

  const addRecipeToShoppingList = useCallback(
    async (recipe, servings) => {
      const items = buildShoppingItemsFromRecipe(recipe, servings);
      return addShoppingItemsRemote(uid, items, shoppingList);
    },
    [uid, shoppingList]
  );

  const addCustomShoppingItem = useCallback(
    async ({ name, quantity, estCost }) => {
      const cleanName = (name || '').trim();
      if (!cleanName) throw new Error('Item name is required.');
      return addShoppingItemsRemote(
        uid,
        [
          {
            key: `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_custom`,
            name: cleanName,
            amount: null,
            unit: '',
            quantity: (quantity || '').trim() || '1 pc',
            estCost: Number(estCost) || 0,
            recipeTitle: 'Custom Item',
            purchased: false,
          },
        ],
        shoppingList
      );
    },
    [uid, shoppingList]
  );

  const toggleShoppingItem = useCallback(
    async (itemId, purchased) => toggleShoppingItemRemote(uid, itemId, purchased),
    [uid]
  );

  const removeShoppingItem = useCallback(
    async (itemId) => removeShoppingItemRemote(uid, itemId),
    [uid]
  );

  const clearPurchasedShopping = useCallback(
    async () => clearPurchasedShoppingRemote(uid, shoppingList),
    [uid, shoppingList]
  );

  const assignMealPlan = useCallback(
    async (dayKey, slotKey, recipe) => assignMealPlanRemote(uid, dayKey, slotKey, recipe),
    [uid]
  );

  const removeMealPlan = useCallback(
    async (planId) => removeMealPlanRemote(uid, planId),
    [uid]
  );

  const generateShoppingListFromMealPlan = useCallback(async () => {
    if (!uid) throw new Error('Please sign in to generate a saved shopping list.');
    if (mealPlans.length === 0) throw new Error('Add at least one meal to your weekly planner first.');

    const recipeMap = new Map(recipes.map((r) => [r.id, r]));
    const combinedItems = [];
    for (const plan of mealPlans) {
      const rec = recipeMap.get(plan.recipeId);
      if (rec) {
        combinedItems.push(...buildShoppingItemsFromRecipe(rec, plan.servings || rec.servings));
      }
    }
    if (combinedItems.length === 0) {
      throw new Error('Could not find ingredients for the planned meals.');
    }
    await addShoppingItemsRemote(uid, combinedItems, shoppingList);
    return combinedItems.length;
  }, [uid, mealPlans, recipes, shoppingList]);

  const personalRecipes = useMemo(
    () => (uid ? recipes.filter((r) => r.authorId === uid) : []),
    [recipes, uid]
  );

  const recentlyViewedRecipes = useMemo(() => {
    const map = new Map(recipes.map((r) => [r.id, r]));
    return recentlyViewedIds.map((id) => map.get(id)).filter(Boolean);
  }, [recipes, recentlyViewedIds]);

  return (
    <CookbookContext.Provider
      value={{
        recipes,
        personalRecipes,
        recipesLoading,
        syncError,
        collections,
        shoppingList,
        mealPlans,
        recentlyViewedRecipes,
        userPantry,
        updatePantry,
        trackRecentlyViewed,
        addPersonalRecipe,
        editPersonalRecipe,
        removePersonalRecipe,
        createCollection,
        toggleRecipeInCollection,
        deleteCollection,
        addItemsToShoppingList,
        addRecipeToShoppingList,
        addCustomShoppingItem,
        toggleShoppingItem,
        removeShoppingItem,
        clearPurchasedShopping,
        assignMealPlan,
        removeMealPlan,
        generateShoppingListFromMealPlan,
      }}
    >
      {children}
    </CookbookContext.Provider>
  );
};

export const useCookbook = () => useContext(CookbookContext);
