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
import { PANTRY_INGREDIENTS } from '../data/ingredients';
import { useCookbook } from '../context/CookbookContext';
import { useTheme, useResponsive } from '../context/ThemeContext';
import { Header } from '../components/Header';
import { FONTS, cardShadow } from '../theme/theme';

export const PantryScreen = ({ onFindRecipes, onGoBack, onOpenTips }) => {
  const { userPantry, updatePantry } = useCookbook();
  const { colors } = useTheme();
  const { contentMaxWidth, horizontalPad } = useResponsive();
  const [search, setSearch] = useState('');

  const toggleIngredient = (id) => {
    if (userPantry.includes(id)) {
      updatePantry(userPantry.filter((item) => item !== id));
    } else {
      updatePantry([...userPantry, id]);
    }
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return PANTRY_INGREDIENTS;
    const q = search.toLowerCase();
    return PANTRY_INGREDIENTS.filter((item) => item.name.toLowerCase().includes(q));
  }, [search]);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Header
        title="Pantry Mode"
        subtitle="Anong meron ka? Match recipes to your shelf"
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
            styles.searchBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search ingredients (e.g. egg, garlic, tofu)..."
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

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.helperChip, { backgroundColor: colors.oliveSoft }]}
            onPress={() =>
              updatePantry([
                'rice',
                'egg',
                'garlic',
                'onion',
                'soy_sauce',
                'vinegar',
                'cooking_oil',
                'salt',
              ])
            }
          >
            <Text style={{ color: colors.olive, fontWeight: '800', fontSize: 12 }}>
              Select Dorm Staples
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.helperChip, { backgroundColor: colors.surfaceAlt }]}
            onPress={() => updatePantry([])}
          >
            <Text style={{ color: colors.textSecondary, fontWeight: '700', fontSize: 12 }}>
              Clear All
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.grid}>
          {filtered.map((item) => {
            const selected = userPantry.includes(item.id);
            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.pill,
                  {
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                    ...cardShadow(colors, 1),
                  },
                ]}
                onPress={() => toggleIngredient(item.id)}
                activeOpacity={0.82}
              >
                <Text style={{ fontSize: 18 }}>{item.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: selected ? '#FFFFFF' : colors.text,
                      fontWeight: '700',
                      fontSize: 13,
                    }}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={{
                      color: selected ? 'rgba(255,255,255,0.8)' : colors.textMuted,
                      fontSize: 11,
                    }}
                  >
                    ~₱{item.estPrice}
                  </Text>
                </View>
                <Ionicons
                  name={selected ? 'checkmark-circle' : 'add-circle-outline'}
                  size={18}
                  color={selected ? '#FFFFFF' : colors.textMuted}
                />
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[styles.findBtn, { backgroundColor: colors.olive }]}
          onPress={onFindRecipes}
          activeOpacity={0.88}
        >
          <Ionicons name="sparkles" size={18} color="#FFFFFF" />
          <Text style={[styles.findBtnText, { fontFamily: FONTS.sans }]}>
            Match Recipes ({userPantry.length} Selected)
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingTop: 14, paddingBottom: 38 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14 },
  actionRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  helperChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  pill: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    padding: 11,
  },
  findBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    paddingVertical: 15,
    marginTop: 22,
  },
  findBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
