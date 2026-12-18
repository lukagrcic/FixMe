import type { DeviceCategory } from '@fixme/shared';
import { StyleSheet, Text, View } from 'react-native';

/** Boja i sličica po vrsti uređaja: ista u listi uređaja, održavanju i na kartici. */
export const CATEGORY_STYLE: Record<DeviceCategory, { color: string; icon: string }> = {
  VES_MASINA: { color: '#208AEF', icon: '🧺' },
  SUDOMASINA: { color: '#12A594', icon: '🍽️' },
  FRIZIDER: { color: '#8E4EC6', icon: '🧊' },
  DRUGO: { color: '#8A8F98', icon: '🔧' },
};

/** Krug sa sličicom uređaja, u boji vrste uređaja. */
export function DeviceIcon({ category, size = 40 }: { category: DeviceCategory; size?: number }) {
  const { color, icon } = CATEGORY_STYLE[category];
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: `${color}26`, borderColor: `${color}66` },
      ]}>
      <Text style={{ fontSize: size * 0.5, lineHeight: size * 0.62 }}>{icon}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
