/** Mala slova i bez dijakritika, da "Veš mašina", "ves masina" i "VEŠ MAŠINA" prolaze isto pravilo. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}
