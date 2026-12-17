import type { CropRect } from '@fixme/shared';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export interface PreparedImage {
  /** Lokalna putanja smanjene slike (za prikaz). */
  uri: string;
  /** JPEG kao base64, bez "data:" prefiksa (za slanje backendu ili Supabase Storage). */
  base64: string;
}

/**
 * Opciono iseca deo slike (`crop`), smanjuje je na najviše `maxWidth` piksela širine i pakuje kao JPEG.
 * Manje podataka, brži AI.
 */
export async function prepareImage(uri: string, maxWidth = 1024, crop?: CropRect): Promise<PreparedImage> {
  const context = ImageManipulator.manipulate(uri);
  if (crop) context.crop(crop);
  // ne uvećavamo malu sliku, samo smanjujemo
  context.resize({ width: crop ? Math.min(maxWidth, crop.width) : maxWidth });
  const image = await context.renderAsync();
  const result = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
  if (!result.base64) throw new Error('Slika nije mogla da se obradi.');
  return { uri: result.uri, base64: result.base64 };
}

/** Slikanje kamerom ili izbor iz galerije. Vraća null ako korisnik odustane ili ne da dozvolu. */
export async function pickImage(source: 'camera' | 'library'): Promise<PreparedImage | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return null;

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9 };
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets[0]) return null;
  return prepareImage(result.assets[0].uri, 1400);
}
