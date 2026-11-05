import { getInteractionsNavLinksForRole } from './interactions-nav';

describe('interactions-nav', () => {
  it('uses Lead Analytics and Recruiter Leads in the applicant side rail while preserving drawer labels', () => {
    const links = getInteractionsNavLinksForRole('APPLICANT');

    expect(links[0]).toEqual({ label: 'Analytics', railLabel: 'Lead Analytics', route: '/interactions/analytics' });
    expect(links[1]).toEqual({ label: 'Leads', railLabel: 'Recruiter Leads', route: '/interactions/events' });
  });

  it('uses Candidate Leads in the recruiter side rail while preserving the drawer label', () => {
    const links = getInteractionsNavLinksForRole('RECRUITER');

    expect(links[0].railLabel).toBe('Lead Analytics');
    expect(links[1]).toEqual({ label: 'Leads', railLabel: 'Candidate Leads', route: '/interactions/events' });
  });
});
