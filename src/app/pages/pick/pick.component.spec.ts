import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DemoService } from '../../services/demo.service';
import { MoviesService } from '../../services/movies.service';
import { WatchlistService } from '../../services/watchlist.service';
import { PickComponent } from './pick.component';

describe('PickComponent', () => {
  let harness: RouterTestingHarness;
  const page = () => harness.routeNativeElement!;
  const settle = async () => {
    // Подія popstate приходить у наступній задачі.
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
    harness.detectChanges();
  };
  const choose = async (value: string) => {
    page().querySelector<HTMLInputElement>(`input[value="${value}"]`)!.click();
    await settle();
  };
  const press = async (text: string) => {
    const buttons = [...page().querySelectorAll('button')];
    buttons.find((button) => button.textContent!.trim() === text)!.click();
    await settle();
  };
  const open = async (url: string) => {
    // Застосунок робить це сам під час першої навігації.
    TestBed.inject(Router).setUpLocationChangeListener();
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url, PickComponent);
    await settle();
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'pick', component: PickComponent }]),
        { provide: MoviesService, useClass: DemoService },
      ],
    });
  });
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('проходить три кроки, пояснює результат і зберігає фільм', async () => {
    await open('/pick');
    expect(page().textContent).toContain('Який у тебе настрій?');
    expect(page().querySelector<HTMLButtonElement>('form .btn')!.disabled).toBeTrue();
    await choose('laugh');
    await press('Далі');
    await choose('120');
    await press('Далі');
    await choose('friends');
    await press('Підібрати');
    expect(page().querySelector('.reason')!.textContent).toMatch(/^Комедія для компанії · \d+ хв · вкладається у 2 години$/);
    await press('До списку');
    expect(TestBed.inject(WatchlistService).count()).toBe(1);
    expect(page().textContent).toContain('У списку');
  });

  it('«Назад» браузера і кнопка повертають попередній крок з відповіддю', async () => {
    await open('/pick');
    await choose('love');
    await press('Далі');
    await choose('150');
    await press('Далі');
    await press('Назад');
    expect(page().textContent).toContain('Скільки маєш часу?');
    expect(page().querySelector<HTMLInputElement>('input[value="150"]')!.checked).toBeTrue();
    TestBed.inject(Location).back();
    await settle();
    expect(page().querySelector<HTMLInputElement>('input[value="love"]')!.checked).toBeTrue();
  });

  it('пропонує зняти обмеження, якщо нічого не вклалося, і робить це лише після згоди', async () => {
    await open('/pick?step=result&mood=laugh&time=90&company=pair');
    expect(page().querySelector('.result')).toBeNull();
    await press('Зняти обмеження');
    expect(TestBed.inject(Location).path()).toContain('time=any');
    expect(page().querySelector('.result h3')).not.toBeNull();
  });

  it('пряме посилання з пропуском або помилкою веде на перше питання без відповіді', async () => {
    await open('/pick?step=result&mood=laugh&time=45');
    expect(page().textContent).toContain('Скільки маєш часу?');
  });
});
