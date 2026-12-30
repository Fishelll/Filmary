import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly isDark = signal(initialTheme());

  constructor() {
    this.apply();
  }

  toggle(): void {
    this.isDark.update((dark) => !dark);
    this.apply();
    try {
      localStorage.setItem(STORAGE_KEY, this.isDark() ? 'dark' : 'light');
    } catch {
      // Без сховища тема діє до перезавантаження сторінки.
    }
  }

  private apply(): void {
    document.documentElement.dataset['theme'] = this.isDark() ? 'dark' : 'light';
  }
}

function initialTheme(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return saved === 'dark';
  } catch {
    // За замовчуванням використовуємо темну тему.
  }
  return true;
}

