import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { FONTS, cardShadow } from '../theme/theme';

export const AboutScreen = ({ onClose }) => {
  const { colors } = useTheme();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.heroCard,
          { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 3) },
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="restaurant" size={28} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.text, fontFamily: FONTS.serif }]}>
          LutoTa Digital Cookbook
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Budget-Friendly Filipino & Global Recipes for Students and Home Cooks
        </Text>
        <View style={[styles.badge, { backgroundColor: colors.oliveSoft }]}>
          <Text style={{ color: colors.olive, fontWeight: '800', fontSize: 11 }}>
            BSIT Capstone Project • v2.0 + Firebase
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border, ...cardShadow(colors, 2) },
        ]}
      >
        <Text style={[styles.cardHeader, { color: colors.text, fontFamily: FONTS.serif }]}>
          Project & Proponents
        </Text>
        <Text style={[styles.infoLine, { color: colors.textSecondary }]}>
          <Text style={{ fontWeight: '800', color: colors.text }}>Course:</Text> BSIT (Bachelor of Science in Information Technology)
        </Text>
        <Text style={[styles.infoLine, { color: colors.textSecondary }]}>
          <Text style={{ fontWeight: '800', color: colors.text }}>Instructor:</Text> Jomar Llevado
        </Text>
        <Text style={[styles.infoLine, { color: colors.textSecondary }]}>
          <Text style={{ fontWeight: '800', color: colors.text }}>Stack:</Text> React Native, Expo, Firebase Auth, Cloud Firestore & Storage
        </Text>
        <Text style={[styles.infoLine, { color: colors.textSecondary }]}>
          <Text style={{ fontWeight: '800', color: colors.text }}>Contact:</Text> moreno.shahanamae@gmail.com
        </Text>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {[
          {
            name: 'Moreno, Shahanna Mae',
            role: 'Project Manager / Mobile Developer',
            task: 'Schedules, task assignment, core app screens, Expo setup',
          },
          {
            name: 'Go, Franz Clyde Rian S.',
            role: 'UI/UX Designer / Documentation',
            task: 'Figma wireframes, high-fidelity prototypes, visual design',
          },
          {
            name: 'Pagtalunan, Harvey Lloyd D.',
            role: 'Mobile Developer / Tester',
            task: 'Feature implementation, testing, bug tracking, user feedback',
          },
        ].map((m, idx) => (
          <View
            key={idx}
            style={[styles.memberBox, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
          >
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 14 }}>{m.name}</Text>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12, marginTop: 1 }}>
              {m.role}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>
              {m.task}
            </Text>
          </View>
        ))}
      </View>

      {onClose && (
        <TouchableOpacity
          style={[styles.closeBtn, { backgroundColor: colors.primary }]}
          onPress={onClose}
        >
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 14 }}>Back to Profile</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 36 },
  heroCard: { borderRadius: 20, borderWidth: 1, padding: 20, alignItems: 'center', marginBottom: 14 },
  iconBox: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 13, textAlign: 'center', marginTop: 4, lineHeight: 19 },
  badge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, marginTop: 10 },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 14 },
  cardHeader: { fontSize: 18, fontWeight: '700', marginBottom: 10 },
  infoLine: { fontSize: 13, lineHeight: 20, marginBottom: 4 },
  divider: { height: 1, marginVertical: 12 },
  memberBox: { borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 8 },
  closeBtn: { borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
});
