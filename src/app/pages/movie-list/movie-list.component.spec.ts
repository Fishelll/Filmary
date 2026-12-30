import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { DemoService } from '../../services/demo.service';
import { MoviesService } from '../../services/movies.service';
import { MovieListComponent } from './movie-list.component';

describe('MovieListComponent', () => {
  async function open(url: string, service: object = new DemoService()): Promise<[HTMLElement, () => Promise<void>]> {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '', component: MovieListComponent }]),
        { provide: MoviesService, useValue: service },
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url, MovieListComponent);
    const settle = async () => {
      await harness.fixture.whenStable();
      harness.detectChanges();
    };
    await settle();
    return [harness.routeNativeElement!, settle];
  }

  it('перемикає головні фільми по колу і зберігає фільм у список', async () => {
    const [page, settle] = await open('/');
    const title = () => page.querySelector('.hero h1')!.textContent;
    const next = page.querySelector<HTMLButtonElement>('[aria-label="Наступний фільм"]')!;
    const first = title();
    const seen = new Set<string | null>();
    for (let i = 0; i < 4; i++) {
      seen.add(title());
      next.click();
      await settle();
    }
    expect(seen.size).toBe(4);
    expect(title()).toBe(first);
    const save = page.querySelector<HTMLButtonElement>('.hero .actions button')!;
    save.click();
    await settle();
    expect(save.getAttribute('aria-pressed')).toBe('true');
  });

  it('веде до підбору і читає фільтри з адреси', async () => {
    const [page, settle] = await open('/?genre=10749');
    expect(page.querySelector('a.pick')!.getAttribute('href')).toBe('/pick');
    expect(page.querySelector('.hero')).toBeNull();
    expect(page.querySelector('.summary')!.textContent).toContain('Знайдено: 2');
    expect(page.querySelector('.badge')!.textContent).toContain('1');
    page.querySelector<HTMLButtonElement>('.summary button')!.click();
    await settle();
    expect(page.querySelectorAll('app-movie-card').length).toBe(13);
  });

  it('у демо кожен рік і жанр з фільтрів має фільми', async () => {
    const service = new DemoService();
    const count = async (extra: object) => {
      const filters = { query: '', genre: '', year: '', sort: '', page: 1, ...extra };
      return (await firstValueFrom(service.findMovies(filters))).total_results;
    };
    const genres = await firstValueFrom(service.getGenres());
    for (const year of service.getYears()) expect(await count({ year })).toBeGreaterThan(0);
    for (const { id } of genres) expect(await count({ genre: String(id) })).toBeGreaterThan(0);
  });

  it('показує порожній стан і помилку з повтором', async () => {
    let [page] = await open('/?q=zzz');
    expect(page.textContent).toContain('Нічого не знайшлося');
    TestBed.resetTestingModule();
    [page] = await open('/', { getGenres: () => of([]), getYears: () => [], findMovies: () => throwError(() => new Error('offline')) });
    expect(page.textContent).toContain('Спробувати ще раз');
  });
});
