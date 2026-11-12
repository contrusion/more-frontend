import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CareerGrowthStateService } from './career-growth-state.service';

describe('CareerGrowthStateService', () => {
  let service: CareerGrowthStateService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(CareerGrowthStateService);
    httpMock = TestBed.inject(HttpTestingController);
    window.localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('persists and restores an accepted role-fit decision', () => {
    service.setPlanDecision('accepted', 'Role-fit plan accepted');

    const request = httpMock.expectOne(`${service['apiUrl']}`);
    expect(request.request.method).toBe('PUT');
    request.flush({ status: 'ACCEPTED', message: 'Role-fit plan accepted' });

    expect(service.getPlanDecision()).toBe('accepted');
    expect(service.getDecisionMessage('accepted')).toContain('Role-fit plan accepted');
  });

  it('clears a stored decision when the candidate declines the plan', () => {
    service.setPlanDecision('declined', 'Role-fit plan declined');

    let request = httpMock.expectOne(`${service['apiUrl']}`);
    request.flush({ status: 'DECLINED', message: 'Role-fit plan declined' });

    expect(service.getPlanDecision()).toBe('declined');

    service.clearPlanDecision();

    request = httpMock.expectOne(`${service['apiUrl']}`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    expect(service.getPlanDecision()).toBeNull();
  });
});
