import {
  DEVICE_CATEGORY_LABELS,
  maxWarrantyMonths,
  monthsText,
  type DeviceCategory,
  type DeviceInput,
  type UserDevice,
  type WarrantyExtension,
} from '@fixme/shared';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Button } from '@/components/button';
import { DateField } from '@/components/date-field';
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

/** Produžena garancija: nema je, uz registraciju (npr. 2+3) ili uz servis u krug (npr. laptopovi). */
const EXTENSION_LABELS = {
  NEMA: 'Nema',
  REGISTRACIJA: 'Uz registraciju na sajtu',
  SERVIS: 'Uz redovan servis',
} as const;
type ExtensionChoice = keyof typeof EXTENSION_LABELS;

const EXTRA_LABELS = { '12': '+1 godina', '24': '+2 godine', '36': '+3 godine' } as const;
const DEADLINE_LABELS = { '14': '14 dana', '30': '30 dana', '60': '60 dana' } as const;
const MAX_LABELS = { '36': 'do 3 godine', '48': 'do 4 godine', '60': 'do 5 godina' } as const;
const SERVICES_DONE_LABELS = { '0': 'Nijedan', '1': '1', '2': '2', '3': '3' } as const;
const REGISTERED_LABELS = { NE: 'Još nisam', DA: 'Jesam' } as const;

/** Vrednost iz opcija, ili `fallback` ako je u bazi nešto čega nema u ponudi. */
function pick<T extends string>(labels: Record<T, string>, value: number | undefined, fallback: T): T {
  const key = String(value);
  return key in labels ? (key as T) : fallback;
}

/** Podešavanje produžene garancije. Vrednosti se biraju dodirom, bez kucanja. */
function ExtensionEditor({
  baseMonths,
  value,
  onChange,
}: {
  baseMonths: number;
  value: WarrantyExtension | undefined;
  onChange: (value: WarrantyExtension | undefined) => void;
}) {
  const theme = useTheme();
  const kind: ExtensionChoice = value?.kind ?? 'NEMA';

  function setKind(next: ExtensionChoice) {
    if (next === 'NEMA') onChange(undefined);
    else if (next === 'REGISTRACIJA') onChange({ kind: next, extraMonths: 36, deadlineDays: 30, done: 0 });
    else onChange({ kind: next, extraMonths: 12, maxMonths: Math.max(baseMonths + 12, 36), done: 0 });
  }

  return (
    <View style={styles.extension}>
      <OptionGroup
        title="Može li garancija da se produži?"
        value={kind}
        labels={EXTENSION_LABELS}
        onChange={setKind}
      />
      {kind === 'NEMA' && (
        <ThemedText type="small" themeColor="textSecondary">
          Npr. „2+3“: dodatne 3 godine ako napravite nalog kod prodavca u roku od mesec dana, ili laptop kome servis
          pre isteka dodaje godinu garancije.
        </ThemedText>
      )}

      {value?.kind === 'REGISTRACIJA' && (
        <>
          <OptionGroup
            title="Koliko dodaje registracija?"
            value={pick(EXTRA_LABELS, value.extraMonths, '36')}
            labels={EXTRA_LABELS}
            onChange={(v) => onChange({ ...value, extraMonths: Number(v) })}
          />
          <OptionGroup
            title="Rok za registraciju od dana kupovine"
            value={pick(DEADLINE_LABELS, value.deadlineDays, '30')}
            labels={DEADLINE_LABELS}
            onChange={(v) => onChange({ ...value, deadlineDays: Number(v) })}
          />
          <OptionGroup
            title="Da li ste se već registrovali?"
            value={value.done > 0 ? 'DA' : 'NE'}
            labels={REGISTERED_LABELS}
            onChange={(v) => onChange({ ...value, done: v === 'DA' ? 1 : 0 })}
          />
        </>
      )}

      {value?.kind === 'SERVIS' && (
        <>
          <OptionGroup
            title="Koliko dodaje jedan servis?"
            value={pick(EXTRA_LABELS, value.extraMonths, '12')}
            labels={EXTRA_LABELS}
            onChange={(v) => onChange({ ...value, extraMonths: Number(v) })}
          />
          <OptionGroup
            title="Najduža ukupna garancija"
            value={pick(MAX_LABELS, value.maxMonths, '60')}
            labels={MAX_LABELS}
            onChange={(v) => onChange({ ...value, maxMonths: Number(v) })}
          />
          <OptionGroup
            title="Koliko servisa ste već odradili?"
            value={pick(SERVICES_DONE_LABELS, value.done, '0')}
            labels={SERVICES_DONE_LABELS}
            onChange={(v) => onChange({ ...value, done: Number(v) })}
          />
        </>
      )}

      {value && (
        <>
          <Field
            label="Gde se registruje / servisira (nije obavezno)"
            placeholder="npr. sajt prodavca, ovlašćeni servis"
            value={value.where ?? ''}
            onChangeText={(where) => onChange({ ...value, where })}
          />
          <ThemedView type="backgroundElement" style={styles.summary}>
            <ThemedText type="small" style={{ color: theme.text }}>
              Najviše {monthsText(maxWarrantyMonths(baseMonths, value))} garancije ukupno.{' '}
              {value.kind === 'REGISTRACIJA'
                ? 'Podsetićemo vas pre isteka roka za registraciju.'
                : 'Podsetićemo vas na servis pre svakog isteka garancije.'}
            </ThemedText>
          </ThemedView>
        </>
      )}
    </View>
  );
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
  const [purchaseDate, setPurchaseDate] = useState<string | undefined>(initial?.purchaseDate);
  const [warranty, setWarranty] = useState<WarrantyChoice>(warrantyChoice(initial?.warrantyMonths));
  const [extension, setExtension] = useState<WarrantyExtension | undefined>(initial?.warrantyExtension);
  const [receipt, setReceipt] = useState<ReceiptChange>({ kind: 'keep' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const hasWarranty = warranty !== 'NEPOZNATO';
    if (hasWarranty && extension && !purchaseDate) {
      setError('Za produženu garanciju treba datum kupovine (od njega računamo rokove).');
      return;
    }
    setBusy(true);
    const message = await onSubmit({
      category,
      brand,
      model,
      nickname,
      serialNumber,
      purchaseDate,
      warrantyMonths: hasWarranty ? Number(warranty) : undefined,
      // bez osnovne garancije nema ni produženja
      warrantyExtension: hasWarranty ? extension : undefined,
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
      <DateField
        label="Datum kupovine"
        hint="Piše na računu. Treba nam za podsetnik pred istek garancije."
        value={purchaseDate}
        onChange={setPurchaseDate}
      />
      <OptionGroup
        title="Koliko traje osnovna garancija?"
        value={warranty}
        labels={WARRANTY_LABELS}
        onChange={setWarranty}
      />
      {warranty !== 'NEPOZNATO' && (
        <ExtensionEditor baseMonths={Number(warranty)} value={extension} onChange={setExtension} />
      )}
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
  extension: { gap: Spacing.three },
  summary: { padding: Spacing.three, borderRadius: Spacing.three },
});
