import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ExtractionFamily,
  ExtractionPromptConfig,
  ExtractionPromptPublishRequest,
  ExtractionPromptUpdateRequest,
  ExtractionPromptPreview,
  ExtractionPromptVersionDetail,
  ExtractionPromptVersionSummary
} from './ml-extraction-prompt.model';

@Injectable({ providedIn: 'root' })
export class MlExtractionPromptService {
  private readonly http = inject(HttpClient);
  private readonly extractionUrl = `${environment.apiUrl}/api/v1/admin/ml/extractions`;

  getDraft(family: ExtractionFamily): Observable<ExtractionPromptConfig> {
    return this.http.get<ExtractionPromptConfig>(`${this.extractionUrl}/${family}/draft`);
  }

  saveDraft(family: ExtractionFamily, request: ExtractionPromptUpdateRequest): Observable<ExtractionPromptConfig> {
    return this.http.put<ExtractionPromptConfig>(`${this.extractionUrl}/${family}/draft`, request);
  }

  publish(family: ExtractionFamily, request: ExtractionPromptPublishRequest): Observable<ExtractionPromptConfig> {
    return this.http.post<ExtractionPromptConfig>(`${this.extractionUrl}/${family}/publish`, request);
  }

  getPreview(family: ExtractionFamily): Observable<ExtractionPromptPreview> {
    return this.http.get<ExtractionPromptPreview>(`${this.extractionUrl}/${family}/preview`);
  }

  getVersions(family: ExtractionFamily): Observable<ExtractionPromptVersionSummary[]> {
    return this.http.get<ExtractionPromptVersionSummary[]>(`${this.extractionUrl}/${family}/versions`);
  }

  getVersion(family: ExtractionFamily, versionNumber: number): Observable<ExtractionPromptVersionDetail> {
    return this.http.get<ExtractionPromptVersionDetail>(`${this.extractionUrl}/${family}/versions/${versionNumber}`);
  }

  restoreToDraft(family: ExtractionFamily, versionNumber: number): Observable<ExtractionPromptConfig> {
    return this.http.post<ExtractionPromptConfig>(
      `${this.extractionUrl}/${family}/versions/${versionNumber}/restore-to-draft`, {}
    );
  }
}