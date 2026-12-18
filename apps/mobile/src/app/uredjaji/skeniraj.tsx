import { frameToPhotoCrop, SCAN_FRAME, type DeviceScanResult, type Size } from '@fixme/shared';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { scanDevice } from '@/lib/api';
import { pickImage, prepareImage } from '@/lib/images';

/** Pozadina oko okvira: providna dok kamera radi, puna boja kad je kadar zamrznut posle slikanja. */
const MASK_LIVE = 'rgba(0,0,0,0.45)';
// tamnoplava, u tonu glavne plave boje aplikacije (#208AEF)
const MASK_FROZEN = '#06182C';

/** Tamna površina oko okvira (gore, dole, levo, desno), da se vidi samo deo u okviru. */
function FrameMask({ color }: { color: string }) {
  const f = SCAN_FRAME;
  const pct = (n: number) => `${n * 100}%` as const;
  return (
    <>
      <View pointerEvents="none" style={[styles.mask, { backgroundColor: color, top: 0, left: 0, right: 0, height: pct(f.top) }]} />
      <View
        pointerEvents="none"
        style={[styles.mask, { backgroundColor: color, top: pct(f.top + f.height), left: 0, right: 0, bottom: 0 }]}
      />
      <View
        pointerEvents="none"
        style={[styles.mask, { backgroundColor: color, top: pct(f.top), height: pct(f.height), left: 0, width: pct(f.left) }]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.mask,
          { backgroundColor: color, top: pct(f.top), height: pct(f.height), left: pct(f.left + f.width), right: 0 },
        ]}
      />
    </>
  );
}

/** Prelazak na formu sa popunjenim poljima; ostalo korisnik unosi ručno. */
function openForm(result: DeviceScanResult) {
  router.replace({
    pathname: '/uredjaji/forma',
    params: {
      scanned: '1',
      category: result.category ?? '',
      brand: result.brand ?? '',
      model: result.model ?? '',
      serialNumber: result.serialNumber ?? '',
    },
  });
}

/** Kamera: QR kod se čita sam, a nalepnica se slika dugmetom. AI čita marku, model i serijski broj. */
export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const handled = useRef(false);
  const camera = useRef<CameraView>(null);
  const viewSize = useRef<Size | null>(null);
  // pre ovoga takePictureAsync ne sme da se zove
  const [ready, setReady] = useState(false);
  // slikan kadar: ostaje na ekranu dok AI čita, kamera se pauzira
  const [frozenUri, setFrozenUri] = useState<string | null>(null);

  /** Vraća živu kameru (posle neuspelog čitanja). */
  function unfreeze() {
    setFrozenUri(null);
    camera.current?.resumePreview().catch(() => undefined);
  }

  async function analyze(request: Parameters<typeof scanDevice>[0]) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await scanDevice(request);
      if (result.found) {
        openForm(result);
        return;
      }
      setMessage(result.note ?? 'Nisam uspeo da pročitam marku i model. Probajte bliže i sa više svetla.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Skeniranje nije uspelo.');
    }
    unfreeze();
    handled.current = false;
    setBusy(false);
  }

  function onBarcode(event: BarcodeScanningResult) {
    if (handled.current || busy || !event.data) return;
    handled.current = true;
    void analyze({ qrText: event.data });
  }

  /** Slika kamerom na ekranu i šalje samo deo unutar okvira. */
  async function takePhoto() {
    if (!camera.current || !ready || busy) return;
    handled.current = true; // dok slikamo, ne čitamo QR
    setBusy(true);
    setMessage(null);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.8 });
      // zamrzni kadar: slika ostaje u okviru, a kamera u pozadini staje
      setFrozenUri(photo.uri);
      camera.current?.pausePreview().catch(() => undefined);
      const view = viewSize.current;
      const crop = view ? frameToPhotoCrop(view, photo) : undefined;
      const image = await prepareImage(photo.uri, 1400, crop);
      await analyze({ image: { base64: image.base64, mediaType: 'image/jpeg' } });
    } catch (e) {
      console.warn('Slikanje nije uspelo', e);
      setMessage('Slikanje nije uspelo. Pokušajte ponovo ili izaberite sliku iz galerije.');
      unfreeze();
      handled.current = false;
      setBusy(false);
    }
  }

  async function fromGallery() {
    if (busy) return;
    handled.current = true; // dok je otvorena galerija, ne čitamo QR
    try {
      const image = await pickImage('library');
      if (image) {
        await analyze({ image: { base64: image.base64, mediaType: 'image/jpeg' } });
        return;
      }
    } catch (e) {
      console.warn('Učitavanje slike nije uspelo', e);
      setMessage('Slika nije mogla da se učita.');
      setBusy(false);
    }
    handled.current = false;
  }

  if (!permission) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator />
      </ThemedView>
    );
  }

  if (!permission.granted) {
    return (
      <ThemedView style={styles.center}>
        <Stack.Screen options={{ title: 'Skeniraj uređaj' }} />
        <ThemedText style={styles.centerText}>
          Da bismo pročitali nalepnicu ili QR kod, potrebna je dozvola za kameru.
        </ThemedText>
        <Button title="Dozvoli kameru" onPress={requestPermission} />
        <Button title="Izaberi sliku iz galerije" variant="secondary" onPress={fromGallery} />
      </ThemedView>
    );
  }

  return (
    <View
      style={styles.container}
      onLayout={(e) => (viewSize.current = { width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      <Stack.Screen options={{ title: 'Skeniraj uređaj' }} />
      <CameraView
        ref={camera}
        style={StyleSheet.absoluteFill}
        facing="back"
        onCameraReady={() => setReady(true)}
        barcodeScannerSettings={{ barcodeTypes: ['qr', 'datamatrix'] }}
        // Ne menjamo ovaj prop dok slikamo: na Androidu promena ponovo pokreće kameru i prekida slikanje.
        // Duplo čitanje sprečava "handled".
        onBarcodeScanned={onBarcode}
      />
      {frozenUri && (
        // isti "cover" prikaz kao pregled kamere, pa se u okviru vidi tačno ono što je bilo na ekranu
        <Image source={{ uri: frozenUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      )}
      <FrameMask color={frozenUri ? MASK_FROZEN : MASK_LIVE} />
      <View style={styles.frame} pointerEvents="none" />

      <SafeAreaView edges={['bottom']} style={styles.bottom}>
        <ThemedView style={styles.panel}>
          {busy ? (
            <View style={styles.row}>
              <ActivityIndicator />
              <ThemedText type="small">Čitam podatke…</ThemedText>
            </View>
          ) : (
            <ThemedText type="small" style={styles.centerText}>
              Namestite nalepnicu sa podacima (najčešće na vratima, sa strane ili pozadi) u okvir i pritisnite
              „Slikaj“. QR kod se čita sam.
            </ThemedText>
          )}
          {message && (
            <ThemedText type="small" style={styles.warning}>
              {message}
            </ThemedText>
          )}
          <Button title="Slikaj nalepnicu" onPress={takePhoto} busy={busy} disabled={!ready} />
          <View style={styles.row}>
            <Button title="Iz galerije" variant="secondary" onPress={fromGallery} disabled={busy} style={styles.flex} />
            <Button
              title="Unesi ručno"
              variant="secondary"
              onPress={() => router.replace('/uredjaji/forma')}
              disabled={busy}
              style={styles.flex}
            />
          </View>
        </ThemedView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'stretch', justifyContent: 'center', padding: Spacing.four, gap: Spacing.three },
  centerText: { textAlign: 'center' },
  frame: {
    position: 'absolute',
    top: `${SCAN_FRAME.top * 100}%`,
    left: `${SCAN_FRAME.left * 100}%`,
    width: `${SCAN_FRAME.width * 100}%`,
    height: `${SCAN_FRAME.height * 100}%`,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.85)',
    borderRadius: Spacing.four,
  },
  mask: { position: 'absolute' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  panel: {
    margin: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.four,
    gap: Spacing.three,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  flex: { flex: 1 },
  warning: { color: '#E08A00', textAlign: 'center' },
});
