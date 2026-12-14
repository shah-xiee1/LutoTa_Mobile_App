import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  Text,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { FavoritesProvider, useFavorites } from './src/context/FavoritesContext';
import { CookbookProvider, useCookbook } from './src/context/CookbookContext';
import { ThemeProvider, useTheme, useResponsive } from './src/context/ThemeContext';
import { LoginScreen } from './src/screens/LoginScreen';
import { SignupScreen } from './src/screens/SignupScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { RecipeListScreen } from './src/screens/RecipeListScreen';
import { BudgetScreen } from './src/screens/BudgetScreen';
import { PantryScreen } from './src/screens/PantryScreen';
import { CookbookScreen } from './src/screens/CookbookScreen';
import { PlannerShoppingScreen } from './src/screens/PlannerShoppingScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { AboutScreen } from './src/screens/AboutScreen';
import { RecipeDetailModal } from './src/components/RecipeDetailModal';
import { DormTipsModal } from './src/components/DormTipsModal';
import { FONTS } from './src/theme/theme';

function MainAppContent() {
  const { user, isGuest, resetGuest, loading } = useAuth();
  const { favorites } = useFavorites();
  const { userPantry, shoppingList } = useCookbook();
  const { colors, isDark } = useTheme();
  const { isWideNav } = useResponsive();

  const [authView, setAuthView] = useState('login'); // 'login' | 'signup'
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'explore' | 'cookbook' | 'planner' | 'profile'
  const [subMode, setSubMode] = useState(null); // null | 'budget' | 'pantry'

  const [exploreParams, setExploreParams] = useState({
    query: '',
    category: 'All',
    sort: 'POPULAR',
    pantryMode: false,
  });

  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [aboutVisible, setAboutVisible] = useState(false);
  const [dormTipsVisible, setDormTipsVisible] = useState(false);

  const pendingShopCount = shoppingList.filter((i) => !i.purchased).length;

  const navigateTab = (tab, params = {}) => {
    setSubMode(null);
    if (tab === 'explore') {
      setExploreParams({
        query: params.query ?? '',
        category: params.category ?? 'All',
        sort: params.sort ?? 'POPULAR',
        pantryMode: Boolean(params.pantryMode),
      });
    }
    setActiveTab(tab);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.centerContainer, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary, fontFamily: FONTS.serif }]}>
          Opening LutoTa Cookbook...
        </Text>
      </SafeAreaView>
    );
  }

  if (!user && !isGuest) {
    if (authView === 'signup') {
      return <SignupScreen onNavigateLogin={() => setAuthView('login')} />;
    }
    return <LoginScreen onNavigateSignup={() => setAuthView('signup')} />;
  }

  const NAV_ITEMS = [
    { id: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
    { id: 'explore', label: 'Explore', icon: 'compass-outline', activeIcon: 'compass' },
    {
      id: 'cookbook',
      label: 'Cookbook',
      icon: 'book-outline',
      activeIcon: 'book',
      badge: favorites.length,
    },
    {
      id: 'planner',
      label: 'Plan & Shop',
      icon: 'calendar-outline',
      activeIcon: 'calendar',
      badge: pendingShopCount,
    },
    { id: 'profile', label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
  ];

  const renderMainScreen = () => {
    if (subMode === 'budget') {
      return (
        <BudgetScreen
          onSelectRecipe={setSelectedRecipe}
          onGoBack={() => setSubMode(null)}
          onOpenTips={() => setDormTipsVisible(true)}
        />
      );
    }

    if (subMode === 'pantry') {
      return (
        <PantryScreen
          onFindRecipes={() =>
            navigateTab('explore', { pantryMode: true, sort: 'PANTRY' })
          }
          onGoBack={() => setSubMode(null)}
          onOpenTips={() => setDormTipsVisible(true)}
        />
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <HomeScreen
            onSelectRecipe={setSelectedRecipe}
            onNavigateTab={navigateTab}
            onOpenBudget={() => setSubMode('budget')}
            onOpenPantry={() => setSubMode('pantry')}
            onOpenTips={() => setDormTipsVisible(true)}
          />
        );
      case 'explore':
        return (
          <RecipeListScreen
            key={`${exploreParams.category}-${exploreParams.sort}-${exploreParams.pantryMode}-${exploreParams.query}`}
            onSelectRecipe={setSelectedRecipe}
            initialSearch={exploreParams.query}
            initialCategory={exploreParams.category}
            initialSort={exploreParams.sort}
            pantryModeActive={exploreParams.pantryMode}
            onClearPantryMode={() =>
              setExploreParams((p) => ({ ...p, pantryMode: false }))
            }
            onOpenBudget={() => setSubMode('budget')}
            onOpenPantry={() => setSubMode('pantry')}
            onOpenTips={() => setDormTipsVisible(true)}
          />
        );
      case 'cookbook':
        return (
          <CookbookScreen
            onSelectRecipe={setSelectedRecipe}
            onExplore={() => navigateTab('explore')}
            onPromptLogin={() => {
              resetGuest();
              setAuthView('login');
            }}
            onOpenTips={() => setDormTipsVisible(true)}
          />
        );
      case 'planner':
        return (
          <PlannerShoppingScreen
            onSelectRecipe={setSelectedRecipe}
            onPromptLogin={() => {
              resetGuest();
              setAuthView('login');
            }}
            onOpenTips={() => setDormTipsVisible(true)}
          />
        );
      case 'profile':
      default:
        return (
          <ProfileScreen
            onOpenAbout={() => setAboutVisible(true)}
            onOpenTips={() => setDormTipsVisible(true)}
            onPromptLogin={() => {
              resetGuest();
              setAuthView('login');
            }}
          />
        );
    }
  };

  return (
    <SafeAreaView style={[styles.safeContainer, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={[styles.appShell, { flexDirection: isWideNav ? 'row' : 'column' }]}>
        {/* Desktop / Wide Tablet Sidebar Rail */}
        {isWideNav && (
          <View
            style={[
              styles.sideRail,
              { backgroundColor: colors.surface, borderRightColor: colors.border },
            ]}
          >
            <View style={styles.railBrand}>
              <View style={[styles.railLogo, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="restaurant" size={20} color={colors.primary} />
              </View>
              <Text style={[styles.railTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
                LutoTa
              </Text>
            </View>

            <View style={{ gap: 6, marginTop: 12 }}>
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id && !subMode;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.railItem,
                      active && { backgroundColor: colors.primarySoft },
                    ]}
                    onPress={() => navigateTab(item.id)}
                  >
                    <Ionicons
                      name={active ? item.activeIcon : item.icon}
                      size={20}
                      color={active ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.railLabel,
                        { color: active ? colors.primary : colors.textSecondary },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {item.badge > 0 && (
                      <View style={[styles.railBadge, { backgroundColor: colors.primary }]}>
                        <Text style={styles.badgeText}>{item.badge}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}

              <View style={[styles.railDivider, { backgroundColor: colors.border }]} />

              <TouchableOpacity
                style={[
                  styles.railItem,
                  subMode === 'budget' && { backgroundColor: colors.primarySoft },
                ]}
                onPress={() => setSubMode('budget')}
              >
                <Ionicons name="wallet-outline" size={19} color={colors.primary} />
                <Text style={[styles.railLabel, { color: colors.text }]}>Budget Mode</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.railItem,
                  subMode === 'pantry' && { backgroundColor: colors.oliveSoft },
                ]}
                onPress={() => setSubMode('pantry')}
              >
                <Ionicons name="basket-outline" size={19} color={colors.olive} />
                <Text style={[styles.railLabel, { color: colors.text }]}>Pantry Mode</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Active Screen */}
        <View style={styles.mainContent}>{renderMainScreen()}</View>

        {/* Mobile Bottom Tab Bar */}
        {!isWideNav && (
          <View
            style={[
              styles.bottomNav,
              { backgroundColor: colors.surface, borderTopColor: colors.border },
            ]}
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id && !subMode;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.navItem}
                  onPress={() => navigateTab(item.id)}
                  activeOpacity={0.75}
                >
                  <View style={{ position: 'relative' }}>
                    <Ionicons
                      name={active ? item.activeIcon : item.icon}
                      size={21}
                      color={active ? colors.primary : colors.textMuted}
                    />
                    {item.badge > 0 && (
                      <View style={[styles.tabBadge, { backgroundColor: colors.primary }]}>
                        <Text style={styles.badgeText}>{item.badge}</Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.navLabel,
                      { color: active ? colors.primary : colors.textMuted },
                      active && { fontWeight: '800' },
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* Modals */}
      <RecipeDetailModal
        visible={Boolean(selectedRecipe)}
        recipe={selectedRecipe}
        onClose={() => setSelectedRecipe(null)}
        onSelectRecipe={(next) => setSelectedRecipe(next)}
        userSelectedIngredients={userPantry}
      />

      <DormTipsModal
        visible={dormTipsVisible}
        onClose={() => setDormTipsVisible(false)}
      />

      <Modal
        visible={aboutVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setAboutVisible(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <View
            style={[
              styles.aboutTop,
              { backgroundColor: colors.surface, borderBottomColor: colors.border },
            ]}
          >
            <Text style={[styles.aboutTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              Project Details
            </Text>
            <TouchableOpacity
              style={[styles.aboutClose, { backgroundColor: colors.surfaceAlt }]}
              onPress={() => setAboutVisible(false)}
            >
              <Ionicons name="close" size={18} color={colors.text} />
            </TouchableOpacity>
          </View>
          <AboutScreen onClose={() => setAboutVisible(false)} />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ThemeProvider>
          <FavoritesProvider>
            <CookbookProvider>
              <MainAppContent />
            </CookbookProvider>
          </FavoritesProvider>
        </ThemeProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeContainer: { flex: 1 },
  appShell: { flex: 1 },
  mainContent: { flex: 1 },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 12, fontSize: 15, fontWeight: '600' },
  sideRail: {
    width: 226,
    borderRightWidth: 1,
    padding: 16,
  },
  railBrand: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6, marginBottom: 8 },
  railLogo: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  railTitle: { fontSize: 22, fontWeight: '700' },
  railItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
  },
  railLabel: { fontSize: 14, fontWeight: '700', flex: 1 },
  railBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  railDivider: { height: 1, marginVertical: 10 },
  bottomNav: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 7,
    paddingBottom: 8,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  navLabel: { fontSize: 10, fontWeight: '600', marginTop: 3 },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  aboutTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  aboutTitle: { fontSize: 17, fontWeight: '700' },
  aboutClose: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
