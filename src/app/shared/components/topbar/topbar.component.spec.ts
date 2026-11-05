import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { TopbarComponent } from './topbar.component';
import { AuthService } from '../../../none-functional-features/authentication-and-authorization/services/auth.service';
import { DailyDigestService } from '../../../functional-features/interactions/services/daily-digest.service';
import { NavDrawerService } from '../../services/nav-drawer.service';
import { of, Subject } from 'rxjs';

type BreadcrumbTestSegment = string | {
  url: string;
  routePath?: string;
  breadcrumb?: string;
};

function buildRouteSnapshotTree(segments: BreadcrumbTestSegment[]): any {
  const root: any = { children: [], outlet: 'primary', url: [] };
  let current = root;

  for (const segment of segments) {
    const segmentUrl = typeof segment === 'string' ? segment : segment.url;
    const routePath = typeof segment === 'string' ? segment : (segment.routePath ?? segment.url);
    const breadcrumb = typeof segment === 'string' ? undefined : segment.breadcrumb;

    const child: any = {
      outlet: 'primary',
      url: [{ path: segmentUrl }],
      routeConfig: { path: routePath },
      data: breadcrumb ? { breadcrumb } : {},
      children: []
    };
    current.children = [child];
    current = child;
  }

  return root;
}

describe('TopbarComponent', () => {
  let component: TopbarComponent;
  let fixture: ComponentFixture<TopbarComponent>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockDailyDigestService: jasmine.SpyObj<DailyDigestService>;
  let mockNavDrawerService: jasmine.SpyObj<NavDrawerService>;
  let routerEventsSubject: Subject<any>;

  beforeEach(async () => {
    routerEventsSubject = new Subject();

    mockAuthService = jasmine.createSpyObj('AuthService', [
      'getUserRoles',
      'logout'
    ], {
      userData$: of({
        name: 'John Doe',
        email: 'john.doe@example.com',
        preferred_username: 'johndoe'
      })
    });

    mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
      events: routerEventsSubject.asObservable(),
      routerState: {
        snapshot: {
          root: buildRouteSnapshotTree([])
        }
      }
    });
    mockRouter.createUrlTree.and.returnValue({} as any);
    mockRouter.serializeUrl.and.returnValue('/');

    mockDailyDigestService = jasmine.createSpyObj('DailyDigestService', ['getDailyDigest']);
    mockDailyDigestService.getDailyDigest.and.returnValue(of({
      greeting: 'Good day',
      date: new Date(),
      insights: [],
      stats: {
        activeConversations: 0,
        interviewsScheduled: 0,
        needsAttention: 0,
        newThisWeek: 0
      }
    }));

    mockNavDrawerService = jasmine.createSpyObj('NavDrawerService', ['toggle', 'isOpen']);
    mockNavDrawerService.isOpen.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [TopbarComponent],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: { snapshot: {}, params: of({}), queryParams: of({}) } },
        { provide: DailyDigestService, useValue: mockDailyDigestService },
        { provide: NavDrawerService, useValue: mockNavDrawerService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TopbarComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load user data on init', () => {
    mockAuthService.getUserRoles.and.returnValue(['APPLICANT']);
    
    fixture.detectChanges();

    expect(component.userName).toBe('John Doe');
    expect(component.userEmail).toBe('john.doe@example.com');
    expect(component.userRoles).toEqual(['APPLICANT']);
  });

  it('should get user initials correctly', () => {
    component.userName = 'John Doe';
    expect(component.getUserInitials()).toBe('JD');

    component.userName = 'Jane';
    expect(component.getUserInitials()).toBe('JA');

    component.userName = '';
    expect(component.getUserInitials()).toBe('U');
  });

  it('should toggle profile menu', () => {
    expect(component.isProfileMenuOpen).toBe(false);
    
    component.toggleProfileMenu();
    expect(component.isProfileMenuOpen).toBe(true);
    
    component.toggleProfileMenu();
    expect(component.isProfileMenuOpen).toBe(false);
  });

  it('should close notifications when opening profile menu', () => {
    component.isNotificationsOpen = true;
    component.toggleProfileMenu();
    
    expect(component.isProfileMenuOpen).toBe(true);
    expect(component.isNotificationsOpen).toBe(false);
  });

  it('should toggle notifications', () => {
    expect(component.isNotificationsOpen).toBe(false);
    
    component.toggleNotifications();
    expect(component.isNotificationsOpen).toBe(true);
    
    component.toggleNotifications();
    expect(component.isNotificationsOpen).toBe(false);
  });

  it('should close profile menu when opening notifications', () => {
    component.isProfileMenuOpen = true;
    component.toggleNotifications();
    
    expect(component.isNotificationsOpen).toBe(true);
    expect(component.isProfileMenuOpen).toBe(false);
  });

  it('should close all menus', () => {
    component.isProfileMenuOpen = true;
    component.isNotificationsOpen = true;
    
    component.closeMenus();
    
    expect(component.isProfileMenuOpen).toBe(false);
    expect(component.isNotificationsOpen).toBe(false);
  });

  it('should navigate and close menus', () => {
    component.isProfileMenuOpen = true;
    
    component.navigateTo('/profile');
    
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/profile']);
    expect(component.isProfileMenuOpen).toBe(false);
  });

  it('should navigate to profile', () => {
    component.goToProfile();
    
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/profile']);
  });

  it('should navigate to settings', () => {
    component.goToSettings();
    
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/settings']);
  });

  it('should call logout on auth service', () => {
    component.logout();
    
    expect(mockAuthService.logout).toHaveBeenCalled();
    expect(component.isProfileMenuOpen).toBe(false);
  });

  it('should create breadcrumbs from route', () => {
    mockAuthService.getUserRoles.and.returnValue(['APPLICANT']);
    (mockRouter as any).routerState.snapshot.root = buildRouteSnapshotTree(['interactions', 'events']);

    fixture.detectChanges();

    expect(component.breadcrumbs).toEqual([
      { label: 'Home', url: '/home' },
      { label: 'Interactions', url: '/interactions' },
      { label: 'Leads', url: '/interactions/events' }
    ]);
  });

  it('should include Home breadcrumb when route is home', () => {
    mockAuthService.getUserRoles.and.returnValue(['APPLICANT']);
    (mockRouter as any).routerState.snapshot.root = buildRouteSnapshotTree(['home']);

    fixture.detectChanges();

    expect(component.breadcrumbs).toEqual([
      { label: 'Home', url: '/home' }
    ]);
  });

  it('should refresh breadcrumbs on navigation end', () => {
    mockAuthService.getUserRoles.and.returnValue(['APPLICANT']);
    (mockRouter as any).routerState.snapshot.root = buildRouteSnapshotTree(['jobs', 'opportunities']);
    fixture.detectChanges();

    (mockRouter as any).routerState.snapshot.root = buildRouteSnapshotTree(['career-development', 'goals']);
    routerEventsSubject.next(new NavigationEnd(1, '/jobs/opportunities', '/career-development/goals'));

    expect(component.breadcrumbs).toEqual([
      { label: 'Home', url: '/home' },
      { label: 'Career Development', url: '/career-development' },
      { label: 'Goals', url: '/career-development/goals' }
    ]);
  });

  it('should prefer route data breadcrumb over path-based label', () => {
    mockAuthService.getUserRoles.and.returnValue(['MO_ADMIN']);
    (mockRouter as any).routerState.snapshot.root = buildRouteSnapshotTree([
      { url: 'admin', breadcrumb: 'Admin' },
      { url: 'users', routePath: 'users/:id', breadcrumb: 'User Details' }
    ]);

    fixture.detectChanges();

    expect(component.breadcrumbs).toEqual([
      { label: 'Home', url: '/home' },
      { label: 'Admin', url: '/admin' },
      { label: 'User Details', url: '/admin/users' }
    ]);
  });

  it('should render username in template', () => {
    mockAuthService.getUserRoles.and.returnValue(['APPLICANT']);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const profileName = compiled.querySelector('.profile-name');
    
    expect(profileName?.textContent).toContain('John Doe');
  });

  it('should render user initials in avatar', () => {
    mockAuthService.getUserRoles.and.returnValue(['APPLICANT']);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const avatar = compiled.querySelector('.avatar span');
    
    expect(avatar?.textContent).toContain('JD');
  });
});
