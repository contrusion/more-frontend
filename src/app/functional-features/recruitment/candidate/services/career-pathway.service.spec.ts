import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../../environments/environment';
import { CareerPathwayService } from './career-pathway.service';
import { CareerPathwayTemplate } from '../models/career-pathway.model';

describe('CareerPathwayService', () => {
  let service: CareerPathwayService;
  let httpMock: HttpTestingController;

  const mockTemplate: CareerPathwayTemplate = {
    id: 'tpl-1',
    currentRole: 'Product Analyst',
    targetRole: 'Senior Product Manager',
    summary: 'Strengthen strategic planning, stakeholder communication, and delivery depth before moving into leadership.',
    isPublic: true,
    isActive: true,
    isSubscribed: false,
    sourceCandidateId: 'candidate-42',
    createdAt: '2026-09-01T10:00:00',
    updatedAt: '2026-09-10T12:00:00'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [CareerPathwayService]
    });

    service = TestBed.inject(CareerPathwayService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getPublicTemplates should GET /api/pathway-library/templates', () => {
    service.getPublicTemplates().subscribe((result) => {
      expect(result).toEqual([mockTemplate]);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/api/pathway-library/templates`);
    expect(req.request.method).toBe('GET');
    req.flush([mockTemplate]);
  });

  it('toggleSubscription should PATCH /api/pathway-library/templates/{id}/subscription with the subscribed flag', () => {
    service.toggleSubscription('tpl-1', true).subscribe((result) => {
      expect(result).toEqual({ ...mockTemplate, isSubscribed: true });
    });

    const req = httpMock.expectOne(req => {
      return req.method === 'PATCH'
        && req.url === `${environment.apiUrl}/api/pathway-library/templates/tpl-1/subscription`
        && req.params.get('subscribed') === 'true';
    });
    expect(req.request.method).toBe('PATCH');
    expect(req.request.params.get('subscribed')).toBe('true');
    req.flush({ ...mockTemplate, isSubscribed: true });
  });
});
