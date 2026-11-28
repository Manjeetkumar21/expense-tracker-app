import { File } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';

const AVATAR_BUCKET = 'avatars';
const MAX_AVATAR_BYTES = 1024 * 1024;
const AVATAR_MAX_EDGE = 512;

async function readFileBytes(uri: string): Promise<ArrayBuffer> {
  const file = new File(uri);
  return file.arrayBuffer();
}

async function prepareAvatarImage(sourceUri: string): Promise<{ uri: string; contentType: string }> {
  let compress = 0.82;
  let lastUri = sourceUri;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const manipulated = await ImageManipulator.manipulateAsync(
      sourceUri,
      [{ resize: { width: AVATAR_MAX_EDGE, height: AVATAR_MAX_EDGE } }],
      {
        compress,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    lastUri = manipulated.uri;
    const bytes = await readFileBytes(manipulated.uri);

    if (bytes.byteLength <= MAX_AVATAR_BYTES) {
      return { uri: manipulated.uri, contentType: 'image/jpeg' };
    }

    compress -= 0.18;
  }

  const finalBytes = await readFileBytes(lastUri);
  if (finalBytes.byteLength > MAX_AVATAR_BYTES) {
    const sizeMb = (finalBytes.byteLength / (1024 * 1024)).toFixed(1);
    throw new Error(`Image is still ${sizeMb} MB after compression. Choose a smaller photo (max 1 MB).`);
  }

  return { uri: lastUri, contentType: 'image/jpeg' };
}

export async function pickAndUploadAvatar(userId: string): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Allow photo library access to choose a profile picture.');
  }

  const pickerResult = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });

  if (pickerResult.canceled || !pickerResult.assets[0]) {
    return null;
  }

  const asset = pickerResult.assets[0];

  let prepared: { uri: string; contentType: string };
  try {
    prepared = await prepareAvatarImage(asset.uri);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not read the selected image.';
    throw new Error(message);
  }

  const objectPath = `${userId}/avatar.jpg`;
  const fileBytes = await readFileBytes(prepared.uri);

  const { error: uploadError } = await supabase.storage.from(AVATAR_BUCKET).upload(objectPath, fileBytes, {
    upsert: true,
    contentType: prepared.contentType,
    cacheControl: '3600',
  });

  if (uploadError) {
    if (uploadError.message.toLowerCase().includes('payload too large')) {
      throw new Error('Image exceeds the 1 MB storage limit. Try a smaller photo.');
    }
    throw new Error(uploadError.message);
  }

  const { data: publicUrlData } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(objectPath);
  const cacheBust = Date.now();
  return `${publicUrlData.publicUrl}?v=${cacheBust}`;
}