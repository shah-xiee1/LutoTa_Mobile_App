import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../context/AuthContext';
import { useCookbook } from '../context/CookbookContext';
import { useTheme, useResponsive } from '../context/ThemeContext';
import { uploadImageAsync } from '../services/storageService';
import { COOKBOOK_CATEGORIES, CUISINES, DIFFICULTY_LEVELS } from '../data/ingredients';
import { FONTS } from '../theme/theme';

const DEFAULT_IMG =
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80';

export const RecipeFormModal = ({ visible, initialRecipe, onClose }) => {
  if (!visible) return null;
  return (
    <RecipeFormContent
      key={initialRecipe?.id || 'new'}
      visible={visible}
      initialRecipe={initialRecipe}
      onClose={onClose}
    />
  );
};

const RecipeFormContent = ({ visible, initialRecipe, onClose }) => {
  const { firebaseUser } = useAuth();
  const { addPersonalRecipe, editPersonalRecipe } = useCookbook();
  const { colors, showToast } = useTheme();
  const { contentMaxWidth } = useResponsive();

  const isEditing = Boolean(initialRecipe?.id);

  const [title, setTitle] = useState(initialRecipe?.title || '');
  const [englishName, setEnglishName] = useState(initialRecipe?.englishName || '');
  const [description, setDescription] = useState(initialRecipe?.description || '');
  const [imageUri, setImageUri] = useState(initialRecipe?.image || '');
  const [pickedAsset, setPickedAsset] = useState(null);
  const [category, setCategory] = useState(initialRecipe?.category || 'Budget Ulam');
  const [cuisine, setCuisine] = useState(initialRecipe?.cuisine || 'Filipino');
  const [difficulty, setDifficulty] = useState(initialRecipe?.difficulty || 'Easy');
  const [prepTime, setPrepTime] = useState(String(initialRecipe?.prepTime ?? 10));
  const [cookTime, setCookTime] = useState(String(initialRecipe?.cookTime ?? 15));
  const [servings, setServings] = useState(String(initialRecipe?.servings ?? 2));
  const [totalCost, setTotalCost] = useState(String(initialRecipe?.totalCost ?? 60));
  const [cookware, setCookware] = useState(initialRecipe?.cookware || '1 Pan / 1 Burner');
  const [dormTip, setDormTip] = useState(initialRecipe?.dormTip || '');
  const [calories, setCalories] = useState(String(initialRecipe?.nutrition?.calories || '320'));
  const [protein, setProtein] = useState(String(initialRecipe?.nutrition?.protein || '18g'));
  const [isPublic, setIsPublic] = useState(Boolean(initialRecipe?.isPublic));

  const [ingredients, setIngredients] = useState(
    initialRecipe?.ingredients?.length
      ? initialRecipe.ingredients.map((i) => ({
          name: i.name || '',
          amount: i.amount !== null && i.amount !== undefined ? String(i.amount) : '',
          unit: i.unit || '',
          cost: String(i.cost ?? 0),
        }))
      : [{ name: '', amount: '1', unit: 'pc', cost: '0' }]
  );
  const [steps, setSteps] = useState(
    initialRecipe?.instructions?.length ? initialRecipe.instructions : ['']
  );

  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handlePickImage = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('Photo library permission is required to upload a photo.', 'error');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 10],
        quality: 0.35,
        base64: true,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        const asset = res.assets[0];
        setPickedAsset({
          uri: asset.uri,
          base64: asset.base64 || null,
          mimeType: asset.mimeType || 'image/jpeg',
        });
        setImageUri(asset.uri);
      }
    } catch (_e) {
      showToast('Could not open image picker.', 'error');
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setErrorMsg('Please enter a recipe title.');
      return;
    }
    const validIngredients = ingredients.filter((i) => i.name.trim().length > 0);
    if (validIngredients.length === 0) {
      setErrorMsg('Add at least one ingredient.');
      return;
    }
    const validSteps = steps.map((s) => s.trim()).filter(Boolean);
    if (validSteps.length === 0) {
      setErrorMsg('Add at least one cooking instruction step.');
      return;
    }

    setErrorMsg('');
    setSaving(true);
    try {
      let finalImageUrl = imageUri.trim() || DEFAULT_IMG;
      if (finalImageUrl && !finalImageUrl.startsWith('http') && !finalImageUrl.startsWith('data:image/')) {
        setUploadingImg(true);
        try {
          finalImageUrl = await uploadImageAsync(
            pickedAsset || finalImageUrl,
            'recipe-images',
            firebaseUser?.uid
          );
        } catch (uploadErr) {
          setUploadingImg(false);
          setSaving(false);
          setErrorMsg(uploadErr.message);
          return;
        }
        setUploadingImg(false);
      }

      const prepNum = Math.max(0, Number(prepTime) || 0);
      const cookNum = Math.max(0, Number(cookTime) || 0);
      const payload = {
        title: title.trim(),
        englishName: englishName.trim(),
        description: description.trim(),
        image: finalImageUrl,
        category,
        categories: Array.from(new Set([category, `${cuisine} Recipes`].filter(Boolean))),
        cuisine,
        difficulty,
        prepTime: prepNum,
        cookTime: cookNum,
        totalTime: prepNum + cookNum || 15,
        servings: Math.max(1, Number(servings) || 1),
        totalCost: Math.max(0, Number(totalCost) || 0),
        cookware: cookware.trim() || '1 Pan',
        dormTip: dormTip.trim(),
        nutrition: {
          calories: calories ? Number(calories) || null : null,
          protein: protein.trim() || null,
        },
        isPublic,
        ingredients: validIngredients.map((i, idx) => ({
          id: i.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_') || `ing_${idx}`,
          name: i.name.trim(),
          amount: i.amount ? Number(i.amount) || null : null,
          unit: i.unit.trim(),
          quantity: `${i.amount ? `${i.amount} ` : ''}${i.unit.trim()}`.trim() || 'to taste',
          cost: Number(i.cost) || 0,
          required: true,
        })),
        instructions: validSteps,
      };

      if (isEditing) {
        await editPersonalRecipe(initialRecipe.id, { ...initialRecipe, ...payload });
        showToast(`Updated "${payload.title}"!`);
      } else {
        await addPersonalRecipe(payload);
        showToast(`Saved "${payload.title}" to your Cookbook!`);
      }
      onClose();
    } catch (e) {
      setErrorMsg(e?.message || 'Failed to save recipe.');
    } finally {
      setSaving(false);
      setUploadingImg(false);
    }
  };

  const categoryOptions = COOKBOOK_CATEGORIES.filter((c) => c.id !== 'All');
  const difficultyOptions = DIFFICULTY_LEVELS.filter((d) => d !== 'All');
  const cuisineOptions = CUISINES.filter((c) => c !== 'All');

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
        <View style={[styles.topBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TouchableOpacity style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]} onPress={onClose}>
            <Ionicons name="close" size={19} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.topTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
            {isEditing ? 'Edit Personal Recipe' : 'New Cookbook Recipe'}
          </Text>
          <TouchableOpacity
            style={[styles.saveChip, { backgroundColor: colors.primary }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={styles.saveChipText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            { maxWidth: Math.min(contentMaxWidth, 820), alignSelf: 'center', width: '100%' },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {!!errorMsg && (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{errorMsg}</Text>
            </View>
          )}

          {/* Photo Picker */}
          <View style={[styles.imageCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Image
              source={{ uri: imageUri || DEFAULT_IMG }}
              style={styles.previewImg}
              resizeMode="cover"
            />
            <View style={styles.imageActions}>
              <TouchableOpacity
                style={[styles.uploadBtn, { backgroundColor: colors.primarySoft }]}
                onPress={handlePickImage}
              >
                <Ionicons name="image-outline" size={18} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 13 }}>
                  {uploadingImg ? 'Uploading...' : 'Choose Photo'}
                </Text>
              </TouchableOpacity>
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: colors.surfaceAlt, borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Or paste photo URL..."
                placeholderTextColor={colors.textMuted}
                value={imageUri}
                onChangeText={(val) => {
                  setPickedAsset(null);
                  setImageUri(val);
                }}
              />
            </View>
          </View>

          {/* Basic Info */}
          <Text style={[styles.label, { color: colors.text }]}>Recipe Title *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
            placeholder="e.g. Lola's Pork Bistek"
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={[styles.label, { color: colors.text }]}>Subtitle / Tagline</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
            placeholder="e.g. Citrus & Soy Pan-Seared Pork"
            placeholderTextColor={colors.textMuted}
            value={englishName}
            onChangeText={setEnglishName}
          />

          <Text style={[styles.label, { color: colors.text }]}>Description</Text>
          <TextInput
            style={[
              styles.input,
              styles.textarea,
              { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
            ]}
            placeholder="Describe the flavors, texture, or story behind this dish..."
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
          />

          {/* Category, Cuisine, Difficulty */}
          <Text style={[styles.label, { color: colors.text }]}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            <View style={styles.chipRow}>
              {categoryOptions.map((c) => {
                const active = category === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.chip, { backgroundColor: active ? colors.primary : colors.surfaceAlt }]}
                    onPress={() => setCategory(c.id)}
                  >
                    <Text style={{ color: active ? '#FFF' : colors.text, fontWeight: '700', fontSize: 12 }}>
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <Text style={[styles.label, { color: colors.text }]}>Cuisine</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            <View style={styles.chipRow}>
              {cuisineOptions.map((c) => {
                const active = cuisine === c;
                return (
                  <TouchableOpacity
                    key={c}
                    style={[styles.chip, { backgroundColor: active ? colors.olive : colors.surfaceAlt }]}
                    onPress={() => setCuisine(c)}
                  >
                    <Text style={{ color: active ? '#FFF' : colors.text, fontWeight: '700', fontSize: 12 }}>
                      {c}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <Text style={[styles.label, { color: colors.text }]}>Difficulty</Text>
          <View style={[styles.chipRow, { marginBottom: 12 }]}>
            {difficultyOptions.map((d) => {
              const active = difficulty === d;
              return (
                <TouchableOpacity
                  key={d}
                  style={[styles.chip, { backgroundColor: active ? colors.primary : colors.surfaceAlt }]}
                  onPress={() => setDifficulty(d)}
                >
                  <Text style={{ color: active ? '#FFF' : colors.text, fontWeight: '700', fontSize: 12 }}>
                    {d}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Numeric Metadata Grid */}
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text }]}>Prep (mins)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                keyboardType="numeric"
                value={prepTime}
                onChangeText={setPrepTime}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text }]}>Cook (mins)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                keyboardType="numeric"
                value={cookTime}
                onChangeText={setCookTime}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text }]}>Servings</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                keyboardType="numeric"
                value={servings}
                onChangeText={setServings}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text }]}>Est. ₱</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                keyboardType="numeric"
                value={totalCost}
                onChangeText={setTotalCost}
              />
            </View>
          </View>

          <View style={styles.row2}>
            <View style={{ flex: 1.5 }}>
              <Text style={[styles.label, { color: colors.text }]}>Cookware</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. 1 Pan / 1 Burner"
                placeholderTextColor={colors.textMuted}
                value={cookware}
                onChangeText={setCookware}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text }]}>Calories</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                keyboardType="numeric"
                placeholder="320"
                placeholderTextColor={colors.textMuted}
                value={calories}
                onChangeText={setCalories}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text }]}>Protein</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                placeholder="18g"
                placeholderTextColor={colors.textMuted}
                value={protein}
                onChangeText={setProtein}
              />
            </View>
          </View>

          <Text style={[styles.label, { color: colors.text }]}>Kitchen / Dorm Tip (Optional)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
            placeholder="Share a quick shortcut or storage tip..."
            placeholderTextColor={colors.textMuted}
            value={dormTip}
            onChangeText={setDormTip}
          />

          {/* Ingredients Builder */}
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              Ingredients *
            </Text>
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: colors.oliveSoft }]}
              onPress={() => setIngredients((prev) => [...prev, { name: '', amount: '', unit: '', cost: '0' }])}
            >
              <Ionicons name="add" size={16} color={colors.olive} />
              <Text style={{ color: colors.olive, fontWeight: '800', fontSize: 12 }}>Add Item</Text>
            </TouchableOpacity>
          </View>

          {ingredients.map((ing, idx) => (
            <View key={idx} style={styles.ingBuilderRow}>
              <TextInput
                style={[
                  styles.input,
                  { flex: 2.2, backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Ingredient"
                placeholderTextColor={colors.textMuted}
                value={ing.name}
                onChangeText={(v) =>
                  setIngredients((prev) => prev.map((it, i) => (i === idx ? { ...it, name: v } : it)))
                }
              />
              <TextInput
                style={[
                  styles.input,
                  { flex: 0.8, backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Qty"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={ing.amount}
                onChangeText={(v) =>
                  setIngredients((prev) => prev.map((it, i) => (i === idx ? { ...it, amount: v } : it)))
                }
              />
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Unit"
                placeholderTextColor={colors.textMuted}
                value={ing.unit}
                onChangeText={(v) =>
                  setIngredients((prev) => prev.map((it, i) => (i === idx ? { ...it, unit: v } : it)))
                }
              />
              {ingredients.length > 1 && (
                <TouchableOpacity
                  onPress={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                  style={{ padding: 6 }}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </TouchableOpacity>
              )}
            </View>
          ))}

          {/* Instructions Builder */}
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: FONTS.serif }]}>
              Instructions *
            </Text>
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: colors.primarySoft }]}
              onPress={() => setSteps((prev) => [...prev, ''])}
            >
              <Ionicons name="add" size={16} color={colors.primary} />
              <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 12 }}>Add Step</Text>
            </TouchableOpacity>
          </View>

          {steps.map((step, idx) => (
            <View key={idx} style={styles.stepRow}>
              <View style={[styles.stepBadge, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12 }}>{idx + 1}</Text>
              </View>
              <TextInput
                style={[
                  styles.input,
                  { flex: 1, minHeight: 54, backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
                ]}
                placeholder={`Step ${idx + 1} instructions...`}
                placeholderTextColor={colors.textMuted}
                multiline
                value={step}
                onChangeText={(v) => setSteps((prev) => prev.map((s, i) => (i === idx ? v : s)))}
              />
              {steps.length > 1 && (
                <TouchableOpacity
                  onPress={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                  style={{ padding: 6 }}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </TouchableOpacity>
              )}
            </View>
          ))}

          {/* Privacy Switch */}
          <View style={[styles.privacyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 14 }}>
                Share with Community
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                {isPublic
                  ? 'Visible to other LutoTa cookbook users.'
                  : 'Private — only visible in your personal cookbook.'}
              </Text>
            </View>
            <Switch
              value={isPublic}
              onValueChange={setIsPublic}
              trackColor={{ false: colors.borderStrong, true: colors.olive }}
              thumbColor="#FFFFFF"
            />
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: colors.primary }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.submitBtnText}>
                {isEditing ? 'Update Recipe' : 'Publish to My Cookbook'}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  closeBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  topTitle: { flex: 1, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  saveChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  saveChipText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
  content: { padding: 16, paddingBottom: 44 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: { fontSize: 13, fontWeight: '700', flex: 1 },
  imageCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden', marginBottom: 14, padding: 10 },
  previewImg: { width: '100%', height: 170, borderRadius: 12, marginBottom: 10 },
  imageActions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
  },
  label: { fontSize: 12, fontWeight: '800', marginBottom: 5, marginTop: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 8 },
  textarea: { minHeight: 74, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  row2: { flexDirection: 'row', gap: 8 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  ingBuilderRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 12,
  },
  submitBtn: { borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 16 },
  submitBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
});

