import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useCookbook } from '../context/CookbookContext';
import { useFavorites } from '../context/FavoritesContext';
import { useTheme, useResponsive } from '../context/ThemeContext';
import { Header } from '../components/Header';
import { RecipeCard } from '../components/RecipeCard';
import { RecipeCardSkeleton } from '../components/SkeletonLoader';
import { COOKBOOK_CATEGORIES } from '../data/ingredients';
import { getRecipeImageSource } from '../data/recipeImages';
import { FONTS, cardShadow } from '../theme/theme';

export const HomeScreen = ({
  onSelectRecipe,
  onNavigateTab,
  onOpenBudget,
  onOpenPantry,
  onOpenTips,
}) => {
  const { user } = useAuth();
  const { recipes, recipesLoading, recentlyViewedRecipes } = useCookbook();
  const { favorites } = useFavorites();
  const { colors } = useTheme();
  const { contentMaxWidth, horizontalPad, columns } = useResponsive();

  const [search, setSearch] = useState('');

  // Time-of-day personalized welcome
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 11) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  // Deterministic Daily Recipe Inspiration based on current date
  const dailyInspiration = useMemo(() => {
    if (recipes.length === 0) return null;
    const dayIndex = new Date().getDate() % recipes.length;
    return recipes[dayIndex];
  }, [recipes]);

  const featuredRecipes = useMemo(
    () => recipes.filter((r) => r.isFeatured).slice(0, 6),
    [recipes]
  );

  const popularRecipes = useMemo(
    () =>
      [...recipes]
        .sort((a, b) => (b.popularityScore || 0) - (a.popularityScore || 0))
        .slice(0, 6),
    [recipes]
  );

  const trendingRecipes = useMemo(
    () => recipes.filter((r) => r.isTrending).slice(0, 6),
    [recipes]
  );

  const recentRecipes = useMemo(
    () =>
      [...recipes]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 6),
    [recipes]
  );

  const recommendedForBudget = useMemo(() => {
    const target = user?.dailyBudget || 80;
    return recipes
      .filter(
        (r) =>
          (r.costPerServing || (r.totalCost || 0) / (r.servings || 1)) <= target
      )
      .slice(0, 6);
  }, [recipes, user?.dailyBudget]);

  // Search suggestions dropdown
  const searchSuggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q.length < 2) return [];
    return recipes
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.cuisine?.toLowerCase().includes(q) ||
          (r.ingredients || []).some((ing) => ing.name.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [search, recipes]);

  const quickFavorites = useMemo(() => {
    const set = new Set(favorites);
    return recipes.filter((r) => set.has(r.id)).slice(0, 6);
  }, [recipes, favorites]);

  const handleRandomRecipe = () => {
    if (recipes.length === 0) return;
    const pick = recipes[Math.floor(Math.random() * recipes.length)];
    onSelectRecipe(pick);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Header
        title="LutoTa Cookbook"
        subtitle="Affordable Filipino home-cooked recipes"
        onOpenTips={onOpenTips}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.scrollContent,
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
        {/* Personalized Welcome */}
        <View style={styles.welcomeRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.welcomeEyebrow, { color: colors.olive }]}>
              {greeting.toUpperCase()}
            </Text>
            <Text style={[styles.welcomeTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              Kumusta, {user?.name || 'Chef'}!
            </Text>
            <Text style={[styles.welcomeSub, { color: colors.textSecondary }]}>
              Ano ulam natin today? Affordable Filipino meals & market-price estimates.
            </Text>
          </View>
        </View>

        {/* Search Bar with Live Suggestions */}
        <View style={styles.searchSection}>
          <View
            style={[
              styles.searchBar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...cardShadow(colors, 2),
              },
            ]}
          >
            <Ionicons name="search-outline" size={19} color={colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search recipes, ingredients, or cuisine..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={() => {
                onNavigateTab('explore', { query: search });
                setSearch('');
              }}
              returnKeyType="search"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {searchSuggestions.length > 0 && (
            <View
              style={[
                styles.suggestionsBox,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  ...cardShadow(colors, 5),
                },
              ]}
            >
              {searchSuggestions.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.suggestionRow, { borderBottomColor: colors.border }]}
                  onPress={() => {
                    setSearch('');
                    onSelectRecipe(item);
                  }}
                >
                  <Image source={getRecipeImageSource(item)} style={styles.suggestionThumb} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                      {item.title}
                    </Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                      {item.cuisine} • {item.totalTime}m • ₱{item.totalCost}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Daily Recipe Inspiration Hero */}
        {dailyInspiration && (
          <TouchableOpacity
            style={[
              styles.heroCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...cardShadow(colors, 4),
              },
            ]}
            onPress={() => onSelectRecipe(dailyInspiration)}
            activeOpacity={0.9}
          >
            <Image source={getRecipeImageSource(dailyInspiration)} style={styles.heroImg} resizeMode="cover" />
            <View style={styles.heroContent}>
              <View style={[styles.dailyBadge, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="sparkles" size={13} color={colors.primary} />
                <Text style={[styles.dailyBadgeText, { color: colors.primary }]}>
                  DAILY RECIPE INSPIRATION
                </Text>
              </View>
              <Text style={[styles.heroTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                {dailyInspiration.title}
              </Text>
              <Text style={[styles.heroDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                {dailyInspiration.description}
              </Text>
              <View style={styles.heroMetaRow}>
                <Text style={{ color: colors.olive, fontWeight: '800', fontSize: 12 }}>
                  {dailyInspiration.totalTime} mins • Est. ₱{dailyInspiration.totalCost}
                </Text>
                <View style={[styles.cookNowPill, { backgroundColor: colors.primary }]}>
                  <Text style={styles.cookNowText}>View Recipe</Text>
                  <Ionicons name="arrow-forward" size={13} color="#FFF" />
                </View>
              </View>
            </View>
          </TouchableOpacity>
        )}

        {/* Signature LutoTa Quick Tools: Budget Mode, Pantry Mode, Ano Ulam Randomizer */}
        <View style={styles.toolsGrid}>
          <TouchableOpacity
            style={[
              styles.toolCard,
              { backgroundColor: colors.primary, ...cardShadow(colors, 3) },
            ]}
            onPress={onOpenBudget}
            activeOpacity={0.88}
          >
            <View style={styles.toolIconCircle}>
              <Text style={{ color: colors.primary, fontWeight: '900', fontSize: 18 }}>₱</Text>
            </View>
            <Text style={styles.toolTitleLight}>Budget Mode</Text>
            <Text style={styles.toolSubLight}>₱50–₱80 meal finder</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.toolCard,
              {
                backgroundColor: colors.oliveSoft,
                borderColor: colors.olive,
                borderWidth: 1,
                ...cardShadow(colors, 2),
              },
            ]}
            onPress={onOpenPantry}
            activeOpacity={0.88}
          >
            <View style={[styles.toolIconCircle, { backgroundColor: colors.olive }]}>
              <Ionicons name="basket-outline" size={18} color="#FFFFFF" />
            </View>
            <Text style={[styles.toolTitleDark, { color: colors.text }]}>Pantry Mode</Text>
            <Text style={[styles.toolSubDark, { color: colors.olive }]}>Anong meron ka?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.toolCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
                ...cardShadow(colors, 2),
              },
            ]}
            onPress={handleRandomRecipe}
            activeOpacity={0.88}
          >
            <View style={[styles.toolIconCircle, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="shuffle" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.toolTitleDark, { color: colors.text }]}>Ano Ulam?</Text>
            <Text style={[styles.toolSubDark, { color: colors.textSecondary }]}>Surprise me</Text>
          </TouchableOpacity>
        </View>

        {/* Categories Strip (10 Categories) */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
            Browse Categories
          </Text>
          <TouchableOpacity onPress={() => onNavigateTab('explore', { category: 'All' })}>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>See All</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
          <View style={styles.catRow}>
            {COOKBOOK_CATEGORIES.filter((c) => c.id !== 'All').map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.catCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    ...cardShadow(colors, 2),
                  },
                ]}
                onPress={() => onNavigateTab('explore', { category: cat.id })}
                activeOpacity={0.85}
              >
                <View style={[styles.catIconWrap, { backgroundColor: `${cat.color}1A` }]}>
                  <MaterialCommunityIcons name={cat.icon} size={20} color={cat.color} />
                </View>
                <Text style={[styles.catLabel, { color: colors.text }]} numberOfLines={2}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Quick Access to Favorites (when user has saved items) */}
        {quickFavorites.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                Your Saved Favorites
              </Text>
              <TouchableOpacity onPress={() => onNavigateTab('cookbook')}>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                  Open Cookbook
                </Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 22 }}>
              {quickFavorites.map((r) => (
                <RecipeCard key={r.id} recipe={r} compact onPress={onSelectRecipe} />
              ))}
            </ScrollView>
          </>
        )}

        {/* Skeleton Loading or Carousels */}
        {recipesLoading ? (
          <View style={{ flexDirection: columns > 1 ? 'row' : 'column', gap: 14 }}>
            <View style={{ flex: 1 }}>
              <RecipeCardSkeleton />
            </View>
            {columns > 1 && (
              <View style={{ flex: 1 }}>
                <RecipeCardSkeleton />
              </View>
            )}
          </View>
        ) : (
          <>
            {/* Featured Recipes */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                Featured Recipes
              </Text>
              <TouchableOpacity onPress={() => onNavigateTab('explore', { sort: 'POPULAR' })}>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>Explore</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 22 }}>
              {featuredRecipes.map((r) => (
                <RecipeCard key={r.id} recipe={r} compact onPress={onSelectRecipe} />
              ))}
            </ScrollView>

            {/* Popular & Trending */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                Popular & Trending Now
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 22 }}>
              {(trendingRecipes.length > 0 ? trendingRecipes : popularRecipes).map((r) => (
                <RecipeCard key={r.id} recipe={r} compact onPress={onSelectRecipe} />
              ))}
            </ScrollView>

            {/* Recommended for Your Budget */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                Budget Picks (Under ₱{user?.dailyBudget || 80}/serving)
              </Text>
              <TouchableOpacity onPress={onOpenBudget}>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                  Calculator
                </Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 22 }}>
              {recommendedForBudget.map((r) => (
                <RecipeCard key={r.id} recipe={r} compact onPress={onSelectRecipe} />
              ))}
            </ScrollView>

            {/* Recently Added */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                Recently Added
              </Text>
              <TouchableOpacity onPress={() => onNavigateTab('explore', { sort: 'NEWEST' })}>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>View All</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 22 }}>
              {recentRecipes.map((r) => (
                <RecipeCard key={r.id} recipe={r} compact onPress={onSelectRecipe} />
              ))}
            </ScrollView>

            {/* Recently Viewed */}
            {recentlyViewedRecipes.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                    Recently Viewed
                  </Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 24 }}>
                  {recentlyViewedRecipes.map((r) => (
                    <RecipeCard key={r.id} recipe={r} compact onPress={onSelectRecipe} />
                  ))}
                </ScrollView>
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 16, paddingBottom: 34 },
  welcomeRow: { marginBottom: 14 },
  welcomeEyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  welcomeTitle: { fontSize: 26, fontWeight: '700', marginTop: 2 },
  welcomeSub: { fontSize: 13, marginTop: 3 },
  searchSection: { position: 'relative', zIndex: 20, marginBottom: 16 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14 },
  suggestionsBox: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderBottomWidth: 1,
  },
  suggestionThumb: { width: 42, height: 42, borderRadius: 10 },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 18,
  },
  heroImg: { width: '100%', height: 185 },
  heroContent: { padding: 16 },
  dailyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  dailyBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  heroTitle: { fontSize: 22, fontWeight: '700' },
  heroDesc: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  cookNowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  cookNowText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  toolsGrid: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  toolCard: { flex: 1, borderRadius: 18, padding: 13 },
  toolIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  toolTitleLight: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  toolSubLight: { color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 2 },
  toolTitleDark: { fontSize: 14, fontWeight: '800' },
  toolSubDark: { fontSize: 11, marginTop: 2, fontWeight: '600' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 20, fontWeight: '700' },
  catRow: { flexDirection: 'row', gap: 10 },
  catCard: {
    width: 104,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
  },
  catIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  catLabel: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
});
