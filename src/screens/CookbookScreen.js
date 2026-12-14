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
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useCookbook } from '../context/CookbookContext';
import { useTheme, useResponsive, confirmAction } from '../context/ThemeContext';
import { Header } from '../components/Header';
import { RecipeCard } from '../components/RecipeCard';
import { RecipeFormModal } from '../components/RecipeFormModal';
import { FONTS, cardShadow } from '../theme/theme';

export const CookbookScreen = ({
  onSelectRecipe,
  onExplore,
  onPromptLogin,
  onOpenTips,
  initialSubTab = 'favorites',
}) => {
  const { isAuthenticated } = useAuth();
  const { favorites } = useFavorites();
  const {
    recipes,
    personalRecipes,
    collections,
    removePersonalRecipe,
    createCollection,
    deleteCollection,
  } = useCookbook();
  const { colors, showToast } = useTheme();
  const { contentMaxWidth, horizontalPad, columns } = useResponsive();

  const [subTab, setSubTab] = useState(initialSubTab); // 'favorites' | 'personal' | 'collections'
  const [sortFav, setSortFav] = useState('SAVED'); // 'SAVED' | 'PRICE'
  const [formVisible, setFormVisible] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState(null);

  const [newColName, setNewColName] = useState('');
  const [activeCollectionId, setActiveCollectionId] = useState(null);

  const favoriteRecipes = useMemo(() => {
    const favSet = new Set(favorites);
    const list = recipes.filter((r) => favSet.has(r.id));
    if (sortFav === 'PRICE') {
      list.sort((a, b) => (a.totalCost || 0) - (b.totalCost || 0));
    }
    return list;
  }, [recipes, favorites, sortFav]);

  const activeCollection = useMemo(
    () => collections.find((c) => c.id === activeCollectionId) || null,
    [collections, activeCollectionId]
  );

  const activeCollectionRecipes = useMemo(() => {
    if (!activeCollection) return [];
    const set = new Set(activeCollection.recipeIds || []);
    return recipes.filter((r) => set.has(r.id));
  }, [activeCollection, recipes]);

  const handleOpenCreate = () => {
    if (!isAuthenticated) {
      showToast('Please sign in to create personal recipes.', 'info');
      onPromptLogin?.();
      return;
    }
    setEditingRecipe(null);
    setFormVisible(true);
  };

  const handleDeletePersonal = (recipe) => {
    confirmAction({
      title: 'Delete Recipe',
      message: `Are you sure you want to delete "${recipe.title}" from your cookbook?`,
      confirmText: 'Delete',
      onConfirm: async () => {
        try {
          await removePersonalRecipe(recipe.id);
          showToast(`Deleted "${recipe.title}"`, 'info');
        } catch (e) {
          showToast(e?.message || 'Failed to delete recipe.', 'error');
        }
      },
    });
  };

  const handleCreateCollection = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to create collections.', 'info');
      return;
    }
    if (!newColName.trim()) {
      showToast('Enter a collection name first.', 'error');
      return;
    }
    try {
      await createCollection(newColName);
      setNewColName('');
      showToast('Collection created!');
    } catch (e) {
      showToast(e?.message || 'Failed to create collection.', 'error');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Header
        title="My Cookbook"
        subtitle="Saved favorites, personal dishes & collections"
        onOpenTips={onOpenTips}
        rightAction={
          <TouchableOpacity
            style={[styles.addHeaderBtn, { backgroundColor: colors.primary }]}
            onPress={handleOpenCreate}
          >
            <Ionicons name="add" size={18} color="#FFF" />
            <Text style={styles.addHeaderText}>New</Text>
          </TouchableOpacity>
        }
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
        {/* Segmented Control */}
        <View
          style={[
            styles.segmentBar,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          {[
            { id: 'favorites', label: `Favorites (${favoriteRecipes.length})` },
            { id: 'personal', label: `My Recipes (${personalRecipes.length})` },
            { id: 'collections', label: `Collections (${collections.length})` },
          ].map((tab) => {
            const active = subTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.segmentBtn,
                  active && { backgroundColor: colors.surface, ...cardShadow(colors, 1) },
                ]}
                onPress={() => {
                  setSubTab(tab.id);
                  setActiveCollectionId(null);
                }}
              >
                <Text
                  style={{
                    color: active ? colors.primary : colors.textSecondary,
                    fontWeight: '800',
                    fontSize: 12,
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* TAB 1: FAVORITES */}
        {subTab === 'favorites' && (
          <>
            <View style={styles.subHeader}>
              <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600' }}>
                {isAuthenticated ? 'Synced with your Firebase account' : 'Saved locally in Guest mode'}
              </Text>
              <TouchableOpacity
                style={[styles.sortPill, { backgroundColor: colors.surfaceAlt }]}
                onPress={() => setSortFav((s) => (s === 'SAVED' ? 'PRICE' : 'SAVED'))}
              >
                <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>
                  Sort: {sortFav === 'SAVED' ? 'Saved' : 'Lowest ₱'}
                </Text>
              </TouchableOpacity>
            </View>

            {favoriteRecipes.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="heart-outline" size={38} color={colors.primary} />
                <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                  No Favorites Yet
                </Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  Tap the heart icon on any recipe to save it to your digital cookbook.
                </Text>
                <TouchableOpacity
                  style={[styles.ctaBtn, { backgroundColor: colors.primary }]}
                  onPress={onExplore}
                >
                  <Text style={styles.ctaBtnText}>Explore Recipes</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.grid}>
                {favoriteRecipes.map((r) => (
                  <View
                    key={r.id}
                    style={{
                      width: columns === 3 ? '32%' : columns === 2 ? '48.8%' : '100%',
                    }}
                  >
                    <RecipeCard recipe={r} onPress={onSelectRecipe} />
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        {/* TAB 2: PERSONAL RECIPES */}
        {subTab === 'personal' && (
          <>
            {!isAuthenticated ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="lock-closed-outline" size={34} color={colors.olive} />
                <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                  Sign In for Personal Cookbook
                </Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  Create, edit, and upload your own recipes with private cloud storage.
                </Text>
                <TouchableOpacity
                  style={[styles.ctaBtn, { backgroundColor: colors.primary }]}
                  onPress={onPromptLogin}
                >
                  <Text style={styles.ctaBtnText}>Sign In / Register</Text>
                </TouchableOpacity>
              </View>
            ) : personalRecipes.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="book-outline" size={36} color={colors.primary} />
                <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                  Your Personal Cookbook is Empty
                </Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  Add family recipes, dorm experiments, or signature dishes—private by default.
                </Text>
                <TouchableOpacity
                  style={[styles.ctaBtn, { backgroundColor: colors.primary }]}
                  onPress={handleOpenCreate}
                >
                  <Text style={styles.ctaBtnText}>+ Add Personal Recipe</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.grid}>
                {personalRecipes.map((r) => (
                  <View
                    key={r.id}
                    style={{
                      width: columns === 3 ? '32%' : columns === 2 ? '48.8%' : '100%',
                    }}
                  >
                    <RecipeCard
                      recipe={r}
                      onPress={onSelectRecipe}
                      onEdit={(rec) => {
                        setEditingRecipe(rec);
                        setFormVisible(true);
                      }}
                      onDelete={handleDeletePersonal}
                    />
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        {/* TAB 3: COLLECTIONS */}
        {subTab === 'collections' && (
          <>
            {!isAuthenticated ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="folder-open-outline" size={36} color={colors.olive} />
                <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                  Organize Recipes in Collections
                </Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  Sign in to group dishes into custom collections like &ldquo;Exam Week&rdquo; or &ldquo;Party&rdquo;.
                </Text>
                <TouchableOpacity
                  style={[styles.ctaBtn, { backgroundColor: colors.primary }]}
                  onPress={onPromptLogin}
                >
                  <Text style={styles.ctaBtnText}>Sign In</Text>
                </TouchableOpacity>
              </View>
            ) : activeCollection ? (
              <View>
                <TouchableOpacity
                  style={styles.backColRow}
                  onPress={() => setActiveCollectionId(null)}
                >
                  <Ionicons name="arrow-back" size={18} color={colors.primary} />
                  <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 13 }}>
                    All Collections
                  </Text>
                </TouchableOpacity>
                <Text style={[styles.colHeaderTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                  {activeCollection.name}
                </Text>
                {activeCollectionRecipes.length === 0 ? (
                  <Text style={{ color: colors.textSecondary, marginTop: 10 }}>
                    No recipes in this collection yet. Open any recipe and tap &ldquo;Save to Collection&rdquo;.
                  </Text>
                ) : (
                  <View style={[styles.grid, { marginTop: 12 }]}>
                    {activeCollectionRecipes.map((r) => (
                      <View
                        key={r.id}
                        style={{
                          width: columns === 3 ? '32%' : columns === 2 ? '48.8%' : '100%',
                        }}
                      >
                        <RecipeCard recipe={r} onPress={onSelectRecipe} />
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ) : (
              <View>
                <View style={styles.createColRow}>
                  <TextInput
                    style={[
                      styles.colInput,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                    placeholder="New collection (e.g. Exam Week Meals)"
                    placeholderTextColor={colors.textMuted}
                    value={newColName}
                    onChangeText={setNewColName}
                  />
                  <TouchableOpacity
                    style={[styles.createColBtn, { backgroundColor: colors.olive }]}
                    onPress={handleCreateCollection}
                  >
                    <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 13 }}>Create</Text>
                  </TouchableOpacity>
                </View>

                {collections.length === 0 ? (
                  <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Ionicons name="albums-outline" size={34} color={colors.textMuted} />
                    <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                      No Collections Yet
                    </Text>
                    <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                      Create your first collection above, then add recipes from any recipe details page.
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: 10 }}>
                    {collections.map((col) => (
                      <TouchableOpacity
                        key={col.id}
                        style={[
                          styles.colCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            ...cardShadow(colors, 2),
                          },
                        ]}
                        onPress={() => setActiveCollectionId(col.id)}
                      >
                        <View style={[styles.colIconBox, { backgroundColor: colors.primarySoft }]}>
                          <Ionicons name="bookmarks" size={20} color={colors.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>
                            {col.name}
                          </Text>
                          <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                            {col.recipeIds.length}{' '}
                            {col.recipeIds.length === 1 ? 'recipe' : 'recipes'}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() =>
                            confirmAction({
                              title: 'Delete Collection',
                              message: `Remove collection "${col.name}"?`,
                              confirmText: 'Delete',
                              onConfirm: () => deleteCollection(col.id),
                            })
                          }
                          style={{ padding: 6 }}
                        >
                          <Ionicons name="trash-outline" size={18} color={colors.danger} />
                        </TouchableOpacity>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <RecipeFormModal
        visible={formVisible}
        initialRecipe={editingRecipe}
        onClose={() => {
          setFormVisible(false);
          setEditingRecipe(null);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingTop: 14, paddingBottom: 38 },
  addHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addHeaderText: { color: '#FFF', fontWeight: '800', fontSize: 12 },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 12,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sortPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  emptyCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyTitle: { fontSize: 20, fontWeight: '700', marginTop: 12, textAlign: 'center' },
  emptySub: { fontSize: 13, textAlign: 'center', marginTop: 6, marginBottom: 16, lineHeight: 19 },
  ctaBtn: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 },
  ctaBtnText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  createColRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  colInput: { flex: 1, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 },
  createColBtn: { paddingHorizontal: 16, justifyContent: 'center', borderRadius: 14 },
  colCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
  },
  colIconBox: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  backColRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  colHeaderTitle: { fontSize: 22, fontWeight: '700' },
});

