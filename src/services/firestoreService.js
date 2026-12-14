import {
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { normalizeRecipe, formatAmount } from '../utils/recipeUtils';
import { RECIPES as CURATED_RECIPES } from '../data/recipes';

function toIsoString(ts) {
  if (!ts) return new Date().toISOString();
  if (typeof ts === 'string') return ts;
  if (typeof ts.toDate === 'function') return ts.toDate().toISOString();
  return new Date().toISOString();
}

let curatedSeedPromise = null;

/**
 * Seeds or upgrades curated LutoTa Filipino recipes into Firestore (idempotent, no duplicates).
 */
export async function seedCuratedRecipesIfNeeded() {
  if (curatedSeedPromise) return curatedSeedPromise;
  curatedSeedPromise = (async () => {
    try {
      const existingSnap = await getDocs(
        query(
          collection(db, 'recipes'),
          where('isPublic', '==', true),
          where('isCurated', '==', true),
          limit(60)
        )
      );
      const existingById = new Map(existingSnap.docs.map((d) => [d.id, d.data()]));
      const toSync = CURATED_RECIPES.filter((r) => {
        const cur = existingById.get(r.id);
        return !cur || cur.curatedVersion !== 3;
      });
      if (toSync.length === 0) return;

      const batch = writeBatch(db);
      for (const raw of toSync) {
        const normalized = normalizeRecipe(
          {
            ...raw,
            isCurated: true,
            isPublic: true,
            authorId: 'lutota-official',
            curatedVersion: 3,
          },
          raw.id
        );
        batch.set(doc(db, 'recipes', normalized.id), {
          ...normalized,
          curatedVersion: 3,
        });
      }
      await batch.commit();
    } catch (_e) {
      // Non-fatal if offline or guest
    } finally {
      curatedSeedPromise = null;
    }
  })();
  return curatedSeedPromise;
}

// ============================================================================
// USER PROFILE & PREFERENCES (users/{uid})
// ============================================================================

export async function upsertUserProfile(uid, profileData) {
  if (!uid) return;
  const userRef = doc(db, 'users', uid);
  await setDoc(
    userRef,
    {
      ...profileData,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function fetchUserProfile(uid) {
  if (!uid) return null;
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  return snap.exists() ? { uid, ...snap.data() } : null;
}

export function subscribeUserProfile(uid, callback, onError) {
  if (!uid) return () => {};
  const userRef = doc(db, 'users', uid);
  return onSnapshot(
    userRef,
    (snap) => {
      callback(snap.exists() ? { uid, ...snap.data() } : null);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

// ============================================================================
// RECIPES CRUD & REAL-TIME SUBSCRIPTION (recipes/{recipeId})
// ============================================================================

export function subscribeRecipes(uid, callback, onError) {
  const recipesCol = collection(db, 'recipes');
  const publicQuery = query(recipesCol, where('isPublic', '==', true), limit(100));

  let publicList = [];
  let privateList = [];

  const emitMerged = () => {
    const mergedMap = new Map();
    for (const r of publicList) mergedMap.set(r.id, r);
    for (const r of privateList) mergedMap.set(r.id, r);
    const merged = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    callback(merged);
  };

  const unsubPublic = onSnapshot(
    publicQuery,
    (snapshot) => {
      publicList = snapshot.docs.map((d) =>
        normalizeRecipe({ ...d.data(), createdAt: toIsoString(d.data().createdAt) }, d.id)
      );
      emitMerged();
    },
    (err) => {
      if (onError) onError(err);
    }
  );

  let unsubPrivate = () => {};
  if (uid) {
    const privateQuery = query(recipesCol, where('authorId', '==', uid), limit(100));
    unsubPrivate = onSnapshot(
      privateQuery,
      (snapshot) => {
        privateList = snapshot.docs.map((d) =>
          normalizeRecipe({ ...d.data(), createdAt: toIsoString(d.data().createdAt) }, d.id)
        );
        emitMerged();
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  }

  return () => {
    unsubPublic();
    unsubPrivate();
  };
}

export async function createPersonalRecipe(uid, authorName, recipeInput) {
  if (!uid) throw new Error('Please sign in to create a personal recipe.');
  const cleanTitle = (recipeInput.title || '').trim();
  if (!cleanTitle) throw new Error('Recipe title is required.');

  const docRef = doc(collection(db, 'recipes'));
  const payload = normalizeRecipe(
    {
      ...recipeInput,
      id: docRef.id,
      title: cleanTitle,
      authorId: uid,
      authorName: authorName || 'Home Chef',
      isCurated: false,
      isPublic: Boolean(recipeInput.isPublic),
      popularityScore: 10,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: new Date().toISOString(),
    },
    docRef.id
  );

  await setDoc(docRef, {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return payload;
}

export async function updatePersonalRecipe(recipeId, recipeInput) {
  if (!recipeId) throw new Error('Recipe ID is missing.');
  const recipeRef = doc(db, 'recipes', recipeId);
  const normalized = normalizeRecipe(recipeInput, recipeId);
  const { id, createdAt, authorId, ...updatable } = normalized;

  await updateDoc(recipeRef, {
    ...updatable,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePersonalRecipe(recipeId) {
  if (!recipeId) return;
  await deleteDoc(doc(db, 'recipes', recipeId));
}

// ============================================================================
// RECIPE REVIEWS & RATINGS (recipes/{recipeId}/reviews/{reviewId})
// ============================================================================

export function subscribeRecipeReviews(recipeId, callback) {
  if (!recipeId) return () => {};
  const reviewsRef = collection(db, 'recipes', recipeId, 'reviews');
  const q = query(reviewsRef, orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        createdAt: toIsoString(d.data().createdAt),
      }));
      callback(items);
    },
    () => callback([])
  );
}

export async function submitRecipeReview(recipeId, user, rating, comment) {
  if (!user?.uid) throw new Error('Sign in to leave a review.');
  const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const reviewRef = doc(db, 'recipes', recipeId, 'reviews', user.uid);

  await setDoc(reviewRef, {
    userId: user.uid,
    userName: user.name || 'Cookbook Member',
    rating: numericRating,
    comment: (comment || '').trim(),
    createdAt: serverTimestamp(),
  });

  // Update recipe aggregate rating if user owns recipe or is allowed; ignore if curated rule forbids non-author update
  try {
    const snap = await getDocs(collection(db, 'recipes', recipeId, 'reviews'));
    let total = 0;
    snap.forEach((d) => {
      total += Number(d.data().rating) || 0;
    });
    const count = snap.size || 1;
    const avg = Number((total / count).toFixed(1));
    await updateDoc(doc(db, 'recipes', recipeId), {
      ratingAvg: avg,
      ratingCount: count,
    });
  } catch (_e) {
    // Non-fatal: curated recipes disallow non-author writes on parent doc; reviews subcollection still persists cleanly
  }
}

// ============================================================================
// FAVORITES (users/{uid}/favorites/{recipeId})
// ============================================================================

export function subscribeFavorites(uid, callback, onError) {
  if (!uid) return () => {};
  const favCol = collection(db, 'users', uid, 'favorites');
  return onSnapshot(
    favCol,
    (snap) => {
      const ids = snap.docs.map((d) => d.id);
      callback(ids);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function setFavoriteRemote(uid, recipeId, shouldFavorite) {
  if (!uid || !recipeId) return;
  const favRef = doc(db, 'users', uid, 'favorites', recipeId);
  if (shouldFavorite) {
    await setDoc(favRef, {
      recipeId,
      savedAt: serverTimestamp(),
    });
  } else {
    await deleteDoc(favRef);
  }
}

// ============================================================================
// PERSONAL COLLECTIONS (users/{uid}/collections/{collectionId})
// ============================================================================

export function subscribeCollections(uid, callback) {
  if (!uid) return () => {};
  const colRef = query(collection(db, 'users', uid, 'collections'), orderBy('createdAt', 'asc'));
  return onSnapshot(
    colRef,
    (snap) => {
      callback(
        snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          recipeIds: Array.isArray(d.data().recipeIds) ? d.data().recipeIds : [],
        }))
      );
    },
    () => callback([])
  );
}

export async function createCollectionRemote(uid, name, description = '') {
  if (!uid) throw new Error('Sign in to create collections.');
  const clean = name.trim();
  if (!clean) throw new Error('Collection name is required.');
  const docRef = await addDoc(collection(db, 'users', uid, 'collections'), {
    name: clean,
    description: description.trim(),
    recipeIds: [],
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function toggleRecipeInCollectionRemote(uid, collectionId, recipeId, currentIds = []) {
  if (!uid || !collectionId || !recipeId) return;
  const exists = currentIds.includes(recipeId);
  const nextIds = exists
    ? currentIds.filter((id) => id !== recipeId)
    : [...currentIds, recipeId];
  await updateDoc(doc(db, 'users', uid, 'collections', collectionId), {
    recipeIds: nextIds,
  });
}

export async function deleteCollectionRemote(uid, collectionId) {
  if (!uid || !collectionId) return;
  await deleteDoc(doc(db, 'users', uid, 'collections', collectionId));
}

// ============================================================================
// SHOPPING LIST (users/{uid}/shoppingList/{itemId})
// ============================================================================

export function subscribeShoppingList(uid, callback) {
  if (!uid) return () => {};
  const listRef = query(collection(db, 'users', uid, 'shoppingList'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    listRef,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    () => callback([])
  );
}

/**
 * Adds items to the user's Firestore shopping list, combining matching items
 * by normalized key (name + unit) to prevent duplicates.
 */
export async function addShoppingItemsRemote(uid, newItems, existingItems = []) {
  if (!uid) throw new Error('Sign in to save your shopping list.');
  if (!Array.isArray(newItems) || newItems.length === 0) return;

  const existingByKey = new Map();
  for (const item of existingItems) {
    if (item.key && !item.purchased) {
      existingByKey.set(item.key, item);
    }
  }

  const batch = writeBatch(db);
  for (const item of newItems) {
    const key =
      item.key ||
      `${(item.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${(item.unit || '').toLowerCase()}`;

    const match = existingByKey.get(key);
    if (match) {
      const nextAmount =
        match.amount !== null && match.amount !== undefined && item.amount !== null && item.amount !== undefined
          ? Number((Number(match.amount) + Number(item.amount)).toFixed(2))
          : null;
      const nextQty =
        nextAmount !== null
          ? `${formatAmount(nextAmount)}${match.unit ? ` ${match.unit}` : ''}`.trim()
          : match.quantity || item.quantity || '';
      const nextCost = (Number(match.estCost) || 0) + (Number(item.estCost) || 0);
      const sources = Array.from(
        new Set([...(match.sources || (match.recipeTitle ? [match.recipeTitle] : [])), item.recipeTitle].filter(Boolean))
      );

      const ref = doc(db, 'users', uid, 'shoppingList', match.id);
      batch.update(ref, {
        amount: nextAmount,
        quantity: nextQty,
        estCost: nextCost,
        sources,
        recipeTitle: sources.join(', '),
      });

      existingByKey.set(key, {
        ...match,
        amount: nextAmount,
        quantity: nextQty,
        estCost: nextCost,
        sources,
      });
    } else {
      const ref = doc(collection(db, 'users', uid, 'shoppingList'));
      const sources = item.recipeTitle ? [item.recipeTitle] : [];
      const payload = {
        key,
        name: (item.name || '').trim(),
        amount: item.amount ?? null,
        unit: item.unit || '',
        quantity: item.quantity || '',
        estCost: Number(item.estCost) || 0,
        purchased: false,
        sources,
        recipeTitle: sources.join(', '),
        createdAt: serverTimestamp(),
      };
      batch.set(ref, payload);
      existingByKey.set(key, { id: ref.id, ...payload });
    }
  }

  await batch.commit();
}

export async function toggleShoppingItemRemote(uid, itemId, purchased) {
  if (!uid || !itemId) return;
  await updateDoc(doc(db, 'users', uid, 'shoppingList', itemId), {
    purchased: Boolean(purchased),
  });
}

export async function removeShoppingItemRemote(uid, itemId) {
  if (!uid || !itemId) return;
  await deleteDoc(doc(db, 'users', uid, 'shoppingList', itemId));
}

export async function clearPurchasedShoppingRemote(uid, items = []) {
  if (!uid) return;
  const purchased = items.filter((i) => i.purchased);
  if (purchased.length === 0) return;
  const batch = writeBatch(db);
  for (const item of purchased) {
    batch.delete(doc(db, 'users', uid, 'shoppingList', item.id));
  }
  await batch.commit();
}

// ============================================================================
// WEEKLY MEAL PLANNER (users/{uid}/mealPlans/{day_slot})
// ============================================================================

export function subscribeMealPlans(uid, callback) {
  if (!uid) return () => {};
  const colRef = collection(db, 'users', uid, 'mealPlans');
  return onSnapshot(
    colRef,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    () => callback([])
  );
}

export async function assignMealPlanRemote(uid, dayKey, slotKey, recipe) {
  if (!uid || !dayKey || !slotKey || !recipe) {
    throw new Error('Sign in to save your meal plan.');
  }
  const planId = `${dayKey}_${slotKey}`;
  await setDoc(doc(db, 'users', uid, 'mealPlans', planId), {
    dayKey,
    slotKey,
    recipeId: recipe.id,
    recipeTitle: recipe.title,
    recipeImage: recipe.image,
    totalCost: recipe.totalCost || 0,
    totalTime: recipe.totalTime || 15,
    servings: recipe.servings || 1,
    updatedAt: serverTimestamp(),
  });
}

export async function removeMealPlanRemote(uid, planId) {
  if (!uid || !planId) return;
  await deleteDoc(doc(db, 'users', uid, 'mealPlans', planId));
}

// ============================================================================
// RECENTLY VIEWED (users/{uid}/recentlyViewed/{recipeId})
// ============================================================================

export function subscribeRecentlyViewed(uid, callback) {
  if (!uid) return () => {};
  const colRef = query(
    collection(db, 'users', uid, 'recentlyViewed'),
    orderBy('viewedAt', 'desc'),
    limit(12)
  );
  return onSnapshot(
    colRef,
    (snap) => callback(snap.docs.map((d) => d.id)),
    () => callback([])
  );
}

export async function recordRecentlyViewedRemote(uid, recipeId) {
  if (!uid || !recipeId) return;
  await setDoc(doc(db, 'users', uid, 'recentlyViewed', recipeId), {
    recipeId,
    viewedAt: serverTimestamp(),
  });
}
