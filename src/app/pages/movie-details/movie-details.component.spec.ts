import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MovieDetails } from '../../models/movie';
import { MoviesService } from '../../services/movies.service';
import { MovieDetailsComponent } from './movie-details.component';

const details = {
  id: 5, title: 'Північне світло', overview: '', tagline: '', runtime: 125, budget: 0,
  poster_path: null, backdrop_path: null, vote_average: 0, vote_count: 0, genres: [],
  production_countries: [], videos: { results: [] }, credits: { cast: [] },
  recommendations: { page: 1, results: [], total_pages: 1, total_results: 0 },
} satisfies MovieDetails;

describe('MovieDetailsComponent', () => {
  function render(service: Partial<MoviesService>): HTMLElement {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MoviesService, useValue: service },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '5' })) } },
      ],
    });
    const fixture = TestBed.createComponent(MovieDetailsComponent);
    fixture.detectChanges();
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('показує HTML у відгуку як звичайний текст', () => {
    const page = render({
      getDetails: () => of(details),
      getReviews: () => of([
        { id: 'a', author: 'x', content: '<img src=x>', created_at: '2026-01-01T00:00:00Z' },
      ]),
    });
    expect(page.querySelector('.review img')).toBeNull();
    expect(page.querySelector('.review p')?.textContent).toContain('<img src=x>');
    expect(page.textContent).toContain('2 год 5 хв');
  });

  it('пропонує повторити після помилки', () => {
    const page = render({
      getDetails: () => throwError(() => new Error('offline')),
      getReviews: () => of([]),
    });
    expect(page.textContent).toContain('Спробувати ще раз');
  });
});
