import {
  DEVICE_CATEGORY_LABELS,
  formatSerbianDate,
  parseSerbianDate,
  todayIso,
  type DeviceCategory,
  type DeviceInput,
  type UserDevice,
} from '@fixme/shared';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Button } from '@/components/button';
import { pickImage, type PreparedImage } from '@/lib/images';
import { photoUrl } from '@/lib/storage';

import { OptionGroup } from '@/components/option-group';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Najčešće marke u Srbiji, za brz unos jednim dodirom. */
const BRAND_SUGGESTIONS = ['Gorenje', 'Beko', 'Bosch', 'LG', 'Samsung', 'Candy', 'Whirlpool', 'Electrolux'];

/** Trajanje garancije u mesecima. U Srbiji je zakonska saobraznost 2 godine. */
const WARRANTY_LABELS = {
  NEPOZNATO: 'Ne znam',
  '12': '1 godina',
  '24': '2 godine',
  '36': '3 godine',
  '60': '5 godina',
} as const;
type WarrantyChoice = keyof typeof WARRANTY_LABELS;

function warrantyChoice(months: number | undefined): WarrantyChoice {
  const key = String(months);
  return key in WARRANTY_LABELS ? (key as WarrantyChoice) : 'NEPOZNATO';
}

function Field({ label, hint, ...input }: TextInputProps & { label: string; hint?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <TextInput
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        placeholderTextColor={theme.textSecondary}
        {...input}
      />
      {hint && (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      )}
    </View>
  );
}

/** Šta uraditi sa slikom računa pri čuvanju. */
export type ReceiptChange = { kind: 'keep' } | { kind: 'new'; image: PreparedImage } | { kind: 'remove' };

interface DeviceFormProps {
  /** Postojeći uređaj (izmena) ili polja popunjena skeniranjem. */
  initial?: Partial<UserDevice>;
  submitLabel: string;
  /** Vraća poruku greške ili null kad je sačuvano. */
  onSubmit: (input: DeviceInput, receipt: ReceiptChange) => Promise<string | null>;
}

/** Opciona slika računa: dokaz za garanciju. */
function ReceiptPicker({
  existingPath,
  change,
  onChange,
}: {
  existingPath?: string;
  change: ReceiptChange;
  onChange: (change: ReceiptChange) => void;
}) {
  const [existingUrl, setExistingUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (existingPath) void photoUrl(existingPath).then(setExistingUrl);
  }, [existingPath]);

  async function pick(source: 'camera' | 'library') {
    setBusy(true);
    try {
      const image = await pickImage(source);
      if (image) onChange({ kind: 'new', image });
    } finally {
      setBusy(false);
    }
  }

  const preview = change.kind === 'new' ? change.image.uri : change.kind === 'keep' ? existingUrl : null;

  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">Račun (nije obavezno)</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Slika računa služi kao dokaz za garanciju ako se papir izgubi. Vidite je samo vi.
      </ThemedText>
      {preview ? (
        <>
          <Image source={{ uri: preview }} style={styles.receipt} contentFit="contain" />
          <View style={styles.row}>
            <Button title="Zameni" variant="secondary" onPress={() => pick('camera')} busy={busy} style={styles.flex} />
            <Button
              title="Ukloni"
              variant="danger"
              onPress={() => onChange(existingPath ? { kind: 'remove' } : { kind: 'keep' })}
              style={styles.flex}
            />
          </View>
        </>
      ) : (
        <View style={styles.row}>
          <Button title="Slikaj račun" variant="secondary" onPress={() => pick('camera')} busy={busy} style={styles.flex} />
          <Button title="Iz galerije" variant="secondary" onPress={() => pick('library')} disabled={busy} style={styles.flex} />
        </View>
      )}
    </View>
  );
}

/** Forma za ručni unos i izmenu uređaja. */
export function DeviceForm({ initial, submitLabel, onSubmit }: DeviceFormProps) {
  const [category, setCategory] = useState<DeviceCategory>(initial?.category ?? 'VES_MASINA');
  const [brand, setBrand] = useState(initial?.brand ?? '');
  const [model, setModel] = useState(initial?.model ?? '');
  const [nickname, setNickname] = useState(initial?.nickname ?? '');
  const [serialNumber, setSerialNumber] = useState(initial?.serialNumber ?? '');
  const [purchaseDate, setPurchaseDate] = useState(initial?.purchaseDate ? formatSerbianDate(initial.purchaseDate) : '');
  const [warranty, setWarranty] = useState<WarrantyChoice>(warrantyChoice(initial?.warrantyMonths));
  const [receipt, setReceipt] = useState<ReceiptChange>({ kind: 'keep' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const isoDate = purchaseDate.trim() ? parseSerbianDate(purchaseDate) : undefined;
    if (isoDate === null) {
      setError('Datum kupovine upišite kao dan.mesec.godina, npr. 15.03.2024.');
      return;
    }
    if (isoDate && isoDate > todayIso()) {
      setError('Datum kupovine ne može biti u budućnosti.');
      return;
    }
    setBusy(true);
    const message = await onSubmit({
      category,
      brand,
      model,
      nickname,
      serialNumber,
      purchaseDate: isoDate,
      warrantyMonths: warranty === 'NEPOZNATO' ? undefined : Number(warranty),
    }, receipt);
    setBusy(false);
    setError(message);
  }

  return (
    <View style={styles.form}>
      <OptionGroup title="Koji je uređaj?" value={category} labels={DEVICE_CATEGORY_LABELS} onChange={setCategory} />

      <View style={styles.field}>
        <Field label="Marka" placeholder="npr. Gorenje" value={brand} onChangeText={setBrand} autoCapitalize="words" />
        <View style={styles.suggestions}>
          {BRAND_SUGGESTIONS.map((name) => (
            <Pressable key={name} onPress={() => setBrand(name)}>
              <ThemedView type={brand === name ? 'backgroundSelected' : 'backgroundElement'} style={styles.chip}>
                <ThemedText type="small" themeColor={brand === name ? 'text' : 'textSecondary'}>
                  {name}
                </ThemedText>
              </ThemedView>
            </Pressable>
          ))}
        </View>
      </View>

      <Field
        label="Model"
        placeholder="npr. WNEI84APS"
        hint="Piše na nalepnici sa podacima (na vratima, sa strane ili pozadi)."
        value={model}
        onChangeText={setModel}
        autoCapitalize="characters"
      />
      <Field
        label="Naziv (nije obavezno)"
        placeholder="npr. Veš mašina u kupatilu"
        value={nickname}
        onChangeText={setNickname}
      />
      <Field
        label="Serijski broj (nije obavezno)"
        placeholder="S/N"
        value={serialNumber}
        onChangeText={setSerialNumber}
        autoCapitalize="characters"
      />
      <Field
        label="Datum kupovine"
        placeholder="dd.mm.gggg."
        hint="Piše na računu. Treba nam za podsetnik pred istek garancije."
        value={purchaseDate}
        onChangeText={setPurchaseDate}
        keyboardType="numbers-and-punctuation"
      />
      <OptionGroup title="Koliko traje garancija?" value={warranty} labels={WARRANTY_LABELS} onChange={setWarranty} />
      <ReceiptPicker existingPath={initial?.receiptPhotoPath} change={receipt} onChange={setReceipt} />

      {error && (
        <ThemedText type="small" style={styles.error}>
          {error}
        </ThemedText>
      )}

      <Pressable onPress={submit} disabled={busy} style={({ pressed }) => [styles.button, (pressed || busy) && styles.dimmed]}>
        {busy ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <ThemedText type="smallBold" style={styles.buttonText}>
            {submitLabel}
          </ThemedText>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.four },
  field: { gap: Spacing.two },
  input: { minHeight: 48, borderRadius: Spacing.three, paddingHorizontal: Spacing.three, fontSize: 16 },
  row: { flexDirection: 'row', gap: Spacing.two },
  flex: { flex: 1 },
  receipt: { width: '100%', height: 260, borderRadius: Spacing.three, backgroundColor: '#00000010' },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.one, borderRadius: Spacing.three },
  button: {
    backgroundColor: '#208AEF',
    borderRadius: Spacing.three,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#ffffff' },
  error: { color: '#D63B3B' },
  dimmed: { opacity: 0.5 },
});
