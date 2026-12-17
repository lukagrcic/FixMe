import { frameToPhotoCrop } from '@fixme/shared';

describe('isecanje okvira sa slike kamere', () => {
  const frame = { left: 0.1, top: 0.2, width: 0.8, height: 0.3 };

  it('ista razmera ekrana i slike: samo se množi', () => {
    const crop = frameToPhotoCrop({ width: 400, height: 800 }, { width: 2000, height: 4000 }, frame, 0);
    expect(crop).toEqual({ originX: 200, originY: 800, width: 1600, height: 1200 });
  });

  it('slika je šira od ekrana: leva i desna strana slike se ne vide', () => {
    // ekran 400x800, slika 3000x4000 -> scale 0.2, slika na ekranu 600x800, 100 tačaka odsečeno levo
    const crop = frameToPhotoCrop({ width: 400, height: 800 }, { width: 3000, height: 4000 }, frame, 0);
    expect(crop).toEqual({ originX: 700, originY: 800, width: 1600, height: 1200 });
  });

  it('margina ne izlazi van slike', () => {
    const crop = frameToPhotoCrop({ width: 400, height: 800 }, { width: 400, height: 800 }, { left: 0, top: 0, width: 1, height: 1 }, 0.1);
    expect(crop).toEqual({ originX: 0, originY: 0, width: 400, height: 800 });
  });
});
