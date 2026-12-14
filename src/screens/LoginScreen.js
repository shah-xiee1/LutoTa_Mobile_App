import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS, cardShadow } from '../theme/theme';

export const LoginScreen = ({ onNavigateSignup }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const { login, resetPassword, continueAsGuest } = useAuth();
  const { colors } = useTheme();

  const handleLogin = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setErrorMsg('');
    setInfoMsg('');
    setIsLoggingIn(true);
    const result = await login(cleanEmail, password);
    setIsLoggingIn(false);

    if (result && !result.success) {
      setErrorMsg(result.error || 'Could not sign in.');
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg('');
    setInfoMsg('');
    const res = await resetPassword(email);
    if (res.success) {
      setInfoMsg('Password reset link sent! Check your email inbox.');
    } else {
      setErrorMsg(res.error);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandHeader}>
            <View style={[styles.logoBadge, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="restaurant" size={30} color={colors.primary} />
            </View>
            <Text style={[styles.brandTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              LutoTa Cookbook
            </Text>
            <Text style={[styles.brandTag, { color: colors.textSecondary }]}>
              Warm home cooking & budget-friendly recipes
            </Text>
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                ...cardShadow(colors, 4),
              },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              Welcome Back
            </Text>
            <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
              Sign in to sync your favorites, personal recipes, meal plans, and shopping list.
            </Text>

            {!!errorMsg && (
              <View style={[styles.alertBox, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} />
                <Text style={[styles.alertText, { color: colors.danger }]}>{errorMsg}</Text>
              </View>
            )}

            {!!infoMsg && (
              <View style={[styles.alertBox, { backgroundColor: colors.oliveSoft, borderColor: colors.olive }]}>
                <Ionicons name="checkmark-circle" size={18} color={colors.olive} />
                <Text style={[styles.alertText, { color: colors.olive }]}>{infoMsg}</Text>
              </View>
            )}

            <Text style={[styles.label, { color: colors.text }]}>Email Address</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
              <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="chef@lutota.ph"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={styles.pwLabelRow}>
              <Text style={[styles.label, { color: colors.text }]}>Password</Text>
              <TouchableOpacity onPress={handleForgotPassword}>
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                  Forgot password?
                </Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.inputWrap, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Enter your password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword((s) => !s)}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
              onPress={handleLogin}
              disabled={isLoggingIn}
              activeOpacity={0.85}
            >
              {isLoggingIn ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Sign In</Text>
              )}
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              <Text style={[styles.dividerText, { color: colors.textMuted }]}>OR</Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            </View>

            <TouchableOpacity
              style={[styles.secondaryBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
              onPress={continueAsGuest}
              activeOpacity={0.85}
            >
              <Ionicons name="compass-outline" size={18} color={colors.text} />
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                Browse Cookbook as Guest
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footerRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
              New to LutoTa?{' '}
            </Text>
            <TouchableOpacity onPress={onNavigateSignup}>
              <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '800' }}>
                Create an Account
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  brandHeader: { alignItems: 'center', marginBottom: 22 },
  logoBadge: {
    width: 66,
    height: 66,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brandTitle: { fontSize: 28, fontWeight: '700' },
  brandTag: { fontSize: 13, marginTop: 4, textAlign: 'center' },
  card: { borderRadius: 24, borderWidth: 1, padding: 22 },
  cardTitle: { fontSize: 22, fontWeight: '700' },
  cardSub: { fontSize: 13, lineHeight: 19, marginTop: 4, marginBottom: 16 },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  alertText: { fontSize: 12, fontWeight: '700', flex: 1 },
  label: { fontSize: 12, fontWeight: '800', marginBottom: 6 },
  pwLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    marginBottom: 14,
  },
  input: { flex: 1, paddingVertical: 12, fontSize: 15 },
  primaryBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 16, gap: 10 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 11, fontWeight: '800' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 13,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
});
