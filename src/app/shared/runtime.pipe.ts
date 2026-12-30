import { Pipe, PipeTransform } from '@angular/core';

/** 134 → «2 год 14 хв». */
@Pipe({ name: 'runtime' })
export class RuntimePipe implements PipeTransform {
  transform(minutes: number | null | undefined): string {
    if (!minutes) return '';
    const hours = Math.floor(minutes / 60);
    return [hours && `${hours} год`, minutes % 60 && `${minutes % 60} хв`].filter(Boolean).join(' ');
  }
}
