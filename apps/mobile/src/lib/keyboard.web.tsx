import type { ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';

/** Web: browser sam pomera sadržaj kad se otvori tastatura, pa ovde ne radimo ništa. */
export function KeyboardRoot({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function KeyboardAvoider({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <View style={style}>{children}</View>;
}

export function useKeyboardVisible(): boolean {
  return false;
}

export function KeyboardScroll(props: ScrollViewProps) {
  return <ScrollView {...props} />;
}
