import { Injectable, computed, signal } from '@angular/core';
import { SavedMovie } from '../models/movie';

const STORAGE_KEY = 'filmary.watchlist';

@Injectable({ providedIn: 'root' })
export class WatchlistService {
  private readonly items = signal<SavedMovie[]>(read());

  readonly movies = this.items.asReadonly();
  readonly count = computed(() => this.items().length);
  private readonly ids = computed(() => new Set(this.items().map((movie) => movie.id)));

  has(id: number): boolean {
    return this.ids().has(id);
  }

  toggle(movie: SavedMovie): void {
    const next = this.has(movie.id)
      ? this.items().filter((item) => item.id !== movie.id)
      : [pick(movie), ...this.items()];
    this.items.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Сховище недоступне: список працюватиме до закриття вкладки.
    }
  }
}

function pick(movie: SavedMovie): SavedMovie {
  const { id, title, poster_path, release_date, vote_average, vote_count } = movie;
  return { id, title, poster_path, release_date, vote_average, vote_count };
}

function read(): SavedMovie[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
