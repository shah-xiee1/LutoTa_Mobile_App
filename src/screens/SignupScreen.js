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

export const SignupScreen = ({ onNavigateLogin }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dormLocation, setDormLocation] = useState('');
  const [dailyBudget, setDailyBudget] = useState('75');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { signup } = useAuth();
  const { colors } = useTheme();

  const handleSignup = async () => {
    if (!name.trim()) {
      setErrorMsg('Please enter your name or kitchen nickname.');
      return;
    }
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    const budgetVal = Number(dailyBudget);
    if (isNaN(budgetVal) || budgetVal < 20 || budgetVal > 1000) {
      setErrorMsg('Please enter a daily meal budget between ₱20 and ₱1000.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);
    const result = await signup({
      name: name.trim(),
      email: cleanEmail,
      dormLocation: dormLocation.trim() || 'Campus Boarding House',
      dailyBudget: budgetVal,
      password,
    });
    setIsSubmitting(false);

    if (result && !result.success) {
      setErrorMsg(result.error || 'Failed to create account.');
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
            <View style={[styles.logoBadge, { backgroundColor: colors.oliveSoft }]}>
              <Ionicons name="book" size={28} color={colors.olive} />
            </View>
            <Text style={[styles.brandTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              Join LutoTa Cookbook
            </Text>
            <Text style={[styles.brandTag, { color: colors.textSecondary }]}>
              Create your personal digital cookbook in seconds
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
            {!!errorMsg && (
              <View style={[styles.alertBox, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} />
                <Text style={[styles.alertText, { color: colors.danger }]}>{errorMsg}</Text>
              </View>
            )}

            <Text style={[styles.label, { color: colors.text }]}>Full Name / Nickname *</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
              <Ionicons name="person-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="e.g. Chef Marco"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
              />
            </View>

            <Text style={[styles.label, { color: colors.text }]}>Email Address *</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
              <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="you@university.edu.ph"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={styles.row2}>
              <View style={{ flex: 1.4 }}>
                <Text style={[styles.label, { color: colors.text }]}>Kitchen / Dorm</Text>
                <View style={[styles.inputWrap, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    placeholder="Boarding House"
                    placeholderTextColor={colors.textMuted}
                    value={dormLocation}
                    onChangeText={setDormLocation}
                  />
                </View>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.text }]}>Budget / Meal (₱)</Text>
                <View style={[styles.inputWrap, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
                  <TextInput
                    style={[styles.input, { color: colors.text }]}
                    keyboardType="numeric"
                    value={dailyBudget}
                    onChangeText={setDailyBudget}
                  />
                </View>
              </View>
            </View>

            <Text style={[styles.label, { color: colors.text }]}>Password *</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Minimum 6 characters"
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

            <Text style={[styles.label, { color: colors.text }]}>Confirm Password *</Text>
            <View style={[styles.inputWrap, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Repeat password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
              onPress={handleSignup}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Create Account</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.footerRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={onNavigateLogin}>
              <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '800' }}>
                Sign In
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
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  brandHeader: { alignItems: 'center', marginBottom: 18 },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  brandTitle: { fontSize: 26, fontWeight: '700' },
  brandTag: { fontSize: 13, marginTop: 4, textAlign: 'center' },
  card: { borderRadius: 24, borderWidth: 1, padding: 22 },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  alertText: { fontSize: 12, fontWeight: '700', flex: 1 },
  label: { fontSize: 12, fontWeight: '800', marginBottom: 6 },
  row2: { flexDirection: 'row', gap: 10 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    marginBottom: 12,
  },
  input: { flex: 1, paddingVertical: 11, fontSize: 15 },
  primaryBtn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 18 },
});
