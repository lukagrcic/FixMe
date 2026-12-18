import {
  DeviceInputSchema,
  dueLabel,
  coveredWarrantyMonths,
  maxWarrantyMonths,
  monthGrid,
  monthsText,
  nextWarrantyStep,
  warrantyStatus,
  type WarrantyExtension,
} from '@fixme/shared';

const registration: WarrantyExtension = { kind: 'REGISTRACIJA', extraMonths: 36, deadlineDays: 30, done: 0 };
const service: WarrantyExtension = { kind: 'SERVIS', extraMonths: 12, maxMonths: 60, done: 0 };

describe('produžena garancija', () => {
  it('2+3 uz registraciju: bez registracije važi samo osnovna', () => {
    expect(coveredWarrantyMonths(24, registration)).toBe(24);
    expect(maxWarrantyMonths(24, registration)).toBe(60);
    expect(coveredWarrantyMonths(24, { ...registration, done: 1 })).toBe(60);
  });

  it('2+3 uz registraciju: rok je 30 dana od kupovine', () => {
    const device = { purchaseDate: '2026-12-01', warrantyMonths: 24, warrantyExtension: registration };
    expect(nextWarrantyStep(device, '2026-12-18')).toEqual({
      kind: 'REGISTRACIJA',
      deadline: '2026-12-31',
      daysLeft: 13,
      missed: false,
      addsMonths: 36,
    });
    expect(nextWarrantyStep(device, '2027-01-05')?.missed).toBe(true);
    expect(nextWarrantyStep({ ...device, warrantyExtension: { ...registration, done: 1 } }, '2026-12-18')).toBeNull();
  });

  it('servis u krug: svaki servis pre isteka dodaje godinu, do maksimuma', () => {
    const device = { purchaseDate: '2025-03-10', warrantyMonths: 24, warrantyExtension: service };
    // prvi servis treba pre isteka osnovne garancije
    expect(nextWarrantyStep(device, '2026-12-18')?.deadline).toBe('2027-03-10');

    const afterOne = { ...device, warrantyExtension: { ...service, done: 1 } };
    expect(coveredWarrantyMonths(24, afterOne.warrantyExtension)).toBe(36);
    expect(nextWarrantyStep(afterOne, '2026-12-18')?.deadline).toBe('2028-03-10');

    // posle tri servisa: 24 + 36 = 60, dalje nema
    const full = { ...device, warrantyExtension: { ...service, done: 5 } };
    expect(coveredWarrantyMonths(24, full.warrantyExtension)).toBe(60);
    expect(nextWarrantyStep(full, '2026-12-18')).toBeNull();
  });

  it('status garancije računa sa ispunjenim uslovima', () => {
    const device = { purchaseDate: '2024-01-15', warrantyMonths: 24, warrantyExtension: { ...registration, done: 1 } };
    expect(warrantyStatus(device, '2026-12-18')).toMatchObject({ kind: 'VAZI', endDate: '2029-01-15' });
    expect(warrantyStatus({ ...device, warrantyExtension: registration }, '2026-12-18').kind).toBe('ISTEKLA');
  });

  it('šema: done je podrazumevano 0, uređaj može i bez produženja', () => {
    const parsed = DeviceInputSchema.parse({
      category: 'FRIZIDER',
      warrantyMonths: 24,
      warrantyExtension: { kind: 'REGISTRACIJA', extraMonths: 36 },
    });
    expect(parsed.warrantyExtension?.done).toBe(0);
    expect(DeviceInputSchema.parse({ category: 'FRIZIDER' }).warrantyExtension).toBeUndefined();
  });

  it('piše trajanje na srpskom', () => {
    expect(monthsText(12)).toBe('1 godina');
    expect(monthsText(24)).toBe('2 godine');
    expect(monthsText(60)).toBe('5 godina');
    expect(monthsText(6)).toBe('6 meseci');
  });
});

describe('kalendar', () => {
  it('nedelje počinju ponedeljkom', () => {
    // 1. decembar 2026. je utorak
    const weeks = monthGrid(2026, 12);
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(weeks.at(-1)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
  });

  it('februar prestupne godine ima 29 dana', () => {
    expect(monthGrid(2028, 2).flat().filter(Boolean)).toHaveLength(29);
  });
});

describe('natpis za rok održavanja', () => {
  it('dani, pa nedelje, pa meseci', () => {
    const t = '2026-12-18';
    expect(dueLabel('2026-12-15', t)).toEqual({ label: 'Kasni 3 d.', days: -3 });
    expect(dueLabel('2026-12-18', t).label).toBe('Danas');
    expect(dueLabel('2026-12-19', t).label).toBe('Sutra');
    expect(dueLabel('2026-12-24', t).label).toBe('Za 6 dana');
    expect(dueLabel('2026-12-25', t).label).toBe('> 1 ned.');
    expect(dueLabel('2027-01-01', t).label).toBe('> 2 ned.');
    expect(dueLabel('2027-01-17', t).label).toBe('> 1 mes.');
    expect(dueLabel('2027-04-01', t).label).toBe('> 3 mes.');
  });
});
