import { TestBed } from '@angular/core/testing';
import { Observable, firstValueFrom, of, throwError } from 'rxjs';
import { Movie } from '../../models/movie';
import { DemoService } from '../../services/demo.service';
import { MoviesService } from '../../services/movies.service';
import { Choice } from './picker';
import { PickResult, PickerService } from './picker.service';

const film = (id: number, extra: Partial<Movie> = {}): Movie => ({
  id, title: `Фільм ${id}`, overview: '', poster_path: null, backdrop_path: null,
  vote_average: 9 - id, vote_count: 5000, genre_ids: [35], ...extra,
});
const choice: Choice = { mood: 'laugh', time: '90', company: 'friends' };
const show = async (result: Observable<PickResult>) => {
  const value = await firstValueFrom(result);
  return value.kind === 'found' ? value.movie.id : value.kind;
};

describe('PickerService', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => sessionStorage.clear());

  function create(movies: object): PickerService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: MoviesService, useValue: movies }] });
    return TestBed.inject(PickerService);
  }

  it('перевіряє тривалість у деталях і пропускає 91 хв та невідому', async () => {
    const runtimes: Record<number, number | null> = { 1: 91, 2: null, 3: 90 };
    const getRuntime = jasmine.createSpy().and.callFake((id: number) => of(runtimes[id]));
    const picker = create({ findCandidates: () => of([film(1), film(2), film(3), film(4)]), getRuntime });
    expect(await show(picker.current(choice))).toBe(3);
    // Четвертий кандидат ще не потрібен, тож зайвого запиту немає.
    expect(getRuntime).toHaveBeenCalledTimes(3);
  });

  it('не повторює фільми до вичерпання і починає спочатку на прохання', async () => {
    const picker = create({ findCandidates: () => of([1, 2, 3].map((id) => film(id, { runtime: 80 }))) });
    const seen = [await show(picker.current(choice))];
    for (let i = 0; i < 3; i++) seen.push(await show(picker.next(choice)));
    expect(seen).toEqual([1, 2, 3, 'exhausted']);
    expect(await show(picker.current(choice))).toBe('exhausted');
    expect(await show(picker.restart(choice))).toBe(1);
  });

  it('робить один запит кандидатів, навіть коли змінюється компанія', async () => {
    const findCandidates = jasmine.createSpy().and.returnValue(of([film(1, { runtime: 80 })]));
    const picker = create({ findCandidates });
    await show(picker.current(choice));
    await show(picker.next(choice));
    await show(picker.current({ ...choice, company: 'solo' }));
    expect(findCandidates).toHaveBeenCalledTimes(1);
  });

  it('після перезавантаження показує той самий фільм і пам’ятає попередні', async () => {
    const api = { findCandidates: () => of([1, 2, 3].map((id) => film(id, { runtime: 80 }))) };
    const before = create(api);
    await show(before.current(choice));
    await show(before.next(choice));
    const after = create(api);
    expect(await show(after.current(choice))).toBe(2);
    expect(await show(after.next(choice))).toBe(3);
  });

  it('порожня вибірка і повтор після помилки мережі', async () => {
    expect(await show(create({ findCandidates: () => of([]) }).current(choice))).toBe('empty');
    const answers = [throwError(() => new Error('offline')), of([film(1, { runtime: 80 })])];
    const picker = create({ findCandidates: () => answers.shift() });
    await expectAsync(show(picker.current(choice))).toBeRejected();
    expect(await show(picker.current(choice))).toBe(1);
  });

  it('у демо шукає по всій добірці й ніколи не перевищує ліміт', async () => {
    const picker = create(new DemoService());
    const wonder: Choice = { mood: 'wonder', time: '150', company: 'solo' };
    const runtimes: number[] = [];
    let result = await firstValueFrom(picker.current(wonder));
    while (result.kind === 'found') {
      runtimes.push(result.movie.runtime!);
      result = await firstValueFrom(picker.next(wonder));
    }
    expect(runtimes.length).toBeGreaterThan(3);
    expect(Math.max(...runtimes)).toBeLessThanOrEqual(150);
  });
});
