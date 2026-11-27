import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MarketReadinessNextStep } from '../../models/goal.model';

@Component({
  selector: 'app-next-steps-recommendation',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './next-steps-recommendation.component.html',
  styleUrls: ['./next-steps-recommendation.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NextStepsRecommendationComponent {
  @Input({ required: true }) nextSteps: MarketReadinessNextStep[] = [];
  @Input() tierPercentile = 0;
  @Input() pointsToNextTier = 0;
  @Input() nextTierThreshold = 0;

  shouldShowTierNudge(): boolean {
    return this.tierPercentile >= 90 && this.pointsToNextTier > 0;
  }

  tierNudgeMessage(): string {
    return `You need ${this.pointsToNextTier} more points to reach ${this.nextTierThreshold}. Only ${100 - this.tierPercentile}% of your tier are this close.`;
  }
}
