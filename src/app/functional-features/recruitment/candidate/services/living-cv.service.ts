import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';
import { LivingCv, PublicLivingCv, WeaknessFocusAreasSummary } from '../models/goal.model';
import { environment } from '../../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class LivingCvService {
  private readonly base = `${environment.apiUrl}/api/candidates`;

  constructor(private http: HttpClient) {}

  getLivingCv(): Observable<LivingCv> {
    return this.http.get<LivingCv>(`${this.base}/living-cv`);
  }

  getWeaknessesAndFocusAreas(): Observable<WeaknessFocusAreasSummary> {
    return this.http.get<WeaknessFocusAreasSummary>(`${this.base}/interaction-insights`).pipe(
      catchError(() => of({ skillGaps: [], dealBreakers: [], lastUpdated: null }))
    );
  }

  getPublicLivingCv(alias: string): Observable<PublicLivingCv> {
    return this.http.get<PublicLivingCv>(`${this.base}/public/${encodeURIComponent(alias)}/living-cv`);
  }
}
