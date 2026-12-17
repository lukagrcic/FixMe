import {
  DeviceInputSchema,
  deviceTitle,
  dueStatus,
  nextDueAfterDone,
  sortByDue,
  formatSerbianDate,
  parseSerbianDate,
  warrantyEndDate,
  warrantyStatus,
} from '@fixme/shared';

describe('uređaji (zajednička logika)', () => {
  it('čita datum u srpskom formatu', () => {
    expect(parseSerbianDate('15.03.2024.')).toBe('2024-03-15');
    expect(parseSerbianDate('5.3.2024')).toBe('2024-03-05');
    expect(parseSerbianDate(' 29. 2. 2024. ')).toBe('2024-02-29');
    expect(parseSerbianDate('31.02.2024.')).toBeNull();
    expect(parseSerbianDate('2024-03-15')).toBeNull();
    expect(parseSerbianDate('')).toBeNull();
  });

  it('formatira ISO datum', () => {
    expect(formatSerbianDate('2024-03-05')).toBe('05.03.2024.');
  });

  it('računa kraj garancije, i na kraju meseca', () => {
    expect(warrantyEndDate('2024-03-15', 24)).toBe('2026-03-15');
    expect(warrantyEndDate('2024-01-31', 1)).toBe('2024-02-29');
    expect(warrantyEndDate('2023-11-30', 3)).toBe('2024-02-29');
    expect(warrantyEndDate('2024-12-10', 0)).toBe('2024-12-10');
  });

  it('određuje stanje garancije', () => {
    expect(warrantyStatus({}, '2026-12-17')).toEqual({ kind: 'NEPOZNATO' });
    expect(warrantyStatus({ purchaseDate: '2024-03-15' }, '2026-12-17')).toEqual({ kind: 'NEPOZNATO' });
    expect(warrantyStatus({ purchaseDate: '2024-03-15', warrantyMonths: 24 }, '2026-12-17').kind).toBe('ISTEKLA');
    expect(warrantyStatus({ purchaseDate: '2025-01-10', warrantyMonths: 24 }, '2026-12-17')).toEqual({
      kind: 'ISTICE_USKORO',
      endDate: '2027-01-10',
      daysLeft: 24,
    });
    expect(warrantyStatus({ purchaseDate: '2026-06-01', warrantyMonths: 24 }, '2026-12-17').kind).toBe('VAZI');
  });

  it('prazna polja u unosu postaju undefined', () => {
    const parsed = DeviceInputSchema.parse({ category: 'FRIZIDER', brand: '  ', model: ' RK6192 ' });
    expect(parsed).toEqual({ category: 'FRIZIDER', brand: undefined, model: 'RK6192' });
    expect(DeviceInputSchema.safeParse({ category: 'FRIZIDER', warrantyMonths: 300 }).success).toBe(false);
  });

  it('pravi naziv za prikaz', () => {
    expect(deviceTitle({ category: 'FRIZIDER', nickname: 'Frižider u kuhinji' })).toBe('Frižider u kuhinji');
    expect(deviceTitle({ category: 'FRIZIDER', brand: 'Gorenje', model: 'RK6192' })).toBe('Gorenje RK6192');
    expect(deviceTitle({ category: 'VES_MASINA' })).toBe('Veš mašina');
  });
});

describe('održavanje (zajednička logika)', () => {
  it('posle odrađenog održavanja pomera rok', () => {
    expect(nextDueAfterDone('2026-12-17', 30)).toBe('2027-01-16');
  });

  it('određuje koliko je rok blizu', () => {
    expect(dueStatus('2026-12-10', '2026-12-17')).toEqual({ kind: 'KASNI', days: 7 });
    expect(dueStatus('2026-12-17', '2026-12-17')).toEqual({ kind: 'DANAS' });
    expect(dueStatus('2026-12-20', '2026-12-17')).toEqual({ kind: 'USKORO', days: 3 });
    expect(dueStatus('2027-02-01', '2026-12-17').kind).toBe('KASNIJE');
  });

  it('najbliži rok je prvi u listi', () => {
    const sorted = sortByDue([
      { title: 'Bubanj', nextDue: '2027-01-16' },
      { title: 'Filter', nextDue: '2026-12-20' },
      { title: 'Fioka', nextDue: '2026-12-20' },
    ]);
    expect(sorted.map((t) => t.title)).toEqual(['Filter', 'Fioka', 'Bubanj']);
  });
});
