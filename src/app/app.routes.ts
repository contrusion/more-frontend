import { Routes } from '@angular/router';
import { AuthGuard } from './none-functional-features/authentication-and-authorization/guards/auth.guard';
import { RoleGuard } from './none-functional-features/authentication-and-authorization/guards/role.guard';
import { InteractionsAccessGuard } from './none-functional-features/authentication-and-authorization/guards/interactions-access.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full'
  },
  {
    path: 'login',
    data: { breadcrumb: 'Login' },
    loadComponent: () => import('./none-functional-features/authentication-and-authorization/components/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'callback',
    data: { breadcrumb: 'Sign-In Callback' },
    loadComponent: () => import('./none-functional-features/authentication-and-authorization/components/callback/call-back.component').then(m => m.CallbackComponent)
  },
  {
    path: 'home',
    loadComponent: () => import('./functional-features/home/home.component').then(m => m.HomeComponent),
    canActivate: [AuthGuard],
    data: { breadcrumb: 'Home' }
  },
  {
    path: 'interactions',
    loadComponent: () => import('./functional-features/interactions/interactions-layout.component').then(m => m.InteractionsLayoutComponent),
    canActivate: [AuthGuard, InteractionsAccessGuard],
    data: { breadcrumb: 'Leads' },
    children: [
      {
        path: '',
        redirectTo: 'analytics',
        pathMatch: 'full'
      },
      {
        path: 'events',
        data: { breadcrumb: 'Leads' },
        loadComponent: () => import('./functional-features/interactions/interactions.component').then(m => m.InteractionsComponent)
      },
      {
        path: 'analytics',
        data: { breadcrumb: 'Analytics' },
        loadComponent: () => import('./functional-features/interactions/analytics/interactions-analytics.component').then(m => m.InteractionsAnalyticsComponent)
      },
      {
        path: 'my-recruiters',
        data: { breadcrumb: 'My Recruiters' },
        loadComponent: () => import('./functional-features/interactions/relationship-list/relationship-list.component').then(m => m.RelationshipListComponent)
      },
      {
        path: 'my-candidates',
        data: { breadcrumb: 'My Candidates' },
        loadComponent: () => import('./functional-features/interactions/relationship-list/relationship-list.component').then(m => m.RelationshipListComponent)
      },
      {
        path: 'reconnection',
        data: { breadcrumb: 'Reconnection' },
        loadComponent: () => import('./functional-features/interactions/reconnection/reconnection.component').then(m => m.ReconnectionComponent)
      },
      {
        path: 'email-sync',
        data: { breadcrumb: 'Email Sync' },
        loadComponent: () => import('./functional-features/interactions/email-sync/email-sync.component').then(m => m.EmailSyncComponent)
      }
    ]
  },
  {
    path: 'admin',
    loadComponent: () => import('./functional-features/admin/admin.component').then(m => m.AdminComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['MO_ADMIN'], breadcrumb: 'Admin' },
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        data: { breadcrumb: 'Dashboard' },
        loadComponent: () => import('./functional-features/admin/dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent)
      },
      {
        path: 'outreach-ml',
        data: { breadcrumb: 'ML Data' },
        loadComponent: () => import('./functional-features/interactions/dataset-export/dataset-export.component').then(m => m.DatasetExportComponent)
      },
      {
        path: 'ml-prompt',
        redirectTo: 'ml/classification/email',
        pathMatch: 'full'
      },
      {
        path: 'ml',
        data: { breadcrumb: 'ML Configuration' },
        children: [
          {
            path: 'classification',
            data: { breadcrumb: 'Classification' },
            children: [
              {
                path: 'email',
                data: { breadcrumb: 'Email Classification' },
                loadComponent: () => import('./functional-features/admin/ml-prompt/ml-prompt-editor.component').then(m => m.MlPromptEditorComponent)
              },
              { path: '', redirectTo: 'email', pathMatch: 'full' }
            ]
          },
          {
            path: 'extraction',
            data: { breadcrumb: 'Data extraction' },
            children: [
              {
                path: 'job-spec',
                data: { breadcrumb: 'Job Spec Extraction', family: 'JOB_SPEC' },
                loadComponent: () => import('./functional-features/admin/ml-prompt/ml-extraction-prompts.component').then(m => m.MlExtractionPromptsComponent)
              },
              {
                path: 'opportunity-email',
                data: { breadcrumb: 'Opportunity Email Extraction', family: 'OPPORTUNITY_EMAIL' },
                loadComponent: () => import('./functional-features/admin/ml-prompt/ml-extraction-prompts.component').then(m => m.MlExtractionPromptsComponent)
              },
              { path: '', redirectTo: 'job-spec', pathMatch: 'full' }
            ]
          },
          {
            path: 'assessment',
            data: { breadcrumb: 'Assessment' },
            children: [
              {
                path: 'knowledge-freshness',
                data: { breadcrumb: 'Knowledge Freshness', family: 'KNOWLEDGE_FRESHNESS' },
                loadComponent: () => import('./functional-features/admin/ml-prompt/ml-generation-prompts.component').then(m => m.MlGenerationPromptsComponent)
              },
              {
                path: 'career-pathways',
                data: { breadcrumb: 'Career Pathways', family: 'CAREER_PATHWAY' },
                loadComponent: () => import('./functional-features/admin/ml-prompt/ml-generation-prompts.component').then(m => m.MlGenerationPromptsComponent)
              },
              {
                path: 'skill-verification',
                data: { breadcrumb: 'Skill Verification', family: 'SKILLS_VERIFICATION' },
                loadComponent: () => import('./functional-features/admin/ml-prompt/ml-generation-prompts.component').then(m => m.MlGenerationPromptsComponent)
              },
              {
                path: 'inquiry-email',
                data: { breadcrumb: 'Inquiry Email', family: 'INQUIRY_EMAIL' },
                loadComponent: () => import('./functional-features/admin/ml-prompt/ml-generation-prompts.component').then(m => m.MlGenerationPromptsComponent)
              },
              {
                path: 'action-email',
                data: { breadcrumb: 'Action Email', family: 'ACTION_EMAIL' },
                loadComponent: () => import('./functional-features/admin/ml-prompt/ml-generation-prompts.component').then(m => m.MlGenerationPromptsComponent)
              },
              {
                path: 'outbound-email',
                data: { breadcrumb: 'Outbound Email', family: 'OUTBOUND_EMAIL' },
                loadComponent: () => import('./functional-features/admin/ml-prompt/ml-generation-prompts.component').then(m => m.MlGenerationPromptsComponent)
              },
              { path: '', redirectTo: 'knowledge-freshness', pathMatch: 'full' }
            ]
          },
          { path: '', redirectTo: 'classification/email', pathMatch: 'full' }
        ]
      },
      {
        path: 'ml-unknown-review',
        data: { breadcrumb: 'Review' },
        loadComponent: () => import('./functional-features/admin/ml-prompt/ml-unknown-classifications.component').then(m => m.MlUnknownClassificationsComponent)
      },
      {
        path: 'users',
        data: { breadcrumb: 'Users' },
        loadComponent: () => import('./functional-features/admin/users/user-list.component').then(m => m.UserListComponent)
      },
      {
        path: 'users/:id',
        data: { breadcrumb: 'User Details' },
        loadComponent: () => import('./functional-features/admin/users/user-detail.component').then(m => m.UserDetailComponent)
      },
      {
        path: 'companies',
        data: { breadcrumb: 'Companies' },
        loadComponent: () => import('./functional-features/admin/companies/company-list.component').then(m => m.CompanyListComponent)
      },
      {
        path: 'challenges',
        data: { breadcrumb: 'Challenges' },
        loadComponent: () => import('./functional-features/admin/challenges/library/challenge-library.component').then(m => m.ChallengeLibraryComponent)
      },
      {
        path: 'challenges/new',
        data: { breadcrumb: 'New Challenge' },
        loadComponent: () => import('./functional-features/admin/challenges/editor/challenge-editor.component').then(m => m.ChallengeEditorComponent)
      },
      {
        path: 'challenges/:id/edit',
        data: { breadcrumb: 'Edit Challenge' },
        loadComponent: () => import('./functional-features/admin/challenges/editor/challenge-editor.component').then(m => m.ChallengeEditorComponent)
      }
    ]
  },
  {
    path: 'career-development',
    loadComponent: () => import('./functional-features/recruitment/recruitment-layout.component').then(m => m.RecruitmentLayoutComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['APPLICANT'], breadcrumb: 'Career Development' },
    children: [
      {
        path: '',
        redirectTo: 'living-cv',
        pathMatch: 'full'
      },
      {
        path: 'living-cv',
        data: { breadcrumb: 'Living CV' },
        loadComponent: () => import('./functional-features/recruitment/candidate/living-cv/living-cv.component').then(m => m.LivingCvComponent)
      },
      {
        path: 'market-readiness',
        data: { breadcrumb: 'Market Readiness' },
        loadComponent: () => import('./functional-features/recruitment/candidate/market-readiness/market-readiness-score/market-readiness-score.component').then(m => m.MarketReadinessScoreComponent)
      },
      {
        path: 'challenges',
        data: { breadcrumb: 'Challenges' },
        loadComponent: () => import('./functional-features/recruitment/candidate/challenges/challenge-feed/challenge-feed.component').then(m => m.ChallengeFeedComponent)
      },
      {
        path: 'assessments',
        data: { breadcrumb: 'Assessments' },
        loadComponent: () => import('./functional-features/recruitment/candidate/assessments/assessments.component').then(m => m.AssessmentsComponent)
      },
      {
        path: 'pathways',
        data: { breadcrumb: 'Career Pathways' },
        loadComponent: () => import('./functional-features/recruitment/candidate/pathway-library/career-pathway-library.component').then(m => m.CareerPathwayLibraryComponent)
      },
      {
        path: 'goals',
        data: { breadcrumb: 'Goals' },
        loadComponent: () => import('./functional-features/recruitment/candidate/goals/candidate-goals.component').then(m => m.CandidateGoalsComponent)
      },
      {
        path: 'work-experience',
        data: { breadcrumb: 'Work Experience' },
        loadComponent: () => import('./functional-features/recruitment/candidate/work-experience/work-experience.component').then(m => m.WorkExperienceComponent)
      },
      {
        path: 'education',
        data: { breadcrumb: 'Education' },
        loadComponent: () => import('./functional-features/recruitment/candidate/education/education.component').then(m => m.EducationComponent)
      },
      {
        path: 'certifications',
        data: { breadcrumb: 'Certifications' },
        loadComponent: () => import('./functional-features/recruitment/candidate/certifications/certifications.component').then(m => m.CertificationsComponent)
      },
      {
        path: 'references',
        data: { breadcrumb: 'References' },
        loadComponent: () => import('./functional-features/recruitment/candidate/references/references.component').then(m => m.ReferencesComponent)
      },
      {
        path: 'skills',
        data: { breadcrumb: 'Skills' },
        loadComponent: () => import('./functional-features/recruitment/candidate/skills/skills.component').then(m => m.SkillsComponent)
      },
    ]
  },
  {
    path: 'settings',
    loadComponent: () => import('./none-functional-features/authentication-and-authorization/components/settings/settings.component').then(m => m.SettingsComponent),
    canActivate: [AuthGuard],
    data: { breadcrumb: 'Settings' }
  },
  {
    path: 'profile',
    loadComponent: () => import('./none-functional-features/authentication-and-authorization/components/profile/profile.component').then(m => m.ProfileComponent),
    canActivate: [AuthGuard],
    data: { breadcrumb: 'Profile' }
  },
  {
    path: 'unauthorized',
    data: { breadcrumb: 'Unauthorized' },
    loadComponent: () => import('./shared/components/unauthorized/unauthorized.component').then(m => m.UnauthorizedComponent)
  },
  {
    path: 'jobs',
    loadComponent: () => import('./functional-features/recruitment/candidate/jobs/jobs-layout.component').then(m => m.JobsLayoutComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['APPLICANT'], breadcrumb: 'Job Opportunities' },
    children: [
      { path: '', redirectTo: 'opportunities', pathMatch: 'full' },
      {
        path: 'opportunities',
        data: { breadcrumb: 'Opportunities' },
        loadComponent: () => import('./functional-features/recruitment/candidate/jobs/opportunities/opportunity-feed.component').then(m => m.OpportunityFeedComponent)
      },
      {
        path: 'applications',
        data: { breadcrumb: 'Applications' },
        loadComponent: () => import('./functional-features/recruitment/candidate/jobs/applications/my-applications.component').then(m => m.MyApplicationsComponent)
      },
      {
        path: 'job-spec-fit',
        data: { breadcrumb: 'Role Fit Assessment' },
        loadComponent: () => import('./functional-features/recruitment/candidate/jobs/job-spec-fit/job-spec-fit-page.component').then(m => m.JobSpecFitPageComponent)
      }
    ]
  },
  {
    path: 'job-spec-fit',
    data: { breadcrumb: 'Role Fit Assessment' },
    redirectTo: 'jobs/job-spec-fit',
    pathMatch: 'full'
  },
  {
    path: 'search',
    loadComponent: () => import('./functional-features/recruitment/recruiter/talent-search/talent-search.component').then(m => m.TalentSearchComponent),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['RECRUITER'], breadcrumb: 'Talent Search' }
  },
  {
    path: 'recruiter',
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['RECRUITER'], breadcrumb: 'Recruiter' },
    loadComponent: () => import('./functional-features/recruitment/recruiter/recruiter-layout.component').then(m => m.RecruiterLayoutComponent),
    children: [
      {
        path: '',
        redirectTo: 'candidates',
        pathMatch: 'full'
      },
      {
        path: 'candidates',
        data: { breadcrumb: 'Candidates' },
        loadComponent: () => import('./functional-features/recruitment/recruiter/candidate-search/candidate-search.component').then(m => m.CandidateSearchComponent)
      },
      {
        path: 'job-ads',
        data: { breadcrumb: 'Job Ads' },
        loadComponent: () => import('./functional-features/recruitment/recruiter/job-ads/job-ads-list.component').then(m => m.JobAdsListComponent)
      },
      {
        path: 'watchlist',
        data: { breadcrumb: 'Watchlist' },
        loadComponent: () => import('./functional-features/recruitment/recruiter/watchlist/watchlist-dashboard.component').then(m => m.WatchlistDashboardComponent)
      },
      {
        path: 'job-ads/:jobAdId/applicants',
        data: { breadcrumb: 'Applicants' },
        loadComponent: () => import('./functional-features/recruitment/recruiter/job-ads/job-ad-applicants.component').then(m => m.JobAdApplicantsComponent)
      }
    ]
  },
  {
    path: 'register',
    data: { breadcrumb: 'Register' },
    loadComponent: () => import('./none-functional-features/authentication-and-authorization/components/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: '**',
    redirectTo: 'home'
  }
];
