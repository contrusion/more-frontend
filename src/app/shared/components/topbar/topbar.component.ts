import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd, ActivatedRouteSnapshot, PRIMARY_OUTLET, RouterModule, UrlSegment } from '@angular/router';
import { AuthService } from '../../../none-functional-features/authentication-and-authorization/services/auth.service';
import { DailyDigestService, DailyDigest } from '../../../functional-features/interactions/services/daily-digest.service';
import { NavDrawerService } from '../../services/nav-drawer.service';
import { Subject, takeUntil, filter } from 'rxjs';

interface Breadcrumb {
  label: string;
  url: string;
}

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.css']
})
export class TopbarComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  userName: string = '';
  userEmail: string = '';
  userRoles: string[] = [];
  breadcrumbs: Breadcrumb[] = [];
  isProfileMenuOpen = false;
  isNotificationsOpen = false;
  notificationCount = 0;
  
  // Daily digest
  dailyDigest: DailyDigest | null = null;
  hasUrgentItems = false;
  isDigestOpen = false;
  showDigestToast = false;
  digestViewed = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private dailyDigestService: DailyDigestService,
    public navDrawerService: NavDrawerService
  ) {}

  ngOnInit(): void {
    // Load user data
    this.authService.userData$
      .pipe(takeUntil(this.destroy$))
      .subscribe(userData => {
        if (userData) {
          this.userName = userData.name || userData.preferred_username || 'User';
          this.userEmail = userData.email || '';
        }
      });

    this.userRoles = this.authService.getUserRoles();

    // Update breadcrumbs on navigation
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.breadcrumbs = this.createBreadcrumbs();
      });

    // Initial breadcrumbs
    this.breadcrumbs = this.createBreadcrumbs();
    
    // Check if digest was already viewed
    this.digestViewed = localStorage.getItem('digestViewed') === 'true';
    
    // Load daily digest
    this.dailyDigestService.getDailyDigest()
      .pipe(takeUntil(this.destroy$))
      .subscribe(digest => {
        this.dailyDigest = digest;
        // Check if there are any urgent items (priority, attention, alert)
        this.hasUrgentItems = digest.insights.some(insight => 
          insight.type === 'priority' || 
          insight.type === 'attention' || 
          insight.type === 'alert'
        );
        
        // Show toast if has urgent items and not viewed yet
        if (this.hasUrgentItems && !this.digestViewed) {
          setTimeout(() => {
            this.showDigestToast = true;
            // Auto-hide after 3 seconds
            setTimeout(() => {
              this.showDigestToast = false;
            }, 3000);
          }, 500);
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private createBreadcrumbs(): Breadcrumb[] {
    const breadcrumbs: Breadcrumb[] = [{ label: 'Home', url: '/home' }];
    let currentRoute: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    let currentUrl = '';

    while (currentRoute) {
      const primaryChild: ActivatedRouteSnapshot | undefined = currentRoute.children
        .find((child: ActivatedRouteSnapshot) => child.outlet === PRIMARY_OUTLET);
      if (!primaryChild) {
        break;
      }

      const routeUrl = primaryChild.url.map((segment: UrlSegment) => segment.path).join('/');
      if (routeUrl) {
        currentUrl = `${currentUrl}/${routeUrl}`;

        if (currentUrl !== '/home') {
          const routePath = primaryChild.routeConfig?.path ?? routeUrl;
          const label = this.getRouteLabel(primaryChild, routePath, routeUrl);
          breadcrumbs.push({ label, url: currentUrl });
        }
      }

      currentRoute = primaryChild;
    }

    return breadcrumbs;
  }

  private getRouteLabel(route: ActivatedRouteSnapshot, routePath: string, routeUrl: string): string {
    const breadcrumbFromRouteData = route.data?.['breadcrumb'];
    if (typeof breadcrumbFromRouteData === 'string' && breadcrumbFromRouteData.trim().length > 0) {
      return breadcrumbFromRouteData;
    }

    const normalizedRoute = routePath.split('/').find(part => part && !part.startsWith(':')) || routeUrl;

    const routeLabels: { [key: string]: string } = {
      'home': 'Home',
      'interactions': 'Interactions',
      'career-development': 'Career Development',
      'personal-development': 'Personal Development',
      'goals': 'Goals',
      'market-readiness': 'Market Readiness',
      'challenges': 'Challenges',
      'assessments': 'Assessments',
      'profile': 'Profile',
      'jobs': 'Job Opportunities',
      'search': 'Talent Search',
      'events': 'Leads',
      'analytics': 'Analytics',
      'my-recruiters': 'My Recruiters',
      'my-candidates': 'My Candidates',
      'email-sync': 'Email Sync',
      'job-ads': 'Job Ads',
      'applications': 'Applications',
      'users': 'Users',
      'companies': 'Companies',
      'dashboard': 'Dashboard',
      'outreach-ml': 'ML Data',
      'ml-prompt': 'Prompt',
      'ml-unknown-review': 'Review',
      'watchlist': 'Watchlist',
      'unauthorized': 'Unauthorized',
      'settings': 'Settings'
    };

    return routeLabels[normalizedRoute] || this.capitalizeFirstLetter(routeUrl);
  }

  private capitalizeFirstLetter(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  toggleProfileMenu(): void {
    this.isProfileMenuOpen = !this.isProfileMenuOpen;
    if (this.isProfileMenuOpen) {
      this.isNotificationsOpen = false;
    }
  }

  toggleNotifications(): void {
    this.isNotificationsOpen = !this.isNotificationsOpen;
    if (this.isNotificationsOpen) {
      this.isProfileMenuOpen = false;
      this.isDigestOpen = false;
    }
  }
  
  toggleDigest(): void {
    this.isDigestOpen = !this.isDigestOpen;
    if (this.isDigestOpen) {
      this.isProfileMenuOpen = false;
      this.isNotificationsOpen = false;
      
      // Mark as viewed and stop animation
      if (!this.digestViewed) {
        this.digestViewed = true;
        localStorage.setItem('digestViewed', 'true');
      }
    }
  }

  closeMenus(): void {
    this.isProfileMenuOpen = false;
    this.isNotificationsOpen = false;
    this.isDigestOpen = false;
  }

  toggleDrawer(): void {
    this.navDrawerService.toggle();
    this.closeMenus();
  }

  navigateTo(url: string): void {
    this.router.navigate([url]);
    this.closeMenus();
  }

  goToProfile(): void {
    this.navigateTo('/profile');
  }

  goToSettings(): void {
    this.navigateTo('/settings');
  }

  goToAdmin(): void {
    this.navigateTo('/admin');
  }

  isAdmin(): boolean {
    return this.authService.hasRole('MO_ADMIN');
  }

  isRecruiter(): boolean {
    return this.authService.hasRole('RECRUITER');
  }

  goToCandidates(): void {
    this.navigateTo('/recruiter/candidates');
    this.closeMenus();
  }

  logout(): void {
    this.authService.logout();
    this.closeMenus();
  }

  getUserInitials(): string {
    if (this.userName) {
      const parts = this.userName.split(' ');
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return this.userName.substring(0, 2).toUpperCase();
    }
    return 'U';
  }
  
  navigateToDigest(insight?: any): void {
    if (insight?.actionUrl) {
      this.router.navigate([insight.actionUrl]);
    } else {
      this.router.navigate(['/interactions/events']);
    }
    this.closeMenus();
  }
}
