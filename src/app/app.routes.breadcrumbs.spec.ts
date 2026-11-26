import { Route } from '@angular/router';
import { routes } from './app.routes';

type MissingBreadcrumb = {
  path: string;
  reason: string;
};

function collectMissingBreadcrumbs(routeList: Route[], parentPath: string = ''): MissingBreadcrumb[] {
  const missing: MissingBreadcrumb[] = [];

  for (const route of routeList) {
    const routePath = route.path ?? '';

    const fullPath = routePath
      ? (parentPath ? `${parentPath}/${routePath}` : routePath)
      : parentPath;

    const isNavigableSegment =
      routePath.length > 0 &&
      routePath !== '**' &&
      !route.redirectTo;

    if (isNavigableSegment) {
      const breadcrumb = route.data?.['breadcrumb'];
      const hasBreadcrumb = typeof breadcrumb === 'string' && breadcrumb.trim().length > 0;

      if (!hasBreadcrumb) {
        missing.push({
          path: fullPath,
          reason: 'Missing data.breadcrumb'
        });
      }
    }

    if (route.children?.length) {
      missing.push(...collectMissingBreadcrumbs(route.children, fullPath));
    }
  }

  return missing;
}

describe('App Routes Breadcrumb Metadata', () => {
  it('should define data.breadcrumb for every navigable route segment', () => {
    const missing = collectMissingBreadcrumbs(routes);

    if (missing.length > 0) {
      const details = missing
        .map(item => `${item.path} -> ${item.reason}`)
        .join('\n');

      fail(`Routes missing breadcrumb metadata:\n${details}`);
    }

    expect(missing).toEqual([]);
  });

  it('should expose all generation assessment routes in the admin ML configuration tree', () => {
    const paths: string[] = [];

    const collectPaths = (routeList: Route[], parentPath = ''): void => {
      for (const route of routeList) {
        const routePath = route.path ?? '';
        const fullPath = routePath ? (parentPath ? `${parentPath}/${routePath}` : routePath) : parentPath;

        if (routePath && !route.redirectTo) {
          paths.push(fullPath);
        }

        if (route.children?.length) {
          collectPaths(route.children, fullPath);
        }
      }
    };

    collectPaths(routes);

    const requiredPaths = [
      'admin/ml/assessment/knowledge-freshness',
      'admin/ml/assessment/skill-verification',
      'admin/ml/assessment/inquiry-email',
      'admin/ml/assessment/action-email',
      'admin/ml/assessment/outbound-email'
    ];

    for (const requiredPath of requiredPaths) {
      expect(paths).toContain(requiredPath);
    }
  });
});
