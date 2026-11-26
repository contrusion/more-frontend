import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  GenerationFamily,
  GenerationPromptConfig,
  GenerationPromptPreview,
  GenerationPromptPublishRequest,
  GenerationPromptUpdateRequest,
  GenerationPromptVersionDetail,
  GenerationPromptVersionSummary
} from './ml-generation-prompt.model';

@Injectable({ providedIn: 'root' })
export class MlGenerationPromptService {
  private readonly http = inject(HttpClient);
  private readonly generationUrl = `${environment.apiUrl}/api/v1/admin/ml/generation`;

  getDraft(family: GenerationFamily): Observable<GenerationPromptConfig> {
    return this.http.get<GenerationPromptConfig>(`${this.generationUrl}/${family}/draft`);
  }

  saveDraft(family: GenerationFamily, request: GenerationPromptUpdateRequest): Observable<GenerationPromptConfig> {
    return this.http.put<GenerationPromptConfig>(`${this.generationUrl}/${family}/draft`, request);
  }

  publish(family: GenerationFamily, request: GenerationPromptPublishRequest): Observable<GenerationPromptConfig> {
    return this.http.post<GenerationPromptConfig>(`${this.generationUrl}/${family}/publish`, request);
  }

  getPreview(family: GenerationFamily): Observable<GenerationPromptPreview> {
    return this.http.get<GenerationPromptPreview>(`${this.generationUrl}/${family}/preview`);
  }

  getVersions(family: GenerationFamily): Observable<GenerationPromptVersionSummary[]> {
    return this.http.get<GenerationPromptVersionSummary[]>(`${this.generationUrl}/${family}/versions`);
  }

  getVersion(family: GenerationFamily, versionNumber: number): Observable<GenerationPromptVersionDetail> {
    return this.http.get<GenerationPromptVersionDetail>(`${this.generationUrl}/${family}/versions/${versionNumber}`);
  }

  restoreToDraft(family: GenerationFamily, versionNumber: number): Observable<GenerationPromptConfig> {
    return this.http.post<GenerationPromptConfig>(`${this.generationUrl}/${family}/versions/${versionNumber}/restore-to-draft`, {});
  }
}
