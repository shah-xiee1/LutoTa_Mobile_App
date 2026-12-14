/**
 * Normalizes any recipe document (Firestore or curated) to ensure consistent fields.
 */
export function normalizeRecipe(raw, fallbackId) {
  if (!raw) return null;
  const prepTime = Number(raw.prepTime ?? 10) || 0;
  const cookTime = Number(raw.cookTime ?? 0) || 0;
  const totalTime = Number(raw.totalTime ?? prepTime + cookTime) || prepTime + cookTime || 15;
  const servings = Math.max(1, Number(raw.servings ?? 1) || 1);
  const ingredients = Array.isArray(raw.ingredients)
    ? raw.ingredients.map((ing, idx) => ({
        id: ing.id || `ing_${idx}`,
        name: ing.name || 'Ingredient',
        amount: ing.amount !== undefined && ing.amount !== null ? Number(ing.amount) : null,
        unit: ing.unit || '',
        quantity: ing.quantity || (ing.amount ? `${ing.amount} ${ing.unit || ''}`.trim() : 'to taste'),
        cost: Number(ing.cost ?? 0) || 0,
        required: ing.required !== false,
      }))
    : [];

  const computedCost =
    raw.totalCost !== undefined && raw.totalCost !== null
      ? Number(raw.totalCost)
      : ingredients.reduce((sum, ing) => sum + (Number(ing.cost) || 0), 0);

  const categories = Array.isArray(raw.categories) && raw.categories.length > 0
    ? raw.categories
    : [raw.category || 'Filipino Recipes'];

  return {
    id: raw.id || fallbackId,
    title: raw.title || 'Untitled Recipe',
    englishName: raw.englishName || raw.subtitle || '',
    emoji: raw.emoji || '🍽️',
    image:
      raw.image ||
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
    mealType: Array.isArray(raw.mealType) && raw.mealType.length > 0 ? raw.mealType : ['Lunch'],
    categories,
    category: raw.category || categories[0],
    cuisine: raw.cuisine || 'Filipino',
    totalCost: Number(computedCost) || 0,
    servings,
    costPerServing:
      raw.costPerServing !== undefined && raw.costPerServing !== null
        ? Number(raw.costPerServing)
        : Number((computedCost / servings).toFixed(2)),
    prepTime,
    cookTime,
    totalTime,
    difficulty: raw.difficulty || 'Easy',
    cookware: raw.cookware || '1 Pan / 1 Pot',
    description: raw.description || '',
    dormTip: raw.dormTip || '',
    nutritionHighlights: raw.nutritionHighlights || '',
    nutrition: raw.nutrition || {
      calories: raw.calories || null,
      protein: raw.protein || null,
      carbs: raw.carbs || null,
      fat: raw.fat || null,
    },
    ingredients,
    instructions: Array.isArray(raw.instructions) ? raw.instructions.filter(Boolean) : [],
    popularityScore: Number(raw.popularityScore ?? 50) || 0,
    ratingAvg: Number(raw.ratingAvg ?? 0) || 0,
    ratingCount: Number(raw.ratingCount ?? 0) || 0,
    isFeatured: Boolean(raw.isFeatured),
    isTrending: Boolean(raw.isTrending),
    isPublic: raw.isPublic !== false,
    isCurated: Boolean(raw.isCurated),
    authorId: raw.authorId || 'lutota-official',
    authorName: raw.authorName || 'LutoTa Kitchen',
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

/**
 * Formats numbers nicely (e.g. 0.5, 1.5, 2) without long floating tails.
 */
export function formatAmount(val) {
  if (val === null || val === undefined || isNaN(val)) return '';
  const rounded = Math.round(val * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 0.01) {
    return String(Math.round(rounded));
  }
  return String(Number(rounded.toFixed(2)));
}

/**
 * Scales an ingredient quantity from baseServings to targetServings.
 */
export function scaleIngredientQuantity(ing, baseServings, targetServings) {
  const factor = Math.max(1, targetServings) / Math.max(1, baseServings);
  if (ing.amount !== null && ing.amount !== undefined && !isNaN(ing.amount) && ing.amount > 0) {
    const scaled = ing.amount * factor;
    return `${formatAmount(scaled)}${ing.unit ? ` ${ing.unit}` : ''}`.trim();
  }
  // Try parsing leading numeric token from quantity string if amount wasn't provided
  const match = String(ing.quantity || '').match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (match) {
    const num = parseFloat(match[1]) * factor;
    const rest = match[2] || '';
    return `${formatAmount(num)}${rest ? ` ${rest}` : ''}`.trim();
  }
  return ing.quantity || 'to taste';
}

/**
 * Computes pantry match percentage and missing ingredient estimate.
 */
export function computePantryMatch(recipe, userPantry = []) {
  if (!recipe || !Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0) {
    return { matchedCount: 0, totalCount: 0, matchPercent: 0, missingCount: 0, missingCost: 0 };
  }
  const pantrySet = new Set(userPantry);
  let matchedCount = 0;
  let missingCost = 0;
  let missingCount = 0;

  for (const ing of recipe.ingredients) {
    const hasIt = pantrySet.has(ing.id) || userPantry.some((p) => ing.name.toLowerCase().includes(p.replace('_', ' ')));
    if (hasIt) {
      matchedCount += 1;
    } else {
      missingCount += 1;
      missingCost += Number(ing.cost) || 0;
    }
  }

  const totalCount = recipe.ingredients.length;
  const matchPercent = Math.round((matchedCount / totalCount) * 100);
  return { matchedCount, totalCount, matchPercent, missingCount, missingCost };
}

/**
 * Finds related recipes by shared categories, cuisine, or overlapping ingredients.
 */
export function getRelatedRecipes(recipe, allRecipes = [], limit = 4) {
  if (!recipe) return [];
  const recipeIngIds = new Set((recipe.ingredients || []).map((i) => i.id));
  const recipeCats = new Set(recipe.categories || []);

  return allRecipes
    .filter((r) => r.id !== recipe.id)
    .map((candidate) => {
      let score = 0;
      if (candidate.cuisine === recipe.cuisine) score += 3;
      for (const cat of candidate.categories || []) {
        if (recipeCats.has(cat)) score += 2;
      }
      for (const ing of candidate.ingredients || []) {
        if (recipeIngIds.has(ing.id)) score += 1;
      }
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.candidate);
}

/**
 * Converts a recipe's ingredients into normalized shopping list payloads.
 */
export function buildShoppingItemsFromRecipe(recipe, targetServings) {
  const baseServings = recipe.servings || 1;
  const activeServings = targetServings || baseServings;
  const factor = activeServings / baseServings;

  return (recipe.ingredients || []).map((ing) => {
    const rawAmount =
      ing.amount !== null && ing.amount !== undefined && !isNaN(ing.amount)
        ? Number((ing.amount * factor).toFixed(2))
        : null;
    const qtyLabel = scaleIngredientQuantity(ing, baseServings, activeServings);
    const normalizedKey = `${ing.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${(ing.unit || '').toLowerCase()}`;

    return {
      key: normalizedKey,
      name: ing.name,
      amount: rawAmount,
      unit: ing.unit || '',
      quantity: qtyLabel,
      estCost: Math.round((Number(ing.cost) || 0) * factor),
      recipeId: recipe.id,
      recipeTitle: recipe.title,
      purchased: false,
    };
  });
}

/**
 * Generates clean HTML for printing or exporting a recipe PDF.
 */
export function buildPrintHtml(recipe, targetServings) {
  const servings = targetServings || recipe.servings || 1;
  const factor = servings / (recipe.servings || 1);
  const estCost = Math.round((recipe.totalCost || 0) * factor);

  const ingredientsHtml = (recipe.ingredients || [])
    .map(
      (ing) =>
        `<li><strong>${scaleIngredientQuantity(ing, recipe.servings || 1, servings)}</strong> — ${ing.name}</li>`
    )
    .join('');

  const stepsHtml = (recipe.instructions || [])
    .map((step, i) => `<li><span class="step-num">${i + 1}.</span> ${step}</li>`)
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${recipe.title} - LutoTa Cookbook</title>
  <style>
    body { font-family: Georgia, serif; color: #2C1E16; background: #FAF6F0; padding: 32px; max-width: 760px; margin: 0 auto; }
    .badge { display: inline-block; background: #FFF0E5; color: #D96B27; padding: 4px 10px; border-radius: 999px; font-family: sans-serif; font-size: 12px; font-weight: 700; }
    h1 { margin: 10px 0 4px; font-size: 30px; }
    .sub { color: #6B584C; font-style: italic; margin-bottom: 16px; }
    .meta { font-family: sans-serif; font-size: 13px; color: #6B584C; padding: 12px 0; border-top: 1px solid #E6DDD0; border-bottom: 1px solid #E6DDD0; margin-bottom: 20px; }
    .tip { background: #EEF2E6; border-left: 4px solid #556B2F; padding: 12px 16px; margin: 18px 0; font-family: sans-serif; font-size: 13px; }
    h2 { font-size: 18px; border-bottom: 1px solid #E6DDD0; padding-bottom: 6px; margin-top: 24px; }
    ul, ol { padding-left: 20px; line-height: 1.7; font-family: sans-serif; font-size: 14px; }
    .footer { margin-top: 32px; font-family: sans-serif; font-size: 11px; color: #9A887B; text-align: center; }
  </style>
</head>
<body>
  <span class="badge">${recipe.cuisine || 'Filipino'} • ${recipe.difficulty}</span>
  <h1>${recipe.title}</h1>
  <div class="sub">${recipe.englishName || ''}</div>
  <div class="meta">
    Prep: ${recipe.prepTime}m &nbsp;|&nbsp; Cook: ${recipe.cookTime}m &nbsp;|&nbsp; Total: ${recipe.totalTime}m &nbsp;|&nbsp; Servings: ${servings} &nbsp;|&nbsp; Est. Cost: ₱${estCost}
  </div>
  <p>${recipe.description || ''}</p>
  ${recipe.dormTip ? `<div class="tip"><strong>Kitchen & Dorm Hack:</strong> ${recipe.dormTip}</div>` : ''}
  <h2>Ingredients (${servings} servings)</h2>
  <ul>${ingredientsHtml}</ul>
  <h2>Instructions</h2>
  <ol>${stepsHtml}</ol>
  <div class="footer">Printed from LutoTa Digital Cookbook</div>
</body>
</html>`;
}

