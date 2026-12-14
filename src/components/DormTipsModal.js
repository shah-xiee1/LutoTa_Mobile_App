import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { FONTS, cardShadow } from '../theme/theme';

export const DormTipsModal = ({ visible, onClose }) => {
  const { colors } = useTheme();

  const TIPS = [
    {
      icon: 'flame-outline',
      title: 'Single-Burner Cooking Strategy',
      points: [
        'Cook rice first in your rice cooker or single pot, then wrap with a clean towel to keep warm while preparing your ulam.',
        'Sauté garlic and onions in the oil from canned goods (like sardines or tuna) to stretch your cooking oil.',
        'One-pot meals (Sopas, Miswa, Monggo) save cooking gas, electricity, and dishwashing time.',
      ],
    },
    {
      icon: 'storefront-outline',
      title: 'Sari-Sari Store & Palengke Hacks',
      points: [
        'Buy produce "patingi-tingi" (1 onion ₱5–₱8, 2 eggs ₱18) instead of bulk when fridge space is tight.',
        'Ask the palengke vendor for a ₱10–₱15 bundle of kangkong or pechay—it doubles meal volume and nutrients instantly.',
        'Tokwa is the ultimate budget protein: ~₱15 per block and works for adobo, sweet & sour, or crispy frying.',
      ],
    },
    {
      icon: 'leaf-outline',
      title: 'Zero-Waste Leftover Rules',
      points: [
        'Cold bahaw (leftover rice) makes the best crispy garlic sinangag because the chilled grains separate cleanly.',
        'Leftover soups (sopas or monggo) thicken overnight—add 1/4 cup water when reheating.',
        'Finely chop crisp kangkong or pechay stems and stir-fry with garlic instead of discarding them.',
      ],
    },
    {
      icon: 'flash-outline',
      title: 'Induction & Electric Stove Safety',
      points: [
        'Boarding houses often share breakers; cook on medium heat to avoid tripping the circuit.',
        'Unplug electric burners and rice cookers immediately after cooking.',
        'Keep a heat-resistant mat or wooden board ready before lifting a hot pot.',
      ],
    },
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
        <View
          style={[
            styles.topBar,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <View style={styles.titleRow}>
            <Ionicons name="bulb" size={20} color={colors.olive} />
            <Text style={[styles.topBarTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              Kitchen & Dorm Survival Guide
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]}
            onPress={onClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={18} color={colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollBody}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.introCard,
              { backgroundColor: colors.oliveSoft, borderColor: colors.olive },
            ]}
          >
            <Text style={[styles.introTitle, { color: colors.olive, fontFamily: FONTS.serif }]}>
              Smart Cooking for Cozy Spaces
            </Text>
            <Text style={[styles.introDesc, { color: colors.textSecondary }]}>
              Cooking with limited cookware and a ₱50–₱80 daily budget? Use these practical Filipino dorm cooking habits.
            </Text>
          </View>

          {TIPS.map((tip, idx) => (
            <View
              key={idx}
              style={[
                styles.tipCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  ...cardShadow(colors, 2),
                },
              ]}
            >
              <View style={styles.tipCardHeader}>
                <View style={[styles.tipIconWrap, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name={tip.icon} size={18} color={colors.primary} />
                </View>
                <Text style={[styles.tipCardTitle, { color: colors.text }]}>{tip.title}</Text>
              </View>
              <View style={styles.pointsList}>
                {tip.points.map((pt, pIdx) => (
                  <View key={pIdx} style={styles.pointRow}>
                    <View style={[styles.bulletDot, { backgroundColor: colors.primary }]} />
                    <Text style={[styles.pointText, { color: colors.textSecondary }]}>{pt}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}

          <TouchableOpacity
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={styles.doneBtnText}>Back to Cookbook</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: { flex: 1 },
  content: { padding: 16, paddingBottom: 36 },
  introCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  introTitle: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  introDesc: { fontSize: 13, lineHeight: 20 },
  tipCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  tipCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  tipIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipCardTitle: { fontSize: 15, fontWeight: '800', flex: 1 },
  pointsList: { gap: 8 },
  pointRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bulletDot: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  pointText: { fontSize: 13, lineHeight: 20, flex: 1 },
  doneBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  doneBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
