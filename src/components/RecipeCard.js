import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFavorites } from '../context/FavoritesContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS, cardShadow } from '../theme/theme';
import { getRecipeImageSource } from '../data/recipeImages';

export const RecipeCard = ({
  recipe,
  onPress,
  matchInfo,
  compact = false,
  style,
  onEdit,
  onDelete,
}) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { colors, showToast } = useTheme();
  const favorited = isFavorite(recipe.id);

  const handleToggleFav = async () => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    try {
      await toggleFavorite(recipe.id);
      showToast(
        favorited ? `Removed "${recipe.title}" from Favorites` : `Saved "${recipe.title}" to Favorites`,
        'info'
      );
    } catch (e) {
      showToast(e?.message || 'Could not update favorite.', 'error');
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          ...cardShadow(colors, 3),
        },
        compact && styles.cardCompact,
        style,
      ]}
      onPress={() => onPress(recipe)}
      activeOpacity={0.88}
    >
      {/* Food Photography */}
      <View style={[styles.imageWrap, compact && styles.imageWrapCompact]}>
        <Image
          source={getRecipeImageSource(recipe)}
          style={styles.image}
          resizeMode="cover"
        />

        {/* Top Badges Overlay */}
        <View style={styles.topOverlay}>
          <View style={[styles.cuisinePill, { backgroundColor: 'rgba(44, 30, 22, 0.72)' }]}>
            <Text style={styles.cuisinePillText}>
              {recipe.cuisine || 'Filipino'}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.heartBtn,
              {
                backgroundColor: favorited ? colors.primary : 'rgba(255, 255, 255, 0.92)',
              },
            ]}
            onPress={handleToggleFav}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={favorited ? 'heart' : 'heart-outline'}
              size={17}
              color={favorited ? '#FFFFFF' : '#2C1E16'}
            />
          </TouchableOpacity>
        </View>

        {/* Bottom Price & Visibility Badge */}
        <View style={styles.bottomOverlay}>
          {recipe.totalCost > 0 && (
            <View style={[styles.priceTag, { backgroundColor: colors.surface }]}>
              <Text style={[styles.priceTagText, { color: colors.primary }]}>
                ₱{recipe.totalCost} total • ~₱{Math.round(recipe.costPerServing || recipe.totalCost / (recipe.servings || 1))}/srv
              </Text>
            </View>
          )}
          {!recipe.isPublic && (
            <View style={[styles.privateBadge, { backgroundColor: colors.olive }]}>
              <Ionicons name="lock-closed" size={11} color="#FFFFFF" />
              <Text style={styles.privateBadgeText}>Private</Text>
            </View>
          )}
        </View>
      </View>

      {/* Body */}
      <View style={styles.body}>
        <View style={styles.categoryRow}>
          <Text style={[styles.categoryLabel, { color: colors.olive }]} numberOfLines={1}>
            {recipe.category || (recipe.categories && recipe.categories[0]) || 'Cookbook'}
          </Text>
          {recipe.ratingAvg > 0 && (
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={12} color={colors.gold} />
              <Text style={[styles.ratingText, { color: colors.textSecondary }]}>
                {recipe.ratingAvg.toFixed(1)}
              </Text>
            </View>
          )}
        </View>

        <Text
          style={[styles.title, { color: colors.text, fontFamily: FONTS.serif }]}
          numberOfLines={1}
        >
          {recipe.title}
        </Text>

        {!!recipe.englishName && (
          <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
            {recipe.englishName}
          </Text>
        )}

        {/* Pantry Match Banner when in Pantry Mode */}
        {matchInfo && (
          <View
            style={[
              styles.matchBanner,
              {
                backgroundColor:
                  matchInfo.matchPercent === 100 ? colors.oliveSoft : colors.primarySoft,
                borderColor:
                  matchInfo.matchPercent === 100 ? colors.olive : colors.primary,
              },
            ]}
          >
            <Text
              style={[
                styles.matchText,
                {
                  color:
                    matchInfo.matchPercent === 100 ? colors.olive : colors.primary,
                },
              ]}
            >
              {matchInfo.matchPercent === 100
                ? `All ${matchInfo.totalCount} ingredients ready`
                : `${matchInfo.matchedCount}/${matchInfo.totalCount} in pantry (${matchInfo.matchPercent}%)`}
            </Text>
            {matchInfo.missingCount > 0 && (
              <Text style={[styles.missingText, { color: colors.textSecondary }]}>
                +₱{matchInfo.missingCost} for {matchInfo.missingCount} missing
              </Text>
            )}
          </View>
        )}

        {/* Meta Pills */}
        <View style={styles.metaRow}>
          <View style={[styles.metaChip, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="time-outline" size={13} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {recipe.totalTime || recipe.prepTime || 15}m
            </Text>
          </View>

          <View style={[styles.metaChip, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="speedometer-outline" size={13} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {recipe.difficulty || 'Easy'}
            </Text>
          </View>

          <View style={[styles.metaChip, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="people-outline" size={13} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {recipe.servings || 1} srv
            </Text>
          </View>
        </View>

        {/* Optional Personal Recipe Actions */}
        {(onEdit || onDelete) && (
          <View style={[styles.ownerActions, { borderTopColor: colors.border }]}>
            {onEdit && (
              <TouchableOpacity
                style={[styles.ownerBtn, { backgroundColor: colors.surfaceAlt }]}
                onPress={() => onEdit(recipe)}
              >
                <Ionicons name="create-outline" size={14} color={colors.text} />
                <Text style={[styles.ownerBtnText, { color: colors.text }]}>Edit</Text>
              </TouchableOpacity>
            )}
            {onDelete && (
              <TouchableOpacity
                style={[styles.ownerBtn, { backgroundColor: colors.dangerSoft }]}
                onPress={() => onDelete(recipe)}
              >
                <Ionicons name="trash-outline" size={14} color={colors.danger} />
                <Text style={[styles.ownerBtnText, { color: colors.danger }]}>Delete</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  cardCompact: {
    width: 248,
    marginRight: 14,
    marginBottom: 4,
  },
  imageWrap: {
    height: 176,
    width: '100%',
    position: 'relative',
  },
  imageWrapCompact: {
    height: 148,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  topOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cuisinePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  cuisinePillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  heartBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  priceTagText: {
    fontSize: 12,
    fontWeight: '800',
  },
  privateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  privateBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    padding: 14,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    flex: 1,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
    marginBottom: 10,
  },
  matchBanner: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  matchText: {
    fontSize: 11,
    fontWeight: '800',
  },
  missingText: {
    fontSize: 11,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  ownerActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  ownerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 10,
  },
  ownerBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
