import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

interface OptionGroupProps<T extends string> {
  title: string;
  value: T;
  labels: Record<T, string>;
  onChange: (value: T) => void;
}

/** Grupa dugmića za izbor jedne opcije (pitanje iz ankete). */
export function OptionGroup<T extends string>({ title, value, labels, onChange }: OptionGroupProps<T>) {
  const options = Object.keys(labels) as T[];
  return (
    <View style={styles.group}>
      <ThemedText type="smallBold">{title}</ThemedText>
      <View style={styles.options}>
        {options.map((option) => {
          const selected = option === value;
          return (
            <Pressable key={option} onPress={() => onChange(option)}>
              <ThemedView
                type={selected ? 'backgroundSelected' : 'backgroundElement'}
                style={[styles.chip, selected && styles.chipSelected]}>
                <ThemedText type="small" themeColor={selected ? 'text' : 'textSecondary'}>
                  {labels[option]}
                </ThemedText>
              </ThemedView>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipSelected: { borderColor: '#208AEF' },
});
