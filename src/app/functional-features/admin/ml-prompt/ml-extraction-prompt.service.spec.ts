import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { MlExtractionPromptService } from './ml-extraction-prompt.service';

describe('MlExtractionPromptService', () => {
  let service: MlExtractionPromptService;
  let http: HttpTestingController;
  const endpoint = `${environment.apiUrl}/api/v1/admin/ml/extractions`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(MlExtractionPromptService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('uses the family draft endpoints for reads and updates', () => {
    service.getDraft('JOB_SPEC').subscribe();
    const get = http.expectOne(`${endpoint}/JOB_SPEC/draft`);
    expect(get.request.method).toBe('GET');
    get.flush(null);

    const request = { instructions: 'Extract roles', categories: [] };
    service.saveDraft('OPPORTUNITY_EMAIL', request).subscribe();
    const put = http.expectOne(`${endpoint}/OPPORTUNITY_EMAIL/draft`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual(request);
    put.flush(null);
  });

  it('publishes the selected family with a note', () => {
    service.publish('JOB_SPEC', { note: 'Reviewed' }).subscribe();
    const request = http.expectOne(`${endpoint}/JOB_SPEC/publish`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ note: 'Reviewed' });
    request.flush(null);
  });

  it('loads the selected family preview and published versions', () => {
    service.getPreview('JOB_SPEC').subscribe();
    const preview = http.expectOne(`${endpoint}/JOB_SPEC/preview`);
    expect(preview.request.method).toBe('GET');
    preview.flush({ prompt: 'Preview prompt', validationErrors: [] });

    service.getVersions('JOB_SPEC').subscribe();
    const versions = http.expectOne(`${endpoint}/JOB_SPEC/versions`);
    expect(versions.request.method).toBe('GET');
    versions.flush([]);
  });

  it('loads a version detail and restores that version into the draft', () => {
    service.getVersion('OPPORTUNITY_EMAIL', 2).subscribe();
    const detail = http.expectOne(`${endpoint}/OPPORTUNITY_EMAIL/versions/2`);
    expect(detail.request.method).toBe('GET');
    detail.flush({ version: { versionNumber: 2 }, instructions: 'Historical', categories: [], renderedPrompt: 'Prompt' });

    service.restoreToDraft('OPPORTUNITY_EMAIL', 2).subscribe();
    const restore = http.expectOne(`${endpoint}/OPPORTUNITY_EMAIL/versions/2/restore-to-draft`);
    expect(restore.request.method).toBe('POST');
    expect(restore.request.body).toEqual({});
    restore.flush(null);
  });
});