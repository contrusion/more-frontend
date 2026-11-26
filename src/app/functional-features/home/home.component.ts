import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ChallengeNudgeComponent } from '../../shared/components/challenge-nudge/challenge-nudge.component';
import { AuthService } from '../../none-functional-features/authentication-and-authorization/services/auth.service';
import { Subject, takeUntil } from 'rxjs';
import { MarketReadinessBreakdown } from '../recruitment/candidate/models/goal.model';
import { MarketReadinessService } from '../recruitment/candidate/services/market-readiness.service';
import { CandidateChallengeService } from '../recruitment/candidate/challenges/candidate-challenge.service';
import { CandidateChallengeView } from '../recruitment/candidate/challenges/challenge.model';
import { InteractionService } from '../interactions/services/interaction.service';
import { InteractionSummary, summariseInteractions } from '../interactions/utils/interaction-summary.util';
import { getInteractionsNavLinksForRole, NavLink } from '../../shared/navigation/interactions-nav';

interface NavigationTile {
  title: string;
  description: string;
  icon: string;
  route: string;
  color: string;
  roles?: string[];
  /** Sub-pages listed under the tile in the sidebar. */
  children?: readonly NavLink[];
}

interface CandidateWelcomeSummary {
  title: string;
  status: string;
  progressLabel: string;
  progressValue: string;
  description: string;
  nextStep: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, ChallengeNudgeComponent],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  userName: string = '';
  userEmail: string = '';
  userBio: string = '';
  userJobTitle: string = '';
  userRoles: string[] = [];
  userPersona: string | null = null;
  isSidebarOpen = false;
  marketReadiness: MarketReadinessBreakdown | null = null;
  interactionSummary: InteractionSummary | null = null;
  candidateWelcomeSummary: CandidateWelcomeSummary | null = null;
  candidateWelcomeState: 'loading' | 'ready' | 'empty' | 'error' = 'loading';
  challengeNudgeChallenges: CandidateChallengeView[] = [];
  private interactionsSubscribed = false;
  private marketReadinessLoaded = false;
  private marketReadinessFailed = false;
  private interactionSummaryLoaded = false;
  private interactionSummaryFailed = false;
  navigationTiles: NavigationTile[] = [
    {
      title: 'Leads',
      description: 'Track every recruiter conversation and next step across channels.',
      icon: 'pi pi-clipboard',
      route: '/interactions',
      color: '#0ea5e9',
      roles: ['APPLICANT', 'RECRUITER']
    },
    {
      title: 'Overview',
      description: 'Platform-wide health metrics and KPI dashboard',
      icon: 'pi pi-th-large',
      route: '/admin/dashboard',
      color: '#0ea5e9',
      roles: ['MO_ADMIN']
    },
    {
      title: 'User Management',
      description: 'Browse, search and manage all platform users',
      icon: 'pi pi-users',
      route: '/admin/users',
      color: '#0ea5e9',
      roles: ['MO_ADMIN']
    },
    {
      title: 'Email Classification',
      description: 'Configure and publish the labels and prompt used to classify incoming emails',
      icon: 'pi pi-send',
      route: '/admin/ml/classification/email',
      color: '#0ea5e9',
      roles: ['MO_ADMIN']
    },
    {
      title: 'ML Review',
      description: 'Review messages the classifier could not label to improve the model',
      icon: 'pi pi-clipboard',
      route: '/admin/ml-unknown-review',
      color: '#0ea5e9',
      roles: ['MO_ADMIN']
    },
    {
      title: 'Job Opportunities and Applications',
      description: 'Manage job postings and track applications',
      icon: 'pi pi-briefcase',
      route: '/jobs',
      color: '#0ea5e9',
      roles: ['APPLICANT']
    },
    {
      title: 'Job Ads',
      description: 'Post and manage job advertisements to attract matched candidates from the pool.',
      icon: 'pi pi-briefcase',
      route: '/recruiter/job-ads',
      color: '#0ea5e9',
      roles: ['RECRUITER']
    },
    {
      title: 'Talent Search',
      description: 'Search the full registry for candidates beyond the role-specific shortlist, including unclassified applicants.',
      icon: 'pi pi-search',
      route: '/search',
      color: '#0ea5e9',
      roles: ['RECRUITER']
    },
    {
      title: 'Candidate Pool',
      description: 'Review the role-specific shortlist of best-matching candidates built from the current job fit data.',
      icon: 'pi pi-users',
      route: '/recruiter/candidates',
      color: '#0ea5e9',
      roles: ['RECRUITER']
    },
    {
      title: 'Living CV',
      description: 'Keep your profile current with verified skills, role history, and proof of momentum across your career story.',
      icon: 'pi pi-id-card',
      route: '/career-development/living-cv',
      color: '#0ea5e9',
      roles: ['APPLICANT']
    },
    {
      title: 'Goals',
      description: 'Set and track your development goals, milestones, and growth actions across your next career move.',
      icon: 'pi pi-bullseye',
      route: '/career-development/goals',
      color: '#0ea5e9',
      roles: ['APPLICANT']
    },
    {
      title: 'Market Readiness',
      description: 'Review your score breakdown, weak domains, and the clearest next moves to improve your market position.',
      icon: 'pi pi-chart-line',
      route: '/career-development/market-readiness',
      color: '#0ea5e9',
      roles: ['APPLICANT']
    },
    {
      title: 'Settings',
      description: 'Manage your account and preferences',
      icon: 'pi pi-cog',
      route: '/settings',
      color: '#0ea5e9'
    }
  ];

  constructor(
    private authService: AuthService,
    private router: Router,
    private marketReadinessService: MarketReadinessService,
    private interactionService: InteractionService,
    private challengeService: CandidateChallengeService
  ) {}

  ngOnInit(): void {
    // Resolved here (not in the field initializer, which runs before constructor parameter properties are assigned).
    this.navigationTiles[0].children = getInteractionsNavLinksForRole(this.isApplicant() ? 'APPLICANT' : 'RECRUITER');

    this.authService.userData$
      .pipe(takeUntil(this.destroy$))
      .subscribe(userData => {
        if (userData) {
          this.userName = userData.name || userData.preferred_username || 'User';
          this.userEmail = userData.email || '';
          // Bio and jobTitle would need to come from your backend API
          // You may need to create a service to fetch user profile details
        }

        this.userRoles = this.authService.getUserRoles();
        this.userPersona = this.authService.getUserPersona();
        this.loadMarketReadinessSummary();
        this.loadChallengeNudge();
        this.loadInteractionSummary();
        this.resolveCandidateWelcomeSummary();
      });

    this.userRoles = this.authService.getUserRoles();
    this.userPersona = this.authService.getUserPersona();
    this.loadMarketReadinessSummary();
    this.loadChallengeNudge();
    this.loadInteractionSummary();
    this.resolveCandidateWelcomeSummary();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleSidebar(): void {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
    this.isSidebarOpen = false;
  }

  canAccessTile(tile: NavigationTile): boolean {
    // Show tiles without role restrictions to everyone
    if (!tile.roles || tile.roles.length === 0) {
      return true;
    }
    // Check if user has any of the required roles
    return tile.roles.some(role => this.authService.hasRole(role));
  }

  private loadMarketReadinessSummary(): void {
    if (!this.isApplicant()) {
      this.marketReadiness = null;
      this.marketReadinessLoaded = false;
      this.marketReadinessFailed = false;
      this.resolveCandidateWelcomeSummary();
      return;
    }

    this.marketReadinessService.getMyMarketReadiness()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (readiness) => {
          this.marketReadiness = readiness;
          this.marketReadinessLoaded = true;
          this.marketReadinessFailed = false;
          this.resolveCandidateWelcomeSummary();
        },
        error: () => {
          this.marketReadiness = null;
          this.marketReadinessLoaded = true;
          this.marketReadinessFailed = true;
          this.resolveCandidateWelcomeSummary();
        }
      });
  }

  isApplicant(): boolean {
    return this.userRoles.includes('APPLICANT') || this.authService.hasRole('APPLICANT');
  }

  /** Interaction totals only make sense for users who have interactions (applicants and recruiters). */
  showInteractionSummary(): boolean {
    return this.isApplicant() || this.authService.hasRole('RECRUITER');
  }

  private loadChallengeNudge(): void {
    if (!this.isApplicant()) {
      this.challengeNudgeChallenges = [];
      return;
    }

    this.challengeService.getAvailableChallenges()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: challenges => {
          this.challengeNudgeChallenges = challenges
            .filter(challenge => challenge.enrolmentStatus === null)
            .sort((a, b) => b.rewardPoints - a.rewardPoints)
            .slice(0, 3);
        },
        error: () => this.challengeNudgeChallenges = []
      });
  }

  private loadInteractionSummary(): void {
    if (this.interactionsSubscribed || !this.showInteractionSummary()) {
      this.resolveCandidateWelcomeSummary();
      return;
    }

    this.interactionsSubscribed = true;
    this.interactionService.getThreads()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (threads) => {
          this.interactionSummary = summariseInteractions(threads);
          this.interactionSummaryLoaded = true;
          this.interactionSummaryFailed = false;
          this.resolveCandidateWelcomeSummary();
        },
        error: () => {
          this.interactionSummary = null;
          this.interactionSummaryLoaded = true;
          this.interactionSummaryFailed = true;
          this.resolveCandidateWelcomeSummary();
        }
      });
  }

  showCandidateWelcomeSummary(): boolean {
    return this.isApplicant();
  }

  private resolveCandidateWelcomeSummary(): void {
    if (!this.isApplicant()) {
      this.candidateWelcomeSummary = null;
      this.candidateWelcomeState = 'empty';
      return;
    }

    const hasAnySignal = !!this.marketReadiness || !!this.interactionSummary;
    const hasAnyFailure = this.marketReadinessFailed || this.interactionSummaryFailed;

    if (!hasAnySignal && !this.marketReadinessLoaded && !this.interactionSummaryLoaded && !hasAnyFailure) {
      this.candidateWelcomeSummary = null;
      this.candidateWelcomeState = 'loading';
      return;
    }

    if (!hasAnySignal && hasAnyFailure) {
      this.candidateWelcomeSummary = null;
      this.candidateWelcomeState = 'error';
      return;
    }

    if (!hasAnySignal) {
      this.candidateWelcomeSummary = null;
      this.candidateWelcomeState = 'empty';
      return;
    }

    this.candidateWelcomeSummary = {
      title: this.getCandidateWelcomeTitle(),
      status: this.marketReadiness ? 'Career snapshot' : 'Profile still building',
      progressLabel: this.getCandidateProgressLabel(),
      progressValue: this.getCandidateProgressValue(),
      description: this.getCandidateWelcomeDescription(),
      nextStep: this.getCandidateWelcomeNextStep()
    };
    this.candidateWelcomeState = 'ready';
  }

  private getCandidateWelcomeTitle(): string {
    if (!this.marketReadiness) {
      return 'Welcome to your career workspace';
    }

    return `${this.marketReadiness.marketReadinessTier} readiness`;    
  }

  private getCandidateProgressLabel(): string {
    if (this.marketReadiness) {
      return 'Readiness score';
    }

    return 'Active leads';
  }

  private getCandidateProgressValue(): string {
    if (this.marketReadiness) {
      return `${this.marketReadiness.totalScore}`;
    }

    if (this.interactionSummary) {
      return `${this.interactionSummary.activeInteractions}`;
    }

    return '—';
  }

  private getCandidateWelcomeDescription(): string {
    if (this.marketReadiness) {
      if (this.marketReadiness.pointsToNextTier > 0) {
        return `${this.marketReadiness.pointsToNextTier} points to ${this.getNextTierLabel()} tier.`;
      }

      return 'You are already in the top readiness tier.';
    }

    if (this.interactionSummary) {
      return `${this.interactionSummary.newOpportunities} new leads are waiting for your response.`;
    }

    return 'Profile still building.';
  }

  private getCandidateWelcomeNextStep(): string {
    if (this.interactionSummary && this.interactionSummary.newOpportunities > 0) {
      return 'Review your newest leads and respond to the strongest fit first.';
    }

    if (this.marketReadiness && this.marketReadiness.pointsToNextTier > 0) {
      return `Focus on actions that move you ${this.marketReadiness.pointsToNextTier} points closer to ${this.getNextTierLabel()}.`;
    }

    if (this.challengeNudgeChallenges.length > 0) {
      return 'Complete one recommended challenge to keep your momentum high.';
    }

    return 'Update your Living CV to unlock stronger fit guidance and next-step coaching.';
  }

  getInteractionsTileTitle(): string {
    return this.isApplicant() ? 'Recruiter Leads' : 'Candidate Leads';
  }

  getActiveLeadsLabel(): string {
    return 'Active Leads';
  }

  getNewLeadsLabel(): string {
    return 'New Leads';
  }

  getNextTierLabel(): string {
    if (!this.marketReadiness) {
      return 'next tier';
    }

    switch (this.marketReadiness.marketReadinessTier) {
      case 'BRONZE':
        return 'Silver';
      case 'SILVER':
        return 'Gold';
      case 'GOLD':
        return 'Platinum';
      default:
        return 'next tier';
    }
  }

  getMarketReadinessLabel(): string {
    if (!this.marketReadiness) {
      return 'Market readiness';
    }

    return this.marketReadiness.pointsToNextTier > 0
      ? `Points to ${this.getNextTierLabel()}`
      : 'Top tier';
  }

  getMarketReadinessValue(): string {
    if (!this.marketReadiness) {
      return '—';
    }

    return this.marketReadiness.pointsToNextTier > 0
      ? this.marketReadiness.pointsToNextTier.toString()
      : 'Top tier';
  }

  getMarketReadinessSubtext(): string {
    if (!this.marketReadiness) {
      return 'Loading...';
    }

    return this.marketReadiness.pointsToNextTier > 0
      ? `Current tier: ${this.marketReadiness.marketReadinessTier}`
      : 'You have reached the highest tier';
  }

  getMarketReadinessPointsText(): string {
    if (!this.marketReadiness) {
      return '—';
    }

    if (this.marketReadiness.pointsToNextTier > 0) {
      return `${this.marketReadiness.pointsToNextTier} pts to next tier`;
    }

    return 'Top tier reached';
  }

  logout(): void {
    this.authService.logout();
  }

  getTileTitle(tile: NavigationTile): string {
    return tile.route === '/interactions' ? this.getInteractionsTileTitle() : tile.title;
  }

  getVisibleTiles(): NavigationTile[] {
    return this.navigationTiles.filter(tile => this.canAccessTile(tile));
  }

  getUserPersonaLabel(): string {
    if (!this.userPersona) {
      return 'Talent Persona';
    }

    switch (this.userPersona) {
      case 'PASSIVE_PROSPECT':
        return 'Passive Prospect';
      case 'WARM_LEAD':
        return 'Warm Lead';
      case 'ACTIVE_JOB_SEEKER':
        return 'Active Job Seeker';
      default:
        return 'Talent Persona';
    }
  }
}
