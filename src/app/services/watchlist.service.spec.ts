import { TestBed } from '@angular/core/testing';
import { WatchlistService } from './watchlist.service';

const movie = {
  id: 7, title: 'Тіні', poster_path: null, release_date: '2024-01-01', vote_average: 8, vote_count: 3,
};

describe('WatchlistService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('додає, зберігає та прибирає фільм', () => {
    const list = TestBed.inject(WatchlistService);
    list.toggle(movie);
    expect(list.has(7)).toBeTrue();
    expect(localStorage.getItem('filmary.watchlist')).toContain('Тіні');
    list.toggle(movie);
    expect(list.count()).toBe(0);
  });

  it('не падає через пошкоджені дані у сховищі', () => {
    localStorage.setItem('filmary.watchlist', '{oops');
    expect(TestBed.inject(WatchlistService).count()).toBe(0);
  });
});
