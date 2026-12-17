import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

/** Telefon koji skenira nalepnicu: okvir za fokus i QR kod. */
export function ScanIllustration({ size = 120, color = '#208AEF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Rect x="30" y="8" width="60" height="104" rx="10" stroke={color} strokeWidth="4" />
      <Line x1="52" y1="16" x2="68" y2="16" stroke={color} strokeWidth="4" strokeLinecap="round" />
      {/* uglovi okvira za fokus */}
      <Path d="M40 36 V30 H46 M74 30 H80 V36 M80 76 V82 H74 M46 82 H40 V76" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* QR kod */}
      <Rect x="47" y="37" width="11" height="11" rx="2" fill={color} />
      <Rect x="62" y="37" width="11" height="11" rx="2" fill={color} />
      <Rect x="47" y="52" width="11" height="11" rx="2" fill={color} />
      <Rect x="63" y="53" width="4" height="4" fill={color} />
      <Rect x="69" y="59" width="4" height="4" fill={color} />
      <Rect x="63" y="65" width="4" height="4" fill={color} />
      <Rect x="51" y="67" width="4" height="4" fill={color} />
      {/* linija skeniranja */}
      <Line x1="36" y1="56" x2="84" y2="56" stroke={color} strokeWidth="3" strokeLinecap="round" opacity={0.45} />
      <Circle cx="60" cy="100" r="5" stroke={color} strokeWidth="3" />
    </Svg>
  );
}

/** Formular sa olovkom: ručni unos. */
export function ManualIllustration({ size = 120, color = '#208AEF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Rect x="18" y="14" width="68" height="92" rx="8" stroke={color} strokeWidth="4" />
      <Line x1="30" y1="34" x2="62" y2="34" stroke={color} strokeWidth="4" strokeLinecap="round" />
      <Rect x="30" y="44" width="44" height="10" rx="3" stroke={color} strokeWidth="3" />
      <Line x1="30" y1="66" x2="56" y2="66" stroke={color} strokeWidth="4" strokeLinecap="round" />
      <Rect x="30" y="76" width="44" height="10" rx="3" stroke={color} strokeWidth="3" />
      {/* olovka */}
      <Path d="M78 96 L104 50 L112 55 L86 101 L76 105 Z" stroke={color} strokeWidth="4" strokeLinejoin="round" fill="none" />
      <Line x1="99" y1="59" x2="107" y2="64" stroke={color} strokeWidth="3" />
    </Svg>
  );
}
