import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';

export const Header = ({
  title = 'LutoTa',
  subtitle,
  showBack = false,
  onBack,
  onOpenTips,
  rightAction,
}) => {
  const { colors, isDark, toggleTheme } = useTheme();

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.leftGroup}>
        {showBack ? (
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
            onPress={onBack}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
        ) : (
          <View style={[styles.brandMark, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="restaurant" size={18} color={colors.primary} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.title,
              { color: colors.text, fontFamily: FONTS.serif },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {!!subtitle && (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.rightGroup}>
        {onOpenTips && (
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: colors.oliveSoft }]}
            onPress={onOpenTips}
            accessibilityLabel="Dorm Cooking Tips"
          >
            <Ionicons name="bulb-outline" size={19} color={colors.olive} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}
          onPress={toggleTheme}
          accessibilityLabel="Toggle Dark Mode"
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={18}
            color={colors.text}
          />
        </TouchableOpacity>

        {rightAction}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
