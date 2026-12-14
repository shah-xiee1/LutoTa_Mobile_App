import React, { useEffect, useState } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export const SkeletonBlock = ({ width = '100%', height = 16, borderRadius = 10, style }) => {
  const { colors } = useTheme();
  const [pulse] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.9, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.pill,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
};

export const RecipeCardSkeleton = () => {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <SkeletonBlock height={170} borderRadius={14} />
      <View style={styles.body}>
        <SkeletonBlock width="70%" height={18} />
        <SkeletonBlock width="48%" height={13} style={{ marginTop: 8 }} />
        <View style={styles.row}>
          <SkeletonBlock width={72} height={24} borderRadius={999} />
          <SkeletonBlock width={68} height={24} borderRadius={999} />
          <SkeletonBlock width={60} height={24} borderRadius={999} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
  },
  body: {
    marginTop: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
});
