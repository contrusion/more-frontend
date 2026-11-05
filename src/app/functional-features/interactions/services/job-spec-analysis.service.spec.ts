import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { JobSpecAnalysisService } from './job-spec-analysis.service';
import { JobSpecAnalysis } from '../models/job-spec-analysis.model';
import { environment } from '../../../../environments/environment';

describe('JobSpecAnalysisService', () => {
  let service: JobSpecAnalysisService;
  let http: HttpTestingController;
  const endpoint = `${environment.apiUrl}/api/v1/interactions/interaction-1/job-spec`;

  const analysis: JobSpecAnalysis = {
    id: 'analysis-1',
    status: 'DONE',
    failureReason: null,
    result: { facts: [] },
    createdAt: '2026-11-01T10:00:00',
    updatedAt: '2026-11-01T10:01:00'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(JobSpecAnalysisService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('uploads multipart data with an idempotency key', () => {
    const file = new File(['Role: Java Engineer'], 'role.txt', { type: 'text/plain' });
    let received: JobSpecAnalysis | undefined;

    service.upload('interaction-1', file).subscribe(value => received = value);
    const request = http.expectOne(endpoint);
    expect(request.request.method).toBe('POST');
    expect(request.request.body instanceof FormData).toBeTrue();
    expect(request.request.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/i);
    request.flush(analysis, { status: 202, statusText: 'Accepted' });

    expect(received).toEqual(analysis);
  });

  it('returns no current analysis when the interaction has none', () => {
    let received: JobSpecAnalysis | null | undefined;

    service.getCurrent('interaction-1').subscribe(value => received = value);
    http.expectOne(endpoint).flush({}, { status: 404, statusText: 'Not Found' });

    expect(received).toBeNull();
  });

  it('reads candidate-private profile fit', () => {
    let received: unknown;
    service.getFit('interaction-1').subscribe(value => received = value);
    const request = http.expectOne(`${endpoint}/fit`);
    expect(request.request.method).toBe('GET');
    request.flush({ analysisId: 'analysis-1', matches: {}, gaps: [], interviewTips: [], reviewed: false });
    expect(received).toEqual(jasmine.objectContaining({ analysisId: 'analysis-1', reviewed: false }));
  });

  it('sends a correction action and value for a fact', () => {
    let received: unknown;
    service.updateFact('interaction-1', 'fact/1', 'EDIT', 'Spring Boot').subscribe(value => received = value);
    const request = http.expectOne(`${endpoint}/facts/fact%2F1`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ action: 'EDIT', value: 'Spring Boot' });
    request.flush({ analysisId: 'analysis-1', matches: {}, gaps: [], interviewTips: [], reviewed: true });
    expect(received).toEqual(jasmine.objectContaining({ reviewed: true }));
  });

  it('adds a missed fact and confirms the candidate review', () => {
    service.addFact('interaction-1', 'REQUIRED_SKILL', 'Docker').subscribe();
    const addRequest = http.expectOne(`${endpoint}/facts`);
    expect(addRequest.request.method).toBe('POST');
    expect(addRequest.request.body).toEqual({ category: 'REQUIRED_SKILL', value: 'Docker' });
    addRequest.flush({ analysisId: 'analysis-1' });

    service.confirmReview('interaction-1').subscribe();
    const reviewRequest = http.expectOne(`${endpoint}/review`);
    expect(reviewRequest.request.method).toBe('POST');
    reviewRequest.flush({ analysisId: 'analysis-1', reviewed: true });
  });

  it('checks status at one-minute intervals and stops when the analysis settles', fakeAsync(() => {
    const results: JobSpecAnalysis[] = [];
    service.pollUntilSettled('interaction-1').subscribe(value => results.push(value));

    tick(59_999);
    http.expectNone(endpoint);
    tick(1);
    http.expectOne(endpoint).flush({ ...analysis, status: 'PENDING' });
    tick(60_000);
    http.expectOne(endpoint).flush(analysis);
    tick(180_000);

    expect(results.map(value => value.status)).toEqual(['PENDING', 'DONE']);
    http.expectNone(endpoint);
  }));

  it('stops polling when the analysis fails', fakeAsync(() => {
    let received: JobSpecAnalysis | undefined;
    service.pollUntilSettled('interaction-1').subscribe(value => received = value);

    tick(60_000);
    http.expectOne(endpoint).flush({ ...analysis, status: 'FAILED', failureReason: 'UNREADABLE_DOCUMENT' });
    tick(180_000);

    expect(received?.status).toBe('FAILED');
    http.expectNone(endpoint);
  }));

  it('stops polling after the 30-minute cap while still pending', fakeAsync(() => {
    let pendingResponses = 0;
    service.pollUntilSettled('interaction-1').subscribe(() => pendingResponses += 1);

    for (let attempt = 0; attempt < 30; attempt += 1) {
      tick(60_000);
      http.expectOne(endpoint).flush({ ...analysis, status: 'PENDING' });
    }
    tick(60_000);

    http.expectNone(endpoint);
    expect(pendingResponses).toBe(30);
  }));
});
