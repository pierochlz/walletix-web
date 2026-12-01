import { TestBed } from '@angular/core/testing';
import { leerTema, iconoTema, TemaService } from './tema.service';

describe('theme (US37)', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset['theme'];
  });

  it('starts in light and applies the theme to <html> and saves it', async () => {
    const service = TestBed.inject(TemaService);
    expect(service.theme()).toBe('light');
    service.setTheme('dark');
    TestBed.tick();
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('walletix_theme')).toBe('dark');
  });

  it('remembers the saved theme and ignores invalid values', () => {
    localStorage.setItem('walletix_theme', 'auto');
    expect(leerTema()).toBe('auto');
    localStorage.setItem('walletix_theme', 'purple');
    expect(leerTema()).toBe('light');
    const service = TestBed.inject(TemaService);
    service.setTheme('purple' as never);
    expect(service.theme()).toBe('light');
  });

  it('has an icon for each theme', () => {
    expect(iconoTema('light')).toBe('light_mode');
    expect(iconoTema('dark')).toBe('dark_mode');
    expect(iconoTema('auto')).toBe('brightness_auto');
  });
});
