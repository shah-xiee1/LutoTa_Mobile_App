import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useCookbook } from '../context/CookbookContext';
import { useTheme, useResponsive, confirmAction } from '../context/ThemeContext';
import { uploadImageAsync } from '../services/storageService';
import { Header } from '../components/Header';
import { FONTS, cardShadow } from '../theme/theme';

export const ProfileScreen = ({ onOpenAbout, onOpenTips, onPromptLogin }) => {
  const { user, firebaseUser, isAuthenticated, isGuest, logout, updateProfile } = useAuth();
  const { favorites } = useFavorites();
  const { personalRecipes, mealPlans } = useCookbook();
  const { colors, isDark, toggleTheme, showToast } = useTheme();
  const { contentMaxWidth, horizontalPad } = useResponsive();

  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [bioInput, setBioInput] = useState('');

  const dailyBudget = user?.dailyBudget || 75;
  const defaultCookware = user?.defaultCookware || '1 burner';

  const COOKWARE_OPTIONS = ['1 burner', 'Rice cooker', '1 pot / pan', 'Induction stove'];

  const handleToggleEdit = () => {
    if (!editing) {
      setNameInput(user?.name || '');
      setLocationInput(user?.dormLocation || '');
      setBioInput(user?.bio || '');
    }
    setEditing((e) => !e);
  };

  const handleAdjustBudget = (delta) => {
    const next = Math.max(25, Math.min(300, dailyBudget + delta));
    if (isAuthenticated) updateProfile({ dailyBudget: next }).catch(() => {});
  };

  const handleCycleCookware = () => {
    const idx = COOKWARE_OPTIONS.indexOf(defaultCookware);
    const next = COOKWARE_OPTIONS[(idx + 1) % COOKWARE_OPTIONS.length];
    if (isAuthenticated) updateProfile({ defaultCookware: next }).catch(() => {});
  };

  const handleSaveProfile = async () => {
    if (!isAuthenticated) return;
    try {
      await updateProfile({
        name: nameInput.trim() || user?.name || 'Home Chef',
        dormLocation: locationInput.trim() || 'Campus Boarding House',
        bio: bioInput.trim(),
      });
      setEditing(false);
      showToast('Profile updated!');
    } catch (e) {
      showToast(e?.message || 'Could not update profile.', 'error');
    }
  };

  const handleChangeAvatar = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to upload a profile photo.', 'info');
      return;
    }
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('Photo library permission is needed.', 'error');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.35,
        base64: true,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        const asset = res.assets[0];
        const url = await uploadImageAsync(
          {
            uri: asset.uri,
            base64: asset.base64 || null,
            mimeType: asset.mimeType || 'image/jpeg',
          },
          'avatars',
          firebaseUser.uid
        );
        await updateProfile({ avatarUrl: url });
        showToast('Profile photo updated!');
      }
    } catch (e) {
      showToast(e?.message || 'Could not upload avatar.', 'error');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <Header
        title="Chef Profile"
        subtitle="Account, preferences & kitchen stats"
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
        {isGuest && !isAuthenticated && (
          <View
            style={[
              styles.guestCard,
              { backgroundColor: colors.primarySoft, borderColor: colors.primary },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>
                Browsing as Guest
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                Sign in or create an account to save recipes, meal plans, and shopping lists to Firebase.
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.guestBtn, { backgroundColor: colors.primary }]}
              onPress={onPromptLogin}
            >
              <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 13 }}>Sign In</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Profile Identity Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 3) },
          ]}
        >
          <View style={styles.avatarRow}>
            <TouchableOpacity onPress={handleChangeAvatar} style={styles.avatarWrap}>
              {user?.avatarUrl ? (
                <Image source={{ uri: user.avatarUrl }} style={styles.avatarImg} />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="person" size={28} color={colors.primary} />
                </View>
              )}
              {isAuthenticated && (
                <View style={[styles.cameraBadge, { backgroundColor: colors.olive }]}>
                  <Ionicons name="camera" size={12} color="#FFF" />
                </View>
              )}
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={[styles.chefName, { color: colors.text, fontFamily: FONTS.serif }]}>
                {user?.name || 'Guest Chef'}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                {user ? `${user.email} • ${user.dormLocation || 'Home Kitchen'}` : 'Local Guest Session'}
              </Text>
              {!!user?.bio && !editing && (
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 5 }}>
                  {user.bio}
                </Text>
              )}
            </View>

            {isAuthenticated && (
              <TouchableOpacity
                style={[styles.editToggle, { backgroundColor: colors.surfaceAlt }]}
                onPress={handleToggleEdit}
              >
                <Ionicons name={editing ? 'close' : 'create-outline'} size={18} color={colors.text} />
              </TouchableOpacity>
            )}
          </View>

          {editing && (
            <View style={{ marginTop: 14, gap: 10 }}>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Display Name"
                placeholderTextColor={colors.textMuted}
                value={nameInput}
                onChangeText={setNameInput}
              />
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Kitchen / Dorm Location"
                placeholderTextColor={colors.textMuted}
                value={locationInput}
                onChangeText={setLocationInput}
              />
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Short cooking bio..."
                placeholderTextColor={colors.textMuted}
                value={bioInput}
                onChangeText={setBioInput}
              />
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveProfile}
              >
                <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 14 }}>Save Profile</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Stats Row */}
          <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: colors.primary }]}>{favorites.length}</Text>
              <Text style={[styles.statLbl, { color: colors.textSecondary }]}>Favorites</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: colors.olive }]}>{personalRecipes.length}</Text>
              <Text style={[styles.statLbl, { color: colors.textSecondary }]}>My Recipes</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: colors.text }]}>{mealPlans.length}</Text>
              <Text style={[styles.statLbl, { color: colors.textSecondary }]}>Planned</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: colors.text }]}>
                {user?.mealsCookedCount || 0}
              </Text>
              <Text style={[styles.statLbl, { color: colors.textSecondary }]}>Cooked</Text>
            </View>
          </View>
        </View>

        {/* Preferences Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 2) },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
            Kitchen Preferences
          </Text>

          <View style={[styles.prefRow, { borderBottomColor: colors.border }]}>
            <View style={styles.prefLeft}>
              <Ionicons name="wallet-outline" size={20} color={colors.primary} />
              <Text style={[styles.prefLabel, { color: colors.text }]}>Target Meal Budget</Text>
            </View>
            <View style={styles.budgetControls}>
              <TouchableOpacity
                style={[styles.miniStep, { backgroundColor: colors.surfaceAlt }]}
                onPress={() => handleAdjustBudget(-5)}
              >
                <Text style={{ color: colors.text, fontWeight: '800' }}>-</Text>
              </TouchableOpacity>
              <Text style={{ color: colors.primary, fontWeight: '800', minWidth: 46, textAlign: 'center' }}>
                ₱{dailyBudget}
              </Text>
              <TouchableOpacity
                style={[styles.miniStep, { backgroundColor: colors.surfaceAlt }]}
                onPress={() => handleAdjustBudget(5)}
              >
                <Text style={{ color: colors.text, fontWeight: '800' }}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.prefRow, { borderBottomColor: colors.border }]}
            onPress={handleCycleCookware}
          >
            <View style={styles.prefLeft}>
              <Ionicons name="flame-outline" size={20} color={colors.olive} />
              <Text style={[styles.prefLabel, { color: colors.text }]}>Default Cookware</Text>
            </View>
            <View style={[styles.pillValue, { backgroundColor: colors.oliveSoft }]}>
              <Text style={{ color: colors.olive, fontWeight: '800', fontSize: 12 }}>
                {defaultCookware}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={[styles.prefRow, { borderBottomWidth: 0 }]}>
            <View style={styles.prefLeft}>
              <Ionicons name={isDark ? 'moon' : 'sunny-outline'} size={20} color={colors.text} />
              <Text style={[styles.prefLabel, { color: colors.text }]}>Dark Cookbook Mode</Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Actions & About */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 2) },
          ]}
        >
          <TouchableOpacity
            style={[styles.prefRow, { borderBottomColor: colors.border }]}
            onPress={onOpenTips}
          >
            <View style={styles.prefLeft}>
              <Ionicons name="bulb-outline" size={20} color={colors.olive} />
              <Text style={[styles.prefLabel, { color: colors.text }]}>
                Dorm & Single-Burner Tips
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.prefRow, { borderBottomWidth: 0 }]}
            onPress={onOpenAbout}
          >
            <View style={styles.prefLeft}>
              <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
              <Text style={[styles.prefLabel, { color: colors.text }]}>
                Project & Proponents Info
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {isAuthenticated && (
          <TouchableOpacity
            style={[styles.logoutBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}
            onPress={() =>
              confirmAction({
                title: 'Sign Out',
                message: 'Sign out of your LutoTa Cookbook account?',
                confirmText: 'Sign Out',
                onConfirm: logout,
              })
            }
          >
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 14 }}>
              Sign Out
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingTop: 14, paddingBottom: 40 },
  guestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  guestBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 14 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarWrap: { position: 'relative' },
  avatarImg: { width: 62, height: 62, borderRadius: 31 },
  avatarPlaceholder: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chefName: { fontSize: 20, fontWeight: '700' },
  editToggle: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  saveBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    marginTop: 16,
    paddingTop: 14,
  },
  statCell: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 20, fontWeight: '800' },
  statLbl: { fontSize: 11, marginTop: 2, fontWeight: '600' },
  cardTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  prefLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prefLabel: { fontSize: 14, fontWeight: '700' },
  budgetControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniStep: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  pillValue: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 4,
  },
});
