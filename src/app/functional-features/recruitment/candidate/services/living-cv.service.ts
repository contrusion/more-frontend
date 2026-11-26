import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { LivingCv, PublicLivingCv, WeaknessFocusAreaItem, WeaknessFocusAreasSummary } from '../models/goal.model';
import { environment } from '../../../../../environments/environment';

const severityRank: Record<WeaknessFocusAreaItem['severity'], number> = {
  BLOCKED: 0,
  CONCERN: 1,
  LISTED: 2
};

export function buildWeaknessFocusSummary(cv: LivingCv | null): WeaknessFocusAreasSummary {
  const skillMap = new Map<string, WeaknessFocusAreaItem>();
  for (const skill of cv?.skills ?? []) {
    const level = (skill.proficiencyLevel ?? '').toUpperCase();
    if (!['BEGINNER', 'INTERMEDIATE'].includes(level)) continue;

    const key = (skill.skillName ?? 'Skill focus').trim().toLowerCase();
    const item: WeaknessFocusAreaItem = skillMap.get(key) ?? {
      id: skill.id ?? `skill-${key}`,
      name: skill.skillName ?? 'Skill focus',
      type: 'SKILL',
      occurrenceCount: 0,
      lastSeen: cv?.lastUpdated ?? null,
      severity: level === 'BEGINNER' ? 'BLOCKED' : 'CONCERN',
      suggestedAction: 'Add a focused challenge or goal to build this skill.'
    };

    item.occurrenceCount += 1;
    item.lastSeen = item.lastSeen && cv?.lastUpdated && new Date(item.lastSeen) > new Date(cv.lastUpdated) ? item.lastSeen : cv?.lastUpdated ?? item.lastSeen;
    skillMap.set(key, item);
  }

  const dealBreakerMap = new Map<string, WeaknessFocusAreaItem>();
  const addDealBreaker = (item: WeaknessFocusAreaItem) => {
    const key = item.name.trim().toLowerCase();
    const existing = dealBreakerMap.get(key);
    if (existing) {
      existing.occurrenceCount += item.occurrenceCount;
      existing.lastSeen = existing.lastSeen && item.lastSeen && new Date(existing.lastSeen) > new Date(item.lastSeen)
        ? existing.lastSeen
        : item.lastSeen ?? existing.lastSeen;
      return;
    }
    dealBreakerMap.set(key, item);
  };

  for (const item of cv?.workExperience ?? []) {
    if (!item.gapReason?.trim()) continue;
    addDealBreaker({
      id: `gap-${item.id ?? crypto.randomUUID()}`,
      name: item.gapReason,
      type: 'DEAL_BREAKER',
      occurrenceCount: 1,
      lastSeen: item.updatedAt ?? cv?.lastUpdated ?? null,
      severity: 'CONCERN',
      suggestedAction: 'Add a short explanation or update your availability preferences.'
    });
  }

  for (const cert of cv?.certifications ?? []) {
    if (!cert.expiryDate || new Date(cert.expiryDate).getTime() >= Date.now()) continue;
    addDealBreaker({
      id: `cert-${cert.id ?? crypto.randomUUID()}`,
      name: cert.name ?? 'Certification needs attention',
      type: 'DEAL_BREAKER',
      occurrenceCount: 1,
      lastSeen: cert.expiryDate ?? cv?.lastUpdated ?? null,
      severity: 'BLOCKED',
      suggestedAction: 'Refresh or replace this certification before it becomes a blocker.'
    });
  }

  const overdueGoals = (cv?.goals ?? []).filter(goal =>
    goal.status !== 'COMPLETED' && goal.status !== 'ABANDONED' && !!goal.targetDate && new Date(goal.targetDate).getTime() < Date.now()
  );
  if (overdueGoals.length > 0) {
    addDealBreaker({
      id: 'goal-overdue',
      name: `${overdueGoals.length} goal${overdueGoals.length > 1 ? 's are' : ' is'} past target date`,
      type: 'DEAL_BREAKER',
      occurrenceCount: overdueGoals.length,
      lastSeen: overdueGoals.reduce((latest, goal) => {
        const goalDate = goal.updatedAt ?? goal.targetDate ?? cv?.lastUpdated ?? null;
        return latest && goalDate && new Date(latest) > new Date(goalDate) ? latest : goalDate ?? latest;
      }, null as string | null),
      severity: 'CONCERN',
      suggestedAction: 'Reset expectations and move at least one milestone forward this week.'
    });
  }

  const readinessThreshold = cv?.marketReadinessTier === 'BRONZE' || (cv && cv.marketReadinessScore < 600);
  if (readinessThreshold) {
    addDealBreaker({
      id: 'market-readiness',
      name: 'Market readiness is still below target',
      type: 'DEAL_BREAKER',
      occurrenceCount: 1,
      lastSeen: cv?.lastUpdated ?? null,
      severity: cv?.marketReadinessTier === 'BRONZE' ? 'BLOCKED' : 'CONCERN',
      suggestedAction: 'Strengthen the weakest readiness category and add one recent proof item this month.'
    });
  }

  const skillGaps = Array.from(skillMap.values())
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity] || b.occurrenceCount - a.occurrenceCount);

  const dealBreakers = Array.from(dealBreakerMap.values())
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity] || b.occurrenceCount - a.occurrenceCount);

  return {
    skillGaps,
    dealBreakers,
    lastUpdated: cv?.lastUpdated ?? null
  };
}

@Injectable({ providedIn: 'root' })
export class LivingCvService {
  private readonly base = `${environment.apiUrl}/api/candidates`;

  constructor(private http: HttpClient) {}

  getLivingCv(): Observable<LivingCv> {
    return this.http.get<LivingCv>(`${this.base}/living-cv`);
  }

  getWeaknessesAndFocusAreas(): Observable<WeaknessFocusAreasSummary> {
    return this.getLivingCv().pipe(
      map((cv) => buildWeaknessFocusSummary(cv)),
      catchError(() => of({ skillGaps: [], dealBreakers: [], lastUpdated: null }))
    );
  }

  getPublicLivingCv(alias: string): Observable<PublicLivingCv> {
    return this.http.get<PublicLivingCv>(`${this.base}/public/${encodeURIComponent(alias)}/living-cv`);
  }
}
