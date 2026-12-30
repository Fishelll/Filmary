import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Genre, Movie } from '../../../models/movie';
import { IN_APP } from '../../../services/navigation.service';
import { WatchlistService } from '../../../services/watchlist.service';
import { IconComponent } from '../../../shared/icon/icon.component';
import { RuntimePipe } from '../../../shared/runtime.pipe';

/** Великий кадр із ручним перемиканням. Висота стала, тож сторінка не стрибає. */
@Component({
  selector: 'app-hero',
  imports: [DecimalPipe, RouterLink, IconComponent, RuntimePipe],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.css',
})
export class HeroComponent {
  readonly films = input.required<Movie[]>();
  readonly genres = input<Genre[]>([]);

  readonly inApp = IN_APP;
  readonly watchlist = inject(WatchlistService);
  readonly slide = linkedSignal({ source: this.films, computation: () => 0 });
  readonly featured = computed(() => this.films()[this.slide()]);
  readonly genre = computed(
    () => this.genres().find((genre) => genre.id === this.featured()?.genre_ids?.[0])?.name,
  );

  move(step: number): void {
    const total = this.films().length;
    this.slide.update((index) => (index + step + total) % total);
  }
}
