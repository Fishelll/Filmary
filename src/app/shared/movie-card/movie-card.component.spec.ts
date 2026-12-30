import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MovieCardComponent } from './movie-card.component';

describe('MovieCardComponent', () => {
  it('замість постера, що не завантажився, показує назву', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(MovieCardComponent);
    fixture.componentRef.setInput('movie', {
      id: 1, title: 'Тіні', poster_path: '/broken.jpg', vote_average: 0, vote_count: 0,
    });
    fixture.detectChanges();
    const card: HTMLElement = fixture.nativeElement;
    card.querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(card.querySelector('img')).toBeNull();
    expect(card.querySelector('.blank')!.textContent).toContain('Тіні');
  });
});
