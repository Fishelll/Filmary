import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  afterEach(() => localStorage.clear());

  it('перемикає тему і запамʼятовує вибір', () => {
    localStorage.setItem('theme', 'light');
    const theme = TestBed.inject(ThemeService);
    theme.toggle();
    expect(theme.isDark()).toBeTrue();
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
  });
});
