import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Share,
  Platform,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Haptics from 'expo-haptics';
import { useFavorites } from '../context/FavoritesContext';
import { useAuth } from '../context/AuthContext';
import { useCookbook } from '../context/CookbookContext';
import { useTheme, useResponsive } from '../context/ThemeContext';
import { FONTS, cardShadow } from '../theme/theme';
import {
  scaleIngredientQuantity,
  getRelatedRecipes,
  buildPrintHtml,
} from '../utils/recipeUtils';
import {
  subscribeRecipeReviews,
  submitRecipeReview,
} from '../services/firestoreService';
import { WEEK_DAYS, MEAL_SLOTS } from '../data/ingredients';
import { getRecipeImageSource } from '../data/recipeImages';

export const RecipeDetailModal = ({
  visible,
  recipe,
  onClose,
  onSelectRecipe,
  userSelectedIngredients = [],
}) => {
  if (!recipe || !visible) return null;
  return (
    <RecipeDetailModalContent
      key={recipe.id}
      visible={visible}
      recipe={recipe}
      onClose={onClose}
      onSelectRecipe={onSelectRecipe}
      userSelectedIngredients={userSelectedIngredients}
    />
  );
};

const RecipeDetailModalContent = ({
  visible,
  recipe,
  onClose,
  onSelectRecipe,
  userSelectedIngredients = [],
}) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { user, isAuthenticated, recordMealCooked } = useAuth();
  const {
    recipes,
    collections,
    trackRecentlyViewed,
    addRecipeToShoppingList,
    toggleRecipeInCollection,
    assignMealPlan,
  } = useCookbook();
  const { colors, showToast } = useTheme();
  const { contentMaxWidth } = useResponsive();

  const [servings, setServings] = useState(recipe.servings || 1);
  const [checkedIngredients, setCheckedIngredients] = useState({});
  const [completedSteps, setCompletedSteps] = useState({});
  const [cookedMarked, setCookedMarked] = useState(false);

  // Interactive Cooking Timer
  const [timerSeconds, setTimerSeconds] = useState(
    (recipe.cookTime || recipe.prepTime || 10) * 60
  );
  const [timerRunning, setTimerRunning] = useState(false);

  // Reviews
  const [reviews, setReviews] = useState([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Quick sub-modals for Collection & Meal Plan
  const [showCollectionPicker, setShowCollectionPicker] = useState(false);
  const [showPlanPicker, setShowPlanPicker] = useState(false);
  const [selectedDay, setSelectedDay] = useState('mon');
  const [selectedSlot, setSelectedSlot] = useState('Lunch');
  const [addingToShop, setAddingToShop] = useState(false);

  useEffect(() => {
    trackRecentlyViewed(recipe.id);
    const unsub = subscribeRecipeReviews(recipe.id, setReviews);
    return () => unsub();
  }, [recipe.id, trackRecentlyViewed]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSeconds((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          }
          showToast('Timer finished! Check your dish.', 'info');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, showToast]);

  const related = useMemo(
    () => getRelatedRecipes(recipe, recipes, 4),
    [recipe, recipes]
  );

  const favorited = isFavorite(recipe.id);
  const baseServings = recipe.servings || 1;
  const scaledCost = Math.round(((recipe.totalCost || 0) * servings) / baseServings);
  const perServingCost = Math.round(
    recipe.costPerServing || (recipe.totalCost || 0) / baseServings
  );

  const pantrySet = new Set(userSelectedIngredients);

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleToggleFavorite = async () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => { });
    try {
      await toggleFavorite(recipe.id);
      showToast(favorited ? 'Removed from Favorites' : 'Saved to Favorites', 'info');
    } catch (e) {
      showToast(e?.message || 'Unable to update favorite', 'error');
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        title: recipe.title,
        message: `${recipe.title} (${recipe.englishName || recipe.cuisine}) — ${recipe.totalTime} mins • Est. ₱${scaledCost} for ${servings} serving(s) on LutoTa Cookbook!`,
      });
    } catch {
      // ignore cancelled share
    }
  };

  const handlePrint = async () => {
    const html = buildPrintHtml(recipe, servings);
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const win = window.open('', '_blank');
        if (win) {
          win.document.write(html);
          win.document.close();
          win.focus();
          win.print();
          return;
        }
      }
      await Print.printAsync({ html });
    } catch (_e) {
      showToast('Unable to open print preview on this device.', 'error');
    }
  };

  const handleAddShopping = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to save ingredients to your cloud Shopping List.', 'info');
      return;
    }
    setAddingToShop(true);
    try {
      await addRecipeToShoppingList(recipe, servings);
      showToast(`Added ${recipe.ingredients.length} ingredients to Shopping List!`);
    } catch (e) {
      showToast(e?.message || 'Failed to add ingredients.', 'error');
    } finally {
      setAddingToShop(false);
    }
  };

  const handleAssignMeal = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to save meals to your Weekly Planner.', 'info');
      return;
    }
    try {
      await assignMealPlan(selectedDay, selectedSlot, recipe);
      setShowPlanPicker(false);
      showToast(`Planned "${recipe.title}" for ${selectedDay.toUpperCase()} ${selectedSlot}!`);
    } catch (e) {
      showToast(e?.message || 'Could not assign meal.', 'error');
    }
  };

  const handleSubmitReview = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to post a rating or review.', 'info');
      return;
    }
    setSubmittingReview(true);
    try {
      await submitRecipeReview(recipe.id, user, reviewRating, reviewComment);
      setReviewComment('');
      showToast('Thanks for sharing your review!');
    } catch (e) {
      showToast(e?.message || 'Could not save review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleToggleCooked = async () => {
    const next = !cookedMarked;
    setCookedMarked(next);
    if (next) {
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
      }
      await recordMealCooked?.();
      showToast('Nice cooking! Logged to your profile.');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.safeContainer, { backgroundColor: colors.bg }]}>
        {/* Top Action Bar */}
        <View
          style={[
            styles.topBar,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
            onPress={onClose}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>

          <Text
            style={[styles.topTitle, { color: colors.text, fontFamily: FONTS.serif }]}
            numberOfLines={1}
          >
            {recipe.title}
          </Text>

          <View style={styles.topRight}>
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: favorited ? colors.primarySoft : colors.surfaceAlt },
              ]}
              onPress={handleToggleFavorite}
            >
              <Ionicons
                name={favorited ? 'heart' : 'heart-outline'}
                size={19}
                color={favorited ? colors.primary : colors.text}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
              onPress={handlePrint}
            >
              <Ionicons name="print-outline" size={19} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
              onPress={handleShare}
            >
              <Ionicons name="share-outline" size={19} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { maxWidth: Math.min(contentMaxWidth, 880), alignSelf: 'center', width: '100%' },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Editorial Hero Image */}
          <View style={styles.heroWrap}>
            <Image source={getRecipeImageSource(recipe)} style={styles.heroImage} resizeMode="cover" />
            <View style={styles.heroBadgeRow}>
              <View style={[styles.heroPill, { backgroundColor: 'rgba(44,30,22,0.78)' }]}>
                <Text style={styles.heroPillText}>
                  {recipe.cuisine || 'Filipino'} • {recipe.difficulty}
                </Text>
              </View>
              {recipe.totalCost > 0 && (
                <View style={[styles.heroPill, { backgroundColor: colors.primary }]}>
                  <Text style={styles.heroPillText}>
                    Est. ₱{scaledCost} (~₱{perServingCost}/srv)
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Title & Description */}
          <View style={styles.titleBlock}>
            <Text style={[styles.dishTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              {recipe.title}
            </Text>
            {!!recipe.englishName && (
              <Text style={[styles.dishSub, { color: colors.textSecondary }]}>
                {recipe.englishName}
              </Text>
            )}
            <Text style={[styles.authorLine, { color: colors.textMuted }]}>
              By {recipe.authorName || 'LutoTa Kitchen'} • {recipe.cookware || '1 Pan'}
            </Text>
            {!!recipe.description && (
              <Text style={[styles.descText, { color: colors.textSecondary }]}>
                {recipe.description}
              </Text>
            )}
          </View>

          {/* Time & Meta Grid */}
          <View
            style={[
              styles.metaGrid,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...cardShadow(colors, 2),
              },
            ]}
          >
            <View style={styles.metaCell}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>PREP</Text>
              <Text style={[styles.metaVal, { color: colors.text }]}>{recipe.prepTime}m</Text>
            </View>
            <View style={[styles.metaDivider, { backgroundColor: colors.border }]} />
            <View style={styles.metaCell}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>COOK</Text>
              <Text style={[styles.metaVal, { color: colors.text }]}>{recipe.cookTime}m</Text>
            </View>
            <View style={[styles.metaDivider, { backgroundColor: colors.border }]} />
            <View style={styles.metaCell}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>TOTAL</Text>
              <Text style={[styles.metaVal, { color: colors.primary }]}>{recipe.totalTime}m</Text>
            </View>
            <View style={[styles.metaDivider, { backgroundColor: colors.border }]} />
            <View style={styles.metaCell}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>RATING</Text>
              <Text style={[styles.metaVal, { color: colors.text }]}>
                ★ {recipe.ratingAvg > 0 ? recipe.ratingAvg.toFixed(1) : 'New'}
              </Text>
            </View>
          </View>

          {recipe.totalCost > 0 && (
            <Text style={[styles.priceDisclaimer, { color: colors.textMuted }]}>
              Est. Total: ₱{scaledCost} ({servings} {servings === 1 ? 'serving' : 'servings'}) • ~₱{perServingCost}/serving. Prices are Philippine market estimates and may vary by location.
            </Text>
          )}

          {/* Quick Action Strip: Meal Plan & Collections */}
          <View style={styles.quickActionRow}>
            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              onPress={() => {
                setShowPlanPicker(!showPlanPicker);
                setShowCollectionPicker(false);
              }}
            >
              <Ionicons name="calendar-outline" size={16} color={colors.primary} />
              <Text style={[styles.quickActionText, { color: colors.text }]}>Plan Meal</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              onPress={() => {
                if (!isAuthenticated) {
                  showToast('Sign in to organize recipes into collections.', 'info');
                  return;
                }
                setShowCollectionPicker(!showCollectionPicker);
                setShowPlanPicker(false);
              }}
            >
              <Ionicons name="bookmark-outline" size={16} color={colors.olive} />
              <Text style={[styles.quickActionText, { color: colors.text }]}>Save to Collection</Text>
            </TouchableOpacity>
          </View>

          {/* Meal Plan Picker Drawer */}
          {showPlanPicker && (
            <View
              style={[
                styles.drawerCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.drawerTitle, { color: colors.text }]}>
                Schedule on Weekly Meal Planner
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
                <View style={styles.chipRow}>
                  {WEEK_DAYS.map((d) => {
                    const active = selectedDay === d.key;
                    return (
                      <TouchableOpacity
                        key={d.key}
                        style={[
                          styles.smallChip,
                          {
                            backgroundColor: active ? colors.primary : colors.surfaceAlt,
                          },
                        ]}
                        onPress={() => setSelectedDay(d.key)}
                      >
                        <Text style={{ color: active ? '#FFF' : colors.text, fontWeight: '700', fontSize: 12 }}>
                          {d.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
              <View style={styles.chipRow}>
                {MEAL_SLOTS.map((s) => {
                  const active = selectedSlot === s.key;
                  return (
                    <TouchableOpacity
                      key={s.key}
                      style={[
                        styles.smallChip,
                        { backgroundColor: active ? colors.olive : colors.surfaceAlt },
                      ]}
                      onPress={() => setSelectedSlot(s.key)}
                    >
                      <Text style={{ color: active ? '#FFF' : colors.text, fontWeight: '700', fontSize: 12 }}>
                        {s.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 12 }]}
                onPress={handleAssignMeal}
              >
                <Text style={styles.primaryBtnText}>Assign to Planner</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Collection Picker Drawer */}
          {showCollectionPicker && (
            <View
              style={[
                styles.drawerCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.drawerTitle, { color: colors.text }]}>
                Save to Personal Collection
              </Text>
              {collections.length === 0 ? (
                <Text style={[styles.mutedNote, { color: colors.textSecondary }]}>
                  No collections yet. Create one inside the Cookbook tab!
                </Text>
              ) : (
                <View style={{ gap: 8, marginTop: 8 }}>
                  {collections.map((col) => {
                    const inCol = col.recipeIds.includes(recipe.id);
                    return (
                      <TouchableOpacity
                        key={col.id}
                        style={[
                          styles.collectionPickRow,
                          {
                            backgroundColor: inCol ? colors.oliveSoft : colors.surfaceAlt,
                            borderColor: inCol ? colors.olive : colors.border,
                          },
                        ]}
                        onPress={async () => {
                          await toggleRecipeInCollection(col.id, recipe.id);
                          showToast(
                            inCol ? `Removed from "${col.name}"` : `Added to "${col.name}"`,
                            'info'
                          );
                        }}
                      >
                        <Text style={{ color: colors.text, fontWeight: '700' }}>{col.name}</Text>
                        <Ionicons
                          name={inCol ? 'checkmark-circle' : 'add-circle-outline'}
                          size={20}
                          color={inCol ? colors.olive : colors.textMuted}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {/* Dorm Tip */}
          {!!recipe.dormTip && (
            <View
              style={[
                styles.tipCard,
                { backgroundColor: colors.oliveSoft, borderColor: colors.olive },
              ]}
            >
              <Ionicons name="bulb" size={20} color={colors.olive} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.tipTitle, { color: colors.olive }]}>
                  Kitchen & Dorm Hack
                </Text>
                <Text style={[styles.tipBody, { color: colors.text }]}>{recipe.dormTip}</Text>
              </View>
            </View>
          )}

          {/* Serving Size Adjuster & Ingredients */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 2) },
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                  Ingredients
                </Text>
                <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                  Tap items to check them off while prepping
                </Text>
              </View>

              {/* Serving Size Stepper */}
              <View style={[styles.stepper, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => setServings((s) => Math.max(1, s - 1))}
                >
                  <Ionicons name="remove" size={16} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.stepValue, { color: colors.text }]}>
                  {servings} {servings === 1 ? 'srv' : 'srvs'}
                </Text>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() => setServings((s) => Math.min(12, s + 1))}
                >
                  <Ionicons name="add" size={16} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ marginTop: 10, gap: 8 }}>
              {(recipe.ingredients || []).map((ing, idx) => {
                const checked = Boolean(checkedIngredients[idx]);
                const inPantry = pantrySet.has(ing.id);
                const scaledQty = scaleIngredientQuantity(ing, baseServings, servings);
                return (
                  <TouchableOpacity
                    key={`${ing.id}_${idx}`}
                    style={[
                      styles.ingRow,
                      {
                        backgroundColor: checked ? colors.surfaceAlt : colors.bg,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() =>
                      setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                  >
                    <Ionicons
                      name={checked ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={checked ? colors.olive : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.ingName,
                        { color: colors.text },
                        checked && styles.strikethrough,
                      ]}
                    >
                      <Text style={{ fontWeight: '800', color: colors.primary }}>{scaledQty}</Text>{' '}
                      {ing.name}
                    </Text>
                    {inPantry && (
                      <View style={[styles.pantryTag, { backgroundColor: colors.oliveSoft }]}>
                        <Text style={[styles.pantryTagText, { color: colors.olive }]}>In Pantry</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: colors.olive, marginTop: 14 }]}
              onPress={handleAddShopping}
              disabled={addingToShop}
            >
              {addingToShop ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Ionicons name="cart-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Add Ingredients to Shopping List</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Cooking Timer */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 2) },
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="timer-outline" size={20} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                  Cooking Timer
                </Text>
              </View>
              <Text style={[styles.timerDigits, { color: colors.primary }]}>
                {formatTimer(timerSeconds)}
              </Text>
            </View>

            <View style={[styles.chipRow, { marginTop: 10 }]}>
              {[1, 3, 5, 10, 15, 20].map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.smallChip, { backgroundColor: colors.surfaceAlt }]}
                  onPress={() => {
                    setTimerRunning(false);
                    setTimerSeconds(m * 60);
                  }}
                >
                  <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>{m}m</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.quickActionRow, { marginTop: 12, marginBottom: 0 }]}>
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { flex: 1, backgroundColor: timerRunning ? colors.warning : colors.primary },
                ]}
                onPress={() => setTimerRunning((r) => !r)}
              >
                <Ionicons name={timerRunning ? 'pause' : 'play'} size={16} color="#FFF" />
                <Text style={styles.primaryBtnText}>{timerRunning ? 'Pause' : 'Start Timer'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.quickActionBtn,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
                onPress={() => {
                  setTimerRunning(false);
                  setTimerSeconds((recipe.cookTime || recipe.prepTime || 10) * 60);
                }}
              >
                <Ionicons name="refresh" size={16} color={colors.text} />
                <Text style={[styles.quickActionText, { color: colors.text }]}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Step-by-Step Instructions */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 2) },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              Cooking Instructions
            </Text>
            <View style={{ marginTop: 12, gap: 10 }}>
              {(recipe.instructions || []).map((step, idx) => {
                const done = Boolean(completedSteps[idx]);
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.stepCard,
                      {
                        backgroundColor: done ? colors.oliveSoft : colors.surfaceAlt,
                        borderColor: done ? colors.olive : colors.border,
                      },
                    ]}
                    onPress={() =>
                      setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                  >
                    <View
                      style={[
                        styles.stepCircle,
                        { backgroundColor: done ? colors.olive : colors.primary },
                      ]}
                    >
                      {done ? (
                        <Ionicons name="checkmark" size={14} color="#FFF" />
                      ) : (
                        <Text style={styles.stepNum}>{idx + 1}</Text>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.stepText,
                        { color: colors.text },
                        done && { opacity: 0.7 },
                      ]}
                    >
                      {step}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: cookedMarked ? colors.olive : colors.primary,
                  marginTop: 16,
                },
              ]}
              onPress={handleToggleCooked}
            >
              <Ionicons
                name={cookedMarked ? 'checkmark-done-circle' : 'flame-outline'}
                size={18}
                color="#FFFFFF"
              />
              <Text style={styles.primaryBtnText}>
                {cookedMarked ? 'Marked as Cooked!' : 'I Cooked This Meal'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Nutrition Facts */}
          {(recipe.nutrition?.calories || recipe.nutritionHighlights) && (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 2) },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                Nutrition Information
              </Text>
              {recipe.nutrition?.calories && (
                <View style={styles.nutritionRow}>
                  <View style={[styles.nutriPill, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.nutriVal, { color: colors.primary }]}>
                      {recipe.nutrition.calories}
                    </Text>
                    <Text style={[styles.nutriLbl, { color: colors.textSecondary }]}>kcal</Text>
                  </View>
                  <View style={[styles.nutriPill, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.nutriVal, { color: colors.text }]}>
                      {recipe.nutrition.protein || '—'}
                    </Text>
                    <Text style={[styles.nutriLbl, { color: colors.textSecondary }]}>Protein</Text>
                  </View>
                  <View style={[styles.nutriPill, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.nutriVal, { color: colors.text }]}>
                      {recipe.nutrition.carbs || '—'}
                    </Text>
                    <Text style={[styles.nutriLbl, { color: colors.textSecondary }]}>Carbs</Text>
                  </View>
                  <View style={[styles.nutriPill, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.nutriVal, { color: colors.text }]}>
                      {recipe.nutrition.fat || '—'}
                    </Text>
                    <Text style={[styles.nutriLbl, { color: colors.textSecondary }]}>Fat</Text>
                  </View>
                </View>
              )}
              {!!recipe.nutritionHighlights && (
                <Text style={[styles.nutriHighlight, { color: colors.textSecondary }]}>
                  {recipe.nutritionHighlights}
                </Text>
              )}
            </View>
          )}

          {/* Ratings & Reviews */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 2) },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              Ratings & Reviews
            </Text>

            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setReviewRating(star)}>
                  <Ionicons
                    name={star <= reviewRating ? 'star' : 'star-outline'}
                    size={24}
                    color={colors.gold}
                  />
                </TouchableOpacity>
              ))}
              <Text style={[styles.mutedNote, { color: colors.textSecondary, marginLeft: 8 }]}>
                {reviewRating}/5 stars
              </Text>
            </View>

            <TextInput
              style={[
                styles.reviewInput,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="Share how this turned out or any kitchen tip..."
              placeholderTextColor={colors.textMuted}
              value={reviewComment}
              onChangeText={setReviewComment}
              multiline
            />

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 10 }]}
              onPress={handleSubmitReview}
              disabled={submittingReview}
            >
              {submittingReview ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Post Review</Text>
              )}
            </TouchableOpacity>

            {reviews.length > 0 && (
              <View style={{ marginTop: 14, gap: 10 }}>
                {reviews.map((rev) => (
                  <View
                    key={rev.id}
                    style={[
                      styles.reviewItem,
                      { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                    ]}
                  >
                    <View style={styles.sectionHeaderRow}>
                      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 13 }}>
                        {rev.userName}
                      </Text>
                      <Text style={{ color: colors.gold, fontWeight: '800', fontSize: 12 }}>
                        {'★'.repeat(rev.rating || 5)}
                      </Text>
                    </View>
                    {!!rev.comment && (
                      <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>
                        {rev.comment}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Related Recipes */}
          {related.length > 0 && (
            <View style={{ marginTop: 6, marginBottom: 30 }}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text, fontFamily: FONTS.serif, marginBottom: 10 },
                ]}
              >
                You Might Also Like
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {related.map((rel) => (
                  <TouchableOpacity
                    key={rel.id}
                    style={[
                      styles.relatedCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                    onPress={() => onSelectRecipe && onSelectRecipe(rel)}
                  >
                    <Image source={getRecipeImageSource(rel)} style={styles.relatedImg} resizeMode="cover" />
                    <View style={{ padding: 10 }}>
                      <Text
                        style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}
                        numberOfLines={1}
                      >
                        {rel.title}
                      </Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 11, marginTop: 2 }}>
                        {rel.totalTime}m • ₱{rel.totalCost}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeContainer: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { flex: 1, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  topRight: { flexDirection: 'row', gap: 6 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  heroWrap: { borderRadius: 22, overflow: 'hidden', height: 240, position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroBadgeRow: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  heroPillText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  titleBlock: { marginTop: 16, marginBottom: 14 },
  dishTitle: { fontSize: 26, fontWeight: '700' },
  dishSub: { fontSize: 14, fontStyle: 'italic', marginTop: 2 },
  authorLine: { fontSize: 12, marginTop: 6, fontWeight: '600' },
  descText: { fontSize: 14, lineHeight: 22, marginTop: 10 },
  metaGrid: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 12,
    marginBottom: 14,
  },
  metaCell: { flex: 1, alignItems: 'center' },
  metaDivider: { width: 1 },
  metaLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  metaVal: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  priceDisclaimer: { fontSize: 11, lineHeight: 16, marginBottom: 12, fontStyle: 'italic' },
  quickActionRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  quickActionText: { fontSize: 13, fontWeight: '700' },
  drawerCard: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 14 },
  drawerTitle: { fontSize: 14, fontWeight: '800' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  smallChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  collectionPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  tipCard: {
    flexDirection: 'row',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  tipTitle: { fontSize: 13, fontWeight: '800', marginBottom: 2 },
  tipBody: { fontSize: 13, lineHeight: 19 },
  sectionCard: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 14 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { fontSize: 19, fontWeight: '700' },
  sectionSub: { fontSize: 12, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, borderWidth: 1, padding: 3 },
  stepBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  stepValue: { fontSize: 13, fontWeight: '800', paddingHorizontal: 8 },
  ingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  ingName: { flex: 1, fontSize: 14 },
  strikethrough: { textDecorationLine: 'line-through', opacity: 0.55 },
  pantryTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pantryTagText: { fontSize: 10, fontWeight: '800' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  timerDigits: { fontSize: 22, fontWeight: '800' },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNum: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  stepText: { flex: 1, fontSize: 14, lineHeight: 21 },
  nutritionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  nutriPill: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12 },
  nutriVal: { fontSize: 15, fontWeight: '800' },
  nutriLbl: { fontSize: 11, marginTop: 2 },
  nutriHighlight: { fontSize: 13, marginTop: 10, fontStyle: 'italic' },
  starsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, marginBottom: 10 },
  reviewInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 74,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  reviewItem: { borderWidth: 1, borderRadius: 12, padding: 12 },
  mutedNote: { fontSize: 12 },
  relatedCard: { width: 170, borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginRight: 12 },
  relatedImg: { width: '100%', height: 105 },
});
