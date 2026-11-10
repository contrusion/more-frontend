import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of, timer } from 'rxjs';
import { catchError, filter, switchMap, take, takeWhile } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { JobSpecAnalysis, JobSpecFit, JobSpecScanFitSnapshot, JobSpecScanReassessment, JobSpecScanSummary } from '../models/job-spec-analysis.model';

@Injectable({ providedIn: 'root' })
export class JobSpecAnalysisService {
  private readonly interactionApiUrl = `${environment.apiUrl}/api/v1/interactions`;
  private readonly candidateApiUrl = `${environment.apiUrl}/api/candidates/me`;

  constructor(private readonly http: HttpClient) {}

  upload(interactionId: string, file: File): Observable<JobSpecAnalysis> {
    return this.uploadToScope(`${this.interactionApiUrl}/${interactionId}/job-spec`, file);
  }

  uploadForCandidate(file: File): Observable<JobSpecAnalysis> {
    return this.uploadToScope(`${this.candidateApiUrl}/job-spec`, file);
  }

  getCurrent(interactionId: string): Observable<JobSpecAnalysis | null> {
    return this.getCurrentForScope(`${this.interactionApiUrl}/${interactionId}/job-spec`);
  }

  getCurrentForCandidate(): Observable<JobSpecAnalysis | null> {
    return this.getCurrentForScope(`${this.candidateApiUrl}/job-spec`);
  }

  getFit(interactionId: string): Observable<JobSpecFit> {
    return this.http.get<JobSpecFit>(`${this.interactionApiUrl}/${interactionId}/job-spec/fit`);
  }

  getFitForCandidate(): Observable<JobSpecFit> {
    return this.http.get<JobSpecFit>(`${this.candidateApiUrl}/job-spec/fit`);
  }

  getScansForCandidate(): Observable<JobSpecScanSummary[]> {
    return this.http.get<JobSpecScanSummary[]>(`${this.candidateApiUrl}/job-spec/scans`);
  }

  getFitForCandidateScan(scanId: string): Observable<JobSpecScanFitSnapshot> {
    return this.http.get<JobSpecScanFitSnapshot>(`${this.candidateApiUrl}/job-spec/scans/${encodeURIComponent(scanId)}/fit`);
  }

  reassessCandidateScan(scanId: string): Observable<JobSpecScanReassessment> {
    return this.http.post<JobSpecScanReassessment>(`${this.candidateApiUrl}/job-spec/scans/${encodeURIComponent(scanId)}/reassess`, {});
  }

  deleteCandidateScan(scanId: string): Observable<void> {
    return this.http.delete<void>(`${this.candidateApiUrl}/job-spec/scans/${encodeURIComponent(scanId)}`);
  }

  updateFact(interactionId: string, factId: string, action: 'EDIT' | 'REMOVE', value?: string): Observable<JobSpecFit> {
    return this.http.patch<JobSpecFit>(`${this.interactionApiUrl}/${interactionId}/job-spec/facts/${encodeURIComponent(factId)}`, {
      action,
      value
    });
  }

  addFact(interactionId: string, category: string, value: string): Observable<JobSpecFit> {
    return this.http.post<JobSpecFit>(`${this.interactionApiUrl}/${interactionId}/job-spec/facts`, { category, value });
  }

  confirmReview(interactionId: string): Observable<JobSpecFit> {
    return this.http.post<JobSpecFit>(`${this.interactionApiUrl}/${interactionId}/job-spec/review`, {});
  }

  pollUntilSettled(interactionId: string): Observable<JobSpecAnalysis> {
    return timer(60_000, 60_000).pipe(
      switchMap(() => this.getCurrent(interactionId)),
      takeWhile(analysis => analysis?.status === 'PENDING', true),
      take(30),
      filter((analysis): analysis is JobSpecAnalysis => analysis !== null)
    );
  }

  remove(interactionId: string): Observable<void> {
    return this.http.delete<void>(`${this.interactionApiUrl}/${interactionId}/job-spec`);
  }

  removeForCandidate(): Observable<void> {
    return this.http.delete<void>(`${this.candidateApiUrl}/job-spec`);
  }

  private uploadToScope(url: string, file: File): Observable<JobSpecAnalysis> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    const headers = new HttpHeaders({ 'Idempotency-Key': crypto.randomUUID() });
    return this.http.post<JobSpecAnalysis>(url, formData, { headers });
  }

  private getCurrentForScope(url: string): Observable<JobSpecAnalysis | null> {
    return this.http.get<JobSpecAnalysis>(url).pipe(
      catchError((error: unknown) => {
        if (this.isNotFound(error)) {
          return of(null);
        }
        throw error;
      })
    );
  }

  private isNotFound(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'status' in error && error.status === 404;
  }
}
