import { COLORES_CATEGORIA, ICONOS_CATEGORIA, iconoCategoria, ICONO_CATEGORIA_DEFECTO } from './iconos-categoria';
import { EN_US } from '../i18n/en-us';
import { ES_419 } from '../i18n/es-419';

describe('category icons and colors', () => {
  it('uses the chosen icon when it is in the gallery', () => {
    expect(iconoCategoria('pets')).toBe('pets');
  });

  it('shows the generic icon for old categories saved with an image URL', () => {
    expect(iconoCategoria('https://iconos.test/comida.png')).toBe(ICONO_CATEGORIA_DEFECTO);
    expect(iconoCategoria(null)).toBe(ICONO_CATEGORIA_DEFECTO);
  });

  it('has a name in both languages for every icon and color (accessibility: screen readers read it)', () => {
    const keys = [...ICONOS_CATEGORIA.map((i) => `icon.${i}`), ...COLORES_CATEGORIA.map((c) => c.name), 'color.current'];
    for (const key of keys) {
      expect(ES_419[key], `es-419 ${key}`).toBeTruthy();
      expect(EN_US[key], `en-US ${key}`).toBeTruthy();
    }
  });

  it('has no repeated icons or colors', () => {
    expect(new Set(ICONOS_CATEGORIA).size).toBe(ICONOS_CATEGORIA.length);
    expect(new Set(COLORES_CATEGORIA.map((c) => c.hex)).size).toBe(COLORES_CATEGORIA.length);
  });
});
