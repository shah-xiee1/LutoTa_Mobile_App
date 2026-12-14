import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCookbook } from '../context/CookbookContext';
import { useTheme, useResponsive } from '../context/ThemeContext';
import { Header } from '../components/Header';
import { RecipeCard } from '../components/RecipeCard';
import { FONTS, cardShadow } from '../theme/theme';

export const BudgetScreen = ({ onSelectRecipe, onGoBack, onOpenTips }) => {
  const { recipes } = useCookbook();
  const { colors } = useTheme();
  const { contentMaxWidth, horizontalPad, columns } = useResponsive();

  const [budgetScope, setBudgetScope] = useState('PER_SERVING'); // 'PER_SERVING' | 'TOTAL'
  const [maxBudget, setMaxBudget] = useState(60);
  const [selectedMealType, setSelectedMealType] = useState('ALL');
  const [sortBy, setSortBy] = useState('PRICE_ASC');

  const BUDGET_PRESETS =
    budgetScope === 'PER_SERVING' ? [25, 40, 50, 75, 100] : [50, 80, 120, 150, 200];
  const MEAL_TYPES = [
    { id: 'ALL', label: 'All Meals' },
    { id: 'Breakfast', label: 'Almusal' },
    { id: 'Lunch', label: 'Tanghalian' },
    { id: 'Dinner', label: 'Hapunan' },
    { id: 'Snack', label: 'Merienda' },
  ];

  const getComparablePrice = (recipe) => {
    if (budgetScope === 'PER_SERVING') {
      return recipe.costPerServing || (recipe.totalCost || 0) / (recipe.servings || 1);
    }
    return recipe.totalCost || 0;
  };

  const filteredRecipes = useMemo(() => {
    let list = recipes.filter((r) => {
      const price =
        budgetScope === 'PER_SERVING'
          ? r.costPerServing || (r.totalCost || 0) / (r.servings || 1)
          : r.totalCost || 0;
      return price <= maxBudget;
    });
    if (selectedMealType !== 'ALL') {
      list = list.filter((r) => (r.mealType || []).includes(selectedMealType));
    }
    if (sortBy === 'PRICE_ASC') {
      list.sort((a, b) => {
        const pa =
          budgetScope === 'PER_SERVING'
            ? a.costPerServing || (a.totalCost || 0) / (a.servings || 1)
            : a.totalCost || 0;
        const pb =
          budgetScope === 'PER_SERVING'
            ? b.costPerServing || (b.totalCost || 0) / (b.servings || 1)
            : b.totalCost || 0;
        return pa - pb;
      });
    } else {
      list.sort((a, b) => (a.totalTime || 15) - (b.totalTime || 15));
    }
    return list;
  }, [recipes, maxBudget, selectedMealType, sortBy, budgetScope]);

  const avgPerServing = useMemo(() => {
    if (filteredRecipes.length === 0) return 0;
    const sum = filteredRecipes.reduce(
      (acc, r) => acc + (r.costPerServing || (r.totalCost || 0) / (r.servings || 1)),
      0
    );
    return Math.round(sum / filteredRecipes.length);
  }, [filteredRecipes]);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Header
        title="Budget Mode"
        subtitle="Philippine market peso meal calculator"
        showBack={Boolean(onGoBack)}
        onBack={onGoBack}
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
      >
        <View
          style={[
            styles.calcCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              ...cardShadow(colors, 3),
            },
          ]}
        >
          {/* Per Serving vs Total Cost Toggle */}
          <View style={[styles.scopeRow, { backgroundColor: colors.surfaceAlt }]}>
            <TouchableOpacity
              style={[
                styles.scopeBtn,
                budgetScope === 'PER_SERVING' && { backgroundColor: colors.surface },
              ]}
              onPress={() => {
                setBudgetScope('PER_SERVING');
                setMaxBudget(50);
              }}
            >
              <Text
                style={{
                  color: budgetScope === 'PER_SERVING' ? colors.primary : colors.textSecondary,
                  fontWeight: '800',
                  fontSize: 12,
                }}
              >
                Per Serving (₱/head)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.scopeBtn,
                budgetScope === 'TOTAL' && { backgroundColor: colors.surface },
              ]}
              onPress={() => {
                setBudgetScope('TOTAL');
                setMaxBudget(120);
              }}
            >
              <Text
                style={{
                  color: budgetScope === 'TOTAL' ? colors.primary : colors.textSecondary,
                  fontWeight: '800',
                  fontSize: 12,
                }}
              >
                Whole Dish (Total ₱)
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.calcEyebrow, { color: colors.olive }]}>
            {budgetScope === 'PER_SERVING'
              ? 'MAXIMUM COST PER SERVING'
              : 'MAXIMUM TOTAL DISH COST'}
          </Text>

          <View style={styles.stepperRow}>
            <TouchableOpacity
              style={[styles.stepBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              onPress={() => setMaxBudget((b) => Math.max(15, b - 5))}
            >
              <Text style={[styles.stepText, { color: colors.text }]}>- ₱5</Text>
            </TouchableOpacity>

            <View style={styles.valueCenter}>
              <Text style={[styles.bigAmount, { color: colors.primary, fontFamily: FONTS.serif }]}>
                ₱{maxBudget}
              </Text>
              <Text style={[styles.subAmount, { color: colors.textSecondary }]}>
                {filteredRecipes.length} dishes • ~₱{avgPerServing}/serving avg
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.stepBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              onPress={() => setMaxBudget((b) => Math.min(300, b + 5))}
            >
              <Text style={[styles.stepText, { color: colors.text }]}>+ ₱5</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.presetsRow}>
            {BUDGET_PRESETS.map((val) => {
              const active = maxBudget === val;
              return (
                <TouchableOpacity
                  key={val}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceAlt,
                    },
                  ]}
                  onPress={() => setMaxBudget(val)}
                >
                  <Text style={{ color: active ? '#FFF' : colors.text, fontWeight: '800', fontSize: 13 }}>
                    ₱{val}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.disclaimer, { color: colors.textMuted }]}>
            Estimated from typical Philippine palengke & sari-sari store prices; actual costs may vary by location.
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
          <View style={styles.chipRow}>
            {MEAL_TYPES.map((m) => {
              const active = selectedMealType === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? colors.olive : colors.surface,
                      borderColor: active ? colors.olive : colors.border,
                    },
                  ]}
                  onPress={() => setSelectedMealType(m.id)}
                >
                  <Text style={{ color: active ? '#FFF' : colors.text, fontWeight: '700', fontSize: 12 }}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.sortRow}>
          <Text style={[styles.resultsTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
            {budgetScope === 'PER_SERVING'
              ? `Meals Under ₱${maxBudget}/serving`
              : `Dishes Under ₱${maxBudget} Total`}
          </Text>
          <TouchableOpacity
            style={[styles.sortBtn, { backgroundColor: colors.surfaceAlt }]}
            onPress={() => setSortBy((s) => (s === 'PRICE_ASC' ? 'TIME_ASC' : 'PRICE_ASC'))}
          >
            <Ionicons name="swap-vertical" size={14} color={colors.primary} />
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>
              {sortBy === 'PRICE_ASC' ? 'Lowest Price' : 'Fastest Time'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.grid}>
          {filteredRecipes.map((r) => (
            <View
              key={r.id}
              style={{
                width: columns === 3 ? '32%' : columns === 2 ? '48.8%' : '100%',
              }}
            >
              <RecipeCard
                recipe={r}
                onPress={onSelectRecipe}
                keyPrefix={`${budgetScope}_${Math.round(getComparablePrice(r))}`}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingTop: 14, paddingBottom: 36 },
  calcCard: { borderRadius: 22, borderWidth: 1, padding: 18, marginBottom: 14 },
  scopeRow: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  scopeBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 9,
  },
  calcEyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textAlign: 'center' },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 14,
  },
  stepBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  stepText: { fontWeight: '800', fontSize: 14 },
  valueCenter: { alignItems: 'center' },
  bigAmount: { fontSize: 38, fontWeight: '700' },
  subAmount: { fontSize: 12, marginTop: 2 },
  presetsRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, flexWrap: 'wrap' },
  presetChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  disclaimer: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
  },
  chipRow: { flexDirection: 'row', gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 4,
  },
  resultsTitle: { fontSize: 19, fontWeight: '700' },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
});
