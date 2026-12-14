import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCookbook } from '../context/CookbookContext';
import { useTheme, useResponsive } from '../context/ThemeContext';
import { Header } from '../components/Header';
import { RecipeCard } from '../components/RecipeCard';
import { RecipeCardSkeleton } from '../components/SkeletonLoader';
import { COOKBOOK_CATEGORIES, DIFFICULTY_LEVELS, CUISINES } from '../data/ingredients';
import { computePantryMatch } from '../utils/recipeUtils';
import { FONTS } from '../theme/theme';

export const RecipeListScreen = ({
  onSelectRecipe,
  initialSearch = '',
  initialCategory = 'All',
  initialSort = 'POPULAR',
  pantryModeActive = false,
  onClearPantryMode,
  onOpenBudget,
  onOpenPantry,
  onOpenTips,
}) => {
  const { recipes, recipesLoading, userPantry } = useCookbook();
  const { colors } = useTheme();
  const { contentMaxWidth, horizontalPad, columns } = useResponsive();

  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [difficulty, setDifficulty] = useState('All');
  const [maxTime, setMaxTime] = useState('ALL'); // 'ALL' | '15' | '30' | '45'
  const [cuisine, setCuisine] = useState('All');
  const [sortBy, setSortBy] = useState(pantryModeActive ? 'PANTRY' : initialSort);
  const [showFilters, setShowFilters] = useState(false);

  const recipesWithMatch = useMemo(() => {
    return recipes.map((r) => ({
      recipe: r,
      matchInfo: userPantry.length > 0 ? computePantryMatch(r, userPantry) : null,
    }));
  }, [recipes, userPantry]);

  const filtered = useMemo(() => {
    let list = [...recipesWithMatch];

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        ({ recipe: r }) =>
          r.title.toLowerCase().includes(q) ||
          r.englishName?.toLowerCase().includes(q) ||
          r.cuisine?.toLowerCase().includes(q) ||
          (r.ingredients || []).some((ing) => ing.name.toLowerCase().includes(q))
      );
    }

    if (category !== 'All') {
      list = list.filter(
        ({ recipe: r }) =>
          r.category === category ||
          (r.categories && r.categories.includes(category)) ||
          (r.mealType && r.mealType.includes(category))
      );
    }

    if (difficulty !== 'All') {
      list = list.filter(({ recipe: r }) => r.difficulty === difficulty);
    }

    if (cuisine !== 'All') {
      list = list.filter(({ recipe: r }) => r.cuisine === cuisine);
    }

    if (maxTime !== 'ALL') {
      const limitMins = Number(maxTime);
      list = list.filter(({ recipe: r }) => (r.totalTime || r.prepTime || 15) <= limitMins);
    }

    if (sortBy === 'PANTRY') {
      list.sort((a, b) => (b.matchInfo?.matchPercent || 0) - (a.matchInfo?.matchPercent || 0));
    } else if (sortBy === 'POPULAR') {
      list.sort((a, b) => (b.recipe.popularityScore || 0) - (a.recipe.popularityScore || 0));
    } else if (sortBy === 'NEWEST') {
      list.sort(
        (a, b) =>
          new Date(b.recipe.createdAt).getTime() - new Date(a.recipe.createdAt).getTime()
      );
    } else if (sortBy === 'TIME_ASC') {
      list.sort(
        (a, b) => (a.recipe.totalTime || 15) - (b.recipe.totalTime || 15)
      );
    } else if (sortBy === 'PRICE_ASC') {
      list.sort((a, b) => (a.recipe.totalCost || 0) - (b.recipe.totalCost || 0));
    }

    return list;
  }, [recipesWithMatch, search, category, difficulty, cuisine, maxTime, sortBy]);

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setDifficulty('All');
    setCuisine('All');
    setMaxTime('ALL');
    setSortBy('POPULAR');
    if (onClearPantryMode) onClearPantryMode();
  };

  const SORT_OPTIONS = [
    { id: 'POPULAR', label: 'Popular' },
    { id: 'NEWEST', label: 'Newest' },
    { id: 'TIME_ASC', label: 'Fastest' },
    { id: 'PRICE_ASC', label: 'Lowest ₱' },
    { id: 'PANTRY', label: 'Pantry Match' },
  ];

  const TIME_OPTIONS = [
    { id: 'ALL', label: 'Any Time' },
    { id: '15', label: '≤ 15 min' },
    { id: '30', label: '≤ 30 min' },
    { id: '45', label: '≤ 45 min' },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Header
        title="Explore Cookbook"
        subtitle={`${filtered.length} recipes matching your taste`}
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
        {/* Search + Filter Toggle + Quick Mode Links */}
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchBar,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search dish or ingredient..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterToggleBtn,
              {
                backgroundColor: showFilters ? colors.primary : colors.surface,
                borderColor: showFilters ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setShowFilters((s) => !s)}
          >
            <Ionicons
              name="options-outline"
              size={19}
              color={showFilters ? '#FFFFFF' : colors.text}
            />
          </TouchableOpacity>
        </View>

        {/* Quick LutoTa Mode Switches */}
        <View style={styles.modeStrip}>
          <TouchableOpacity
            style={[styles.modePill, { backgroundColor: colors.primarySoft }]}
            onPress={onOpenBudget}
          >
            <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 12 }}>
              ₱ Budget Calculator
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modePill, { backgroundColor: colors.oliveSoft }]}
            onPress={onOpenPantry}
          >
            <Ionicons name="basket-outline" size={14} color={colors.olive} />
            <Text style={{ color: colors.olive, fontWeight: '800', fontSize: 12 }}>
              Pantry ({userPantry.length})
            </Text>
          </TouchableOpacity>

          {(category !== 'All' || difficulty !== 'All' || cuisine !== 'All' || maxTime !== 'ALL' || search) && (
            <TouchableOpacity
              style={[styles.modePill, { backgroundColor: colors.surfaceAlt }]}
              onPress={resetFilters}
            >
              <Text style={{ color: colors.textSecondary, fontWeight: '700', fontSize: 12 }}>
                Reset Filters
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Category Horizontal Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          <View style={styles.chipRow}>
            {COOKBOOK_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setCategory(cat.id)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : colors.text,
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Expandable Filter Panel: Difficulty, Time, Cuisine */}
        {showFilters && (
          <View
            style={[
              styles.filterPanel,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.filterHeading, { color: colors.text }]}>Difficulty</Text>
            <View style={[styles.chipRow, { marginBottom: 10 }]}>
              {DIFFICULTY_LEVELS.map((d) => {
                const active = difficulty === d;
                return (
                  <TouchableOpacity
                    key={d}
                    style={[
                      styles.smallChip,
                      { backgroundColor: active ? colors.primary : colors.surfaceAlt },
                    ]}
                    onPress={() => setDifficulty(d)}
                  >
                    <Text style={{ color: active ? '#FFF' : colors.text, fontSize: 12, fontWeight: '700' }}>
                      {d}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.filterHeading, { color: colors.text }]}>Preparation Time</Text>
            <View style={[styles.chipRow, { marginBottom: 10 }]}>
              {TIME_OPTIONS.map((t) => {
                const active = maxTime === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    style={[
                      styles.smallChip,
                      { backgroundColor: active ? colors.olive : colors.surfaceAlt },
                    ]}
                    onPress={() => setMaxTime(t.id)}
                  >
                    <Text style={{ color: active ? '#FFF' : colors.text, fontSize: 12, fontWeight: '700' }}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.filterHeading, { color: colors.text }]}>Cuisine</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chipRow}>
                {CUISINES.map((c) => {
                  const active = cuisine === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      style={[
                        styles.smallChip,
                        { backgroundColor: active ? colors.primary : colors.surfaceAlt },
                      ]}
                      onPress={() => setCuisine(c)}
                    >
                      <Text style={{ color: active ? '#FFF' : colors.text, fontSize: 12, fontWeight: '700' }}>
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Sort Strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          <View style={styles.chipRow}>
            {SORT_OPTIONS.map((opt) => {
              const active = sortBy === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[
                    styles.sortChip,
                    {
                      backgroundColor: active ? colors.olive : colors.surfaceAlt,
                    },
                  ]}
                  onPress={() => setSortBy(opt.id)}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : colors.textSecondary,
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Results Grid */}
        {recipesLoading ? (
          <View style={styles.grid}>
            {[1, 2, 3].map((k) => (
              <View
                key={k}
                style={{ width: columns === 1 ? '100%' : `${100 / columns - 2}%` }}
              >
                <RecipeCardSkeleton />
              </View>
            ))}
          </View>
        ) : filtered.length === 0 ? (
          <View
            style={[
              styles.emptyState,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search-outline" size={34} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              No matching recipes found
            </Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Try clearing a filter or searching for another ingredient.
            </Text>
            <TouchableOpacity
              style={[styles.resetBtn, { backgroundColor: colors.primary }]}
              onPress={resetFilters}
            >
              <Text style={styles.resetBtnText}>Show All Recipes</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.grid}>
            {filtered.map(({ recipe, matchInfo }) => (
              <View
                key={recipe.id}
                style={{
                  width:
                    columns === 3
                      ? '32%'
                      : columns === 2
                      ? '48.8%'
                      : '100%',
                }}
              >
                <RecipeCard
                  recipe={recipe}
                  matchInfo={pantryModeActive || sortBy === 'PANTRY' ? matchInfo : null}
                  onPress={onSelectRecipe}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingTop: 14, paddingBottom: 36 },
  searchRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14 },
  filterToggleBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  filterPanel: { borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 12 },
  filterHeading: { fontSize: 12, fontWeight: '800', marginBottom: 6 },
  smallChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  sortChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  emptyState: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    marginTop: 10,
  },
  emptyTitle: { fontSize: 19, fontWeight: '700', marginTop: 10 },
  emptySub: { fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 16 },
  resetBtn: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 12 },
  resetBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
});
