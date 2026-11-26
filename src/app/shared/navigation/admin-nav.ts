export type AdminNavIcon = 'companies' | 'challenges' | 'ml-data' | 'ml-classification' | 'ml-extraction' | 'ml-assessment' | 'ml-review' | 'events';

export interface AdminNavLink {
  /** Label shown in the navigation drawer. */
  label: string;
  /** Short label shown under the icon in the side rail. */
  railLabel: string;
  route: string;
  icon: AdminNavIcon;
  /** Drawer grouping for ML configuration workflows. */
  group?: { label: 'Classification' | 'Data extraction' | 'Assessment'; route: string };
}

export const ML_UNKNOWN_REVIEW_ROUTE = '/admin/ml-unknown-review';

/**
 * The "Platform Operations" branch of the admin drawer.
 *
 * The drawer and the admin side rail both read this list, so they always agree on what belongs to the branch.
 * "Overview" and "User Management" are single-page branches and therefore have no side rail.
 * "Interaction Events" opens the interactions layout but stays part of this branch; it is hidden while the events flag is off.
 */
export const ADMIN_PLATFORM_OPERATIONS_LINKS: readonly AdminNavLink[] = [
  { label: 'Companies', railLabel: 'Companies', route: '/admin/companies', icon: 'companies' },
  { label: 'Challenges', railLabel: 'Challenges', route: '/admin/challenges', icon: 'challenges' },
  { label: 'Outreach ML Export', railLabel: 'ML Data', route: '/admin/outreach-ml', icon: 'ml-data' },
  { label: 'Email Classification', railLabel: 'Email Class', route: '/admin/ml/classification/email', icon: 'ml-classification', group: { label: 'Classification', route: '/admin/ml/classification' } },
  { label: 'Job Spec Extraction', railLabel: 'Job Spec', route: '/admin/ml/extraction/job-spec', icon: 'ml-extraction', group: { label: 'Data extraction', route: '/admin/ml/extraction' } },
  { label: 'Opportunity Email Extraction', railLabel: 'Opportunity', route: '/admin/ml/extraction/opportunity-email', icon: 'ml-extraction', group: { label: 'Data extraction', route: '/admin/ml/extraction' } },
  { label: 'Knowledge Freshness', railLabel: 'Freshness', route: '/admin/ml/assessment/knowledge-freshness', icon: 'ml-assessment', group: { label: 'Assessment', route: '/admin/ml/assessment' } },
  { label: 'Career Pathways', railLabel: 'Pathways', route: '/admin/ml/assessment/career-pathways', icon: 'ml-assessment', group: { label: 'Assessment', route: '/admin/ml/assessment' } },
  { label: 'Skill Verification', railLabel: 'Skills', route: '/admin/ml/assessment/skill-verification', icon: 'ml-assessment', group: { label: 'Assessment', route: '/admin/ml/assessment' } },
  { label: 'Inquiry Email', railLabel: 'Inquiry', route: '/admin/ml/assessment/inquiry-email', icon: 'ml-assessment', group: { label: 'Assessment', route: '/admin/ml/assessment' } },
  { label: 'Action Email', railLabel: 'Action', route: '/admin/ml/assessment/action-email', icon: 'ml-assessment', group: { label: 'Assessment', route: '/admin/ml/assessment' } },
  { label: 'Outbound Email', railLabel: 'Outbound', route: '/admin/ml/assessment/outbound-email', icon: 'ml-assessment', group: { label: 'Assessment', route: '/admin/ml/assessment' } },
  { label: 'ML Review', railLabel: 'Review', route: ML_UNKNOWN_REVIEW_ROUTE, icon: 'ml-review' },
  { label: 'Interaction Events', railLabel: 'Events', route: '/interactions/events', icon: 'events' }
];

/** Side-rail items for the admin branch the url belongs to; empty when the page has no rail. */
export function getAdminRailLinks(url: string, interactionsEventsEnabled = true): readonly AdminNavLink[] {
  if (url === ML_UNKNOWN_REVIEW_ROUTE || url.startsWith(`${ML_UNKNOWN_REVIEW_ROUTE}/`)) {
    return ADMIN_PLATFORM_OPERATIONS_LINKS.filter(link => link.route === ML_UNKNOWN_REVIEW_ROUTE);
  }

  const activeMlLink = ADMIN_PLATFORM_OPERATIONS_LINKS.find(link =>
    link.group && (
      url === link.route ||
      url.startsWith(`${link.route}/`) ||
      url.startsWith(`${link.group.route}/`)
    )
  );

  if (activeMlLink?.group) {
    return ADMIN_PLATFORM_OPERATIONS_LINKS.filter(
      link => link.group?.route === activeMlLink.group?.route
    );
  }

  const coreBranchLinks = ADMIN_PLATFORM_OPERATIONS_LINKS.filter(
    link => !link.route.startsWith('/admin/ml') && !link.route.startsWith('/interactions')
  );

  const inBranch = coreBranchLinks.some(link => url.startsWith(link.route))
    || url.startsWith('/admin/outreach-ml')
    || url.startsWith('/admin/companies')
    || url.startsWith('/admin/challenges');

  if (!inBranch) {
    return [];
  }

  return coreBranchLinks.filter(link => link.icon !== 'events' || interactionsEventsEnabled);
}
