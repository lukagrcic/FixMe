import type { ReactNode } from 'react';
import type { ScrollViewProps, StyleProp, ViewStyle } from 'react-native';
import {
  KeyboardAvoidingView,
  KeyboardAwareScrollView,
  KeyboardProvider,
  useKeyboardState,
} from 'react-native-keyboard-controller';

/**
 * Tastatura isto na Androidu i iOS-u, i na ekranima sa tabovima i u steku sa zaglavljem.
 * `automaticOffset` meri pravi položaj ekrana, pa ne treba ručno računati visinu zaglavlja ili tabova.
 */
export function KeyboardRoot({ children }: { children: ReactNode }) {
  // Bez ovih opcija paket na Androidu isključuje prikaz "od ivice do ivice":
  // gore i dole se pojave bele sistemske trake, a meni sa tabovima se podigne.
  return (
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent preserveEdgeToEdge>
      {children}
    </KeyboardProvider>
  );
}

export function KeyboardAvoider({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <KeyboardAvoidingView behavior="padding" automaticOffset style={style}>
      {children}
    </KeyboardAvoidingView>
  );
}

export function useKeyboardVisible(): boolean {
  return useKeyboardState((state) => state.isVisible);
}

/** ScrollView za forme: sam doskroluje do polja u koje se kuca, da ga tastatura ne prekrije. */
export function KeyboardScroll(props: ScrollViewProps) {
  return <KeyboardAwareScrollView bottomOffset={24} {...props} />;
}
