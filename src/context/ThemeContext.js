import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  Text,
  StyleSheet,
  Animated,
  useWindowDimensions,
  Alert,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LIGHT_COLORS, DARK_COLORS, cardShadow } from '../theme/theme';
import { useAuth } from './AuthContext';

const THEME_STORAGE_KEY = '@lutota_theme_mode';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const { user, isAuthenticated, updateProfile } = useAuth();
  const [localIsDark, setLocalIsDark] = useState(false);
  const [toast, setToast] = useState(null);
  const [toastOpacity] = useState(() => new Animated.Value(0));
  const toastTimer = useRef(null);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((val) => {
        if (val === 'dark') setLocalIsDark(true);
      })
      .catch(() => {});
  }, []);

  const isDark =
    isAuthenticated && typeof user?.darkMode === 'boolean'
      ? user.darkMode
      : localIsDark;

  const toggleTheme = useCallback(async () => {
    const next = !isDark;
    setLocalIsDark(next);
    await AsyncStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light').catch(() => {});
    if (isAuthenticated && updateProfile) {
      updateProfile({ darkMode: next }).catch(() => {});
    }
  }, [isDark, isAuthenticated, updateProfile]);

  const showToast = useCallback(
    (message, type = 'success') => {
      if (!message) return;
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToast({ message, type });
      toastOpacity.setValue(0);
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();

      toastTimer.current = setTimeout(() => {
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }).start(() => setToast(null));
      }, 2800);
    },
    [toastOpacity]
  );

  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  return (
    <ThemeContext.Provider value={{ colors, isDark, toggleTheme, showToast }}>
      {children}
      {toast && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toastWrap,
            {
              opacity: toastOpacity,
              backgroundColor:
                toast.type === 'error'
                  ? colors.danger
                  : toast.type === 'info'
                  ? colors.text
                  : colors.olive,
              ...cardShadow(colors, 6),
            },
          ]}
        >
          <Ionicons
            name={
              toast.type === 'error'
                ? 'alert-circle'
                : toast.type === 'info'
                ? 'information-circle'
                : 'checkmark-circle'
            }
            size={18}
            color="#FFFFFF"
          />
          <Text style={styles.toastText}>{toast.message}</Text>
        </Animated.View>
      )}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const isTablet = width >= 700 && width < 1024;
  const isMobile = width < 700;
  const columns = isDesktop ? 3 : isTablet ? 2 : 1;
  const contentMaxWidth = isDesktop ? 1160 : isTablet ? 860 : width;
  const horizontalPad = isDesktop ? 28 : isTablet ? 22 : 16;
  const isWideNav = width >= 840;

  return {
    width,
    height,
    isDesktop,
    isTablet,
    isMobile,
    columns,
    contentMaxWidth,
    horizontalPad,
    isWideNav,
  };
}

export function confirmAction({ title, message, confirmText = 'Confirm', onConfirm }) {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.confirm) {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
}

const styles = StyleSheet.create({
  toastWrap: {
    position: 'absolute',
    bottom: 84,
    alignSelf: 'center',
    maxWidth: '90%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
    zIndex: 9999,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
