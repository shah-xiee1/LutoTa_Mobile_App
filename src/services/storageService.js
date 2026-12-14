import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from './firebase';

/**
 * Uploads a selected image to Firebase Storage when available, or falls back
 * cleanly to a compressed Firestore-safe data URI on Firebase's free Spark plan.
 */
export async function uploadImageAsync(imageInput, folder, userId) {
  if (!imageInput) return null;

  const uri = typeof imageInput === 'string' ? imageInput : imageInput.uri;
  const base64 = typeof imageInput === 'object' ? imageInput.base64 : null;
  const mimeType =
    (typeof imageInput === 'object' && imageInput.mimeType) || 'image/jpeg';

  if (!uri && !base64) return null;
  if (uri && (uri.startsWith('https://') || uri.startsWith('http://') || uri.startsWith('data:image/'))) {
    return uri;
  }
  if (!userId) {
    throw new Error('You must be signed in to upload images.');
  }

  // Try Firebase Storage first (if Blaze/Storage bucket is enabled)
  if (uri) {
    let blob = null;
    try {
      const response = await fetch(uri);
      blob = await response.blob();
      const extMatch = uri.split('?')[0].match(/\.(jpg|jpeg|png|webp|gif)$/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const storageRef = ref(storage, `${folder}/${userId}/${filename}`);
      const snapshot = await uploadBytes(storageRef, blob, {
        contentType: blob.type || mimeType,
      });
      const downloadUrl = await getDownloadURL(snapshot.ref);
      return downloadUrl;
    } catch (_err) {
      // Fall back to compressed Firestore data URI if Storage isn't enabled on Spark plan
    } finally {
      if (blob && typeof blob.close === 'function') {
        blob.close();
      }
    }
  }

  if (base64) {
    if (base64.length > 750000) {
      throw new Error(
        'Selected image is too large without Firebase Storage enabled. Please choose a smaller photo or paste an image URL.'
      );
    }
    return `data:${mimeType};base64,${base64}`;
  }

  throw new Error(
    'Could not upload image. Please choose a smaller photo or paste an https:// image URL.'
  );
}

export async function deleteImageByUrl(downloadUrl) {
  if (!downloadUrl || !downloadUrl.includes('firebasestorage')) return;
  try {
    const imageRef = ref(storage, downloadUrl);
    await deleteObject(imageRef);
  } catch (_e) {
    // Non-fatal if image was already removed
  }
}
