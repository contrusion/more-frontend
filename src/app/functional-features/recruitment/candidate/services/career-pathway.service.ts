import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { CareerPathwayTemplate } from '../models/career-pathway.model';

@Injectable({ providedIn: 'root' })
export class CareerPathwayService {
  private readonly baseUrl = `${environment.apiUrl}/api/pathway-library`;

  constructor(private readonly http: HttpClient) {}

  getPublicTemplates(): Observable<CareerPathwayTemplate[]> {
    return this.http.get<CareerPathwayTemplate[]>(`${this.baseUrl}/templates`);
  }

  toggleSubscription(templateId: string, subscribed: boolean): Observable<CareerPathwayTemplate> {
    return this.http.patch<CareerPathwayTemplate>(
      `${this.baseUrl}/templates/${templateId}/subscription`,
      null,
      { params: { subscribed: String(subscribed) } }
    );
  }
}
