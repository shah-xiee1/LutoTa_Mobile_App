import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useCookbook } from '../context/CookbookContext';
import { useTheme, useResponsive } from '../context/ThemeContext';
import { Header } from '../components/Header';
import { WEEK_DAYS, MEAL_SLOTS } from '../data/ingredients';
import { getRecipeImageSource } from '../data/recipeImages';
import { FONTS, cardShadow } from '../theme/theme';

export const PlannerShoppingScreen = ({
  onSelectRecipe,
  onPromptLogin,
  onOpenTips,
}) => {
  const { isAuthenticated } = useAuth();
  const {
    recipes,
    shoppingList,
    mealPlans,
    addCustomShoppingItem,
    toggleShoppingItem,
    removeShoppingItem,
    clearPurchasedShopping,
    assignMealPlan,
    removeMealPlan,
    generateShoppingListFromMealPlan,
  } = useCookbook();
  const { colors, showToast } = useTheme();
  const { contentMaxWidth, horizontalPad } = useResponsive();

  const [tab, setTab] = useState('planner'); // 'planner' | 'shopping'

  // Shopping inputs
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [generating, setGenerating] = useState(false);

  // Meal Picker Modal
  const [pickerTarget, setPickerTarget] = useState(null); // { dayKey, slotKey }
  const [pickerSearch, setPickerSearch] = useState('');

  const planLookup = useMemo(() => {
    const map = new Map();
    for (const p of mealPlans) {
      map.set(`${p.dayKey}_${p.slotKey}`, p);
    }
    return map;
  }, [mealPlans]);

  const pickerRecipes = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.cuisine?.toLowerCase().includes(q)
    );
  }, [recipes, pickerSearch]);

  const pendingItems = useMemo(
    () => shoppingList.filter((i) => !i.purchased),
    [shoppingList]
  );
  const purchasedItems = useMemo(
    () => shoppingList.filter((i) => i.purchased),
    [shoppingList]
  );

  const totalEstShoppingCost = useMemo(
    () => pendingItems.reduce((sum, i) => sum + (Number(i.estCost) || 0), 0),
    [pendingItems]
  );

  const handleAddCustom = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to save shopping list items.', 'info');
      onPromptLogin?.();
      return;
    }
    if (!itemName.trim()) {
      showToast('Enter an ingredient or item name.', 'error');
      return;
    }
    try {
      await addCustomShoppingItem({ name: itemName, quantity: itemQty, estCost: 0 });
      setItemName('');
      setItemQty('');
      showToast('Added to Shopping List');
    } catch (e) {
      showToast(e?.message || 'Failed to add item.', 'error');
    }
  };

  const handleGenerateFromPlan = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to generate a shopping list.', 'info');
      onPromptLogin?.();
      return;
    }
    setGenerating(true);
    try {
      const count = await generateShoppingListFromMealPlan();
      showToast(`Merged ${count} recipe ingredients into Shopping List!`);
      setTab('shopping');
    } catch (e) {
      showToast(e?.message || 'Could not generate list.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Header
        title="Planner & Shopping"
        subtitle="Weekly menu & smart grocery checklist"
        onOpenTips={onOpenTips}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: horizontalPad,
            maxWidth: contentMaxWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Switcher */}
        <View
          style={[
            styles.segmentBar,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              tab === 'planner' && { backgroundColor: colors.surface, ...cardShadow(colors, 1) },
            ]}
            onPress={() => setTab('planner')}
          >
            <Ionicons
              name="calendar-outline"
              size={16}
              color={tab === 'planner' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={{
                color: tab === 'planner' ? colors.primary : colors.textSecondary,
                fontWeight: '800',
                fontSize: 13,
              }}
            >
              Meal Planner ({mealPlans.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              tab === 'shopping' && { backgroundColor: colors.surface, ...cardShadow(colors, 1) },
            ]}
            onPress={() => setTab('shopping')}
          >
            <Ionicons
              name="cart-outline"
              size={16}
              color={tab === 'shopping' ? colors.olive : colors.textSecondary}
            />
            <Text
              style={{
                color: tab === 'shopping' ? colors.olive : colors.textSecondary,
                fontWeight: '800',
                fontSize: 13,
              }}
            >
              Shopping ({pendingItems.length})
            </Text>
          </TouchableOpacity>
        </View>

        {!isAuthenticated && (
          <View
            style={[
              styles.authNotice,
              { backgroundColor: colors.primarySoft, borderColor: colors.primary },
            ]}
          >
            <Ionicons name="cloud-offline-outline" size={20} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 13 }}>
                Sign in to sync your Meal Plan & Shopping List
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                Your weekly schedule and groceries persist securely in Cloud Firestore.
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.signInMini, { backgroundColor: colors.primary }]}
              onPress={onPromptLogin}
            >
              <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12 }}>Sign In</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* TAB 1: WEEKLY MEAL PLANNER */}
        {tab === 'planner' && (
          <View>
            <View style={styles.planTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                  Weekly Meal Schedule
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  Tap any slot to assign a recipe for the week
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.genBtn, { backgroundColor: colors.olive }]}
                onPress={handleGenerateFromPlan}
                disabled={generating}
              >
                <Ionicons name="cart" size={15} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12 }}>
                  {generating ? 'Building...' : 'Build Groceries'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ gap: 12 }}>
              {WEEK_DAYS.map((day) => {
                const dayCost = MEAL_SLOTS.reduce((sum, s) => {
                  const p = planLookup.get(`${day.key}_${s.key}`);
                  return sum + (p?.totalCost || 0);
                }, 0);

                return (
                  <View
                    key={day.key}
                    style={[
                      styles.dayCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        ...cardShadow(colors, 2),
                      },
                    ]}
                  >
                    <View style={styles.dayHeader}>
                      <Text style={[styles.dayTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                        {day.full}
                      </Text>
                      {dayCost > 0 && (
                        <View style={[styles.costBadge, { backgroundColor: colors.primarySoft }]}>
                          <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 11 }}>
                            Est. ₱{dayCost}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.slotsWrap}>
                      {MEAL_SLOTS.map((slot) => {
                        const plan = planLookup.get(`${day.key}_${slot.key}`);
                        const fullRecipe = plan
                          ? recipes.find((r) => r.id === plan.recipeId)
                          : null;

                        return (
                          <View
                            key={slot.key}
                            style={[
                              styles.slotBox,
                              {
                                backgroundColor: plan ? colors.surfaceAlt : colors.bg,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <View style={styles.slotLabelRow}>
                              <Ionicons name={slot.icon} size={13} color={colors.olive} />
                              <Text style={[styles.slotLabel, { color: colors.textMuted }]}>
                                {slot.label}
                              </Text>
                            </View>

                            {plan ? (
                              <View style={styles.plannedRow}>
                                <TouchableOpacity
                                  style={{ flex: 1 }}
                                  onPress={() => fullRecipe && onSelectRecipe(fullRecipe)}
                                >
                                  <Text
                                    style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}
                                    numberOfLines={1}
                                  >
                                    {plan.recipeTitle}
                                  </Text>
                                  <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
                                    {plan.totalTime}m • ₱{plan.totalCost}
                                  </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  onPress={() => removeMealPlan(plan.id)}
                                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                  <Ionicons name="close-circle" size={18} color={colors.danger} />
                                </TouchableOpacity>
                              </View>
                            ) : (
                              <TouchableOpacity
                                style={styles.addSlotBtn}
                                onPress={() => {
                                  if (!isAuthenticated) {
                                    showToast('Sign in to assign meals.', 'info');
                                    onPromptLogin?.();
                                    return;
                                  }
                                  setPickerSearch('');
                                  setPickerTarget({ dayKey: day.key, slotKey: slot.key });
                                }}
                              >
                                <Ionicons name="add" size={15} color={colors.primary} />
                                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                                  Add Meal
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* TAB 2: SHOPPING LIST */}
        {tab === 'shopping' && (
          <View>
            <View
              style={[
                styles.addShopCard,
                { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 2) },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif, marginBottom: 10 }]}>
                Add Grocery Item
              </Text>
              <View style={styles.addShopRow}>
                <TextInput
                  style={[
                    styles.shopInput,
                    { flex: 2, backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text },
                  ]}
                  placeholder="Ingredient (e.g. Garlic)"
                  placeholderTextColor={colors.textMuted}
                  value={itemName}
                  onChangeText={setItemName}
                />
                <TextInput
                  style={[
                    styles.shopInput,
                    { flex: 1, backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text },
                  ]}
                  placeholder="Qty"
                  placeholderTextColor={colors.textMuted}
                  value={itemQty}
                  onChangeText={setItemQty}
                />
                <TouchableOpacity
                  style={[styles.addItemBtn, { backgroundColor: colors.primary }]}
                  onPress={handleAddCustom}
                >
                  <Ionicons name="add" size={20} color="#FFF" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.shopSummaryRow}>
              <Text style={{ color: colors.textSecondary, fontWeight: '700', fontSize: 13 }}>
                {pendingItems.length} to buy
                {totalEstShoppingCost > 0 ? ` • Est. ₱${totalEstShoppingCost}` : ''}
              </Text>
              {purchasedItems.length > 0 && (
                <TouchableOpacity onPress={clearPurchasedShopping}>
                  <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12 }}>
                    Clear Purchased ({purchasedItems.length})
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {shoppingList.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="cart-outline" size={36} color={colors.textMuted} />
                <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                  Shopping List is Empty
                </Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  Add items above, add ingredients straight from any recipe, or build from your weekly meal plan.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {[...pendingItems, ...purchasedItems].map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.shopItemRow,
                      {
                        backgroundColor: item.purchased ? colors.surfaceAlt : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.shopCheckArea}
                      onPress={() => toggleShoppingItem(item.id, !item.purchased)}
                    >
                      <Ionicons
                        name={item.purchased ? 'checkbox' : 'square-outline'}
                        size={21}
                        color={item.purchased ? colors.olive : colors.primary}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            { color: colors.text, fontWeight: '700', fontSize: 14 },
                            item.purchased && styles.strikethrough,
                          ]}
                        >
                          {item.name}
                          {item.quantity ? ` — ${item.quantity}` : ''}
                        </Text>
                        {!!item.recipeTitle && (
                          <Text style={{ color: colors.textMuted, fontSize: 11 }} numberOfLines={1}>
                            For: {item.recipeTitle}
                          </Text>
                        )}
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => removeShoppingItem(item.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Recipe Picker Modal for Meal Planner */}
      <Modal
        visible={Boolean(pickerTarget)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPickerTarget(null)}
      >
        <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
          <View style={[styles.modalTop, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              Choose a Recipe
            </Text>
            <TouchableOpacity onPress={() => setPickerTarget(null)}>
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={{ padding: 14 }}>
            <TextInput
              style={[
                styles.shopInput,
                { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Search recipes..."
              placeholderTextColor={colors.textMuted}
              value={pickerSearch}
              onChangeText={setPickerSearch}
            />
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 30, gap: 8 }}>
            {pickerRecipes.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[
                  styles.pickRow,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                onPress={async () => {
                  try {
                    await assignMealPlan(pickerTarget.dayKey, pickerTarget.slotKey, r);
                    showToast(`Planned "${r.title}"`);
                    setPickerTarget(null);
                  } catch (e) {
                    showToast(e?.message || 'Could not assign meal.', 'error');
                  }
                }}
              >
                <Image source={getRecipeImageSource(r)} style={styles.pickThumb} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{r.title}</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                    {r.cuisine} • {r.totalTime}m • ₱{r.totalCost}
                  </Text>
                </View>
                <Ionicons name="add-circle" size={22} color={colors.primary} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingTop: 14, paddingBottom: 38 },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  authNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  signInMini: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  sectionTitle: { fontSize: 19, fontWeight: '700' },
  genBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
  },
  dayCard: { borderRadius: 18, borderWidth: 1, padding: 14 },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  dayTitle: { fontSize: 17, fontWeight: '700' },
  costBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  slotsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotBox: {
    width: '48.5%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
  },
  slotLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
  slotLabel: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  plannedRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  addSlotBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
  addShopCard: { borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 12 },
  addShopRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  shopInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  addItemBtn: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  shopSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  shopItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  shopCheckArea: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  strikethrough: { textDecorationLine: 'line-through', opacity: 0.5 },
  emptyCard: { borderRadius: 20, borderWidth: 1, padding: 26, alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginTop: 10 },
  emptySub: { fontSize: 13, textAlign: 'center', marginTop: 4, lineHeight: 19 },
  modalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
  },
  pickThumb: { width: 48, height: 48, borderRadius: 10 },
});

