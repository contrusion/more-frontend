import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CandidateSkillService } from '../services/candidate-skill.service';

interface SkillAssessmentQuestion {
  prompt: string;
  choices: string[];
  correctIndex: number;
}

@Component({
  selector: 'app-assessments',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './assessments.component.html',
  styleUrls: ['./assessments.component.css']
})
export class AssessmentsComponent implements OnInit {
  selectedSkill = signal<{ userSkillId: string; skillId: string; name: string } | null>(null);
  verificationStarted = signal(false);
  verificationResult = signal<'pending' | 'passed' | 'failed'>('pending');
  isUpdating = signal(false);
  currentQuestionIndex = signal(0);
  answers = signal<number[]>([]);
  assessmentScore = signal(0);

  readonly skillAssessmentQuestions: SkillAssessmentQuestion[] = [
    {
      prompt: 'Which statement best describes a strong working understanding of the skill?',
      choices: [
        'You can explain the concept and apply it in a practical context.',
        'You only recognise the word in a job description.',
        'You have seen it once in a tutorial and can copy-paste the code.'
      ],
      correctIndex: 0
    },
    {
      prompt: 'What makes a skill claim credible enough to count as verified evidence?',
      choices: [
        'It is shown in a relevant professional context with a clear example.',
        'It was added to a profile with no proof attached.',
        'It appears in a recruiter note without supporting evidence.'
      ],
      correctIndex: 0
    },
    {
      prompt: 'A verified skill should contribute to profile strength only when it is:',
      choices: [
        'Trustworthy and backed by relevant evidence.',
        'Simply present in the candidate profile.',
        'Repeated across unrelated job titles.'
      ],
      correctIndex: 0
    }
  ];

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly candidateSkillService = inject(CandidateSkillService);

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const userSkillId = params.get('userSkillId') || params.get('skillId');
      const skillId = params.get('skillId');
      const skillName = params.get('skillName');
      const verificationMode = params.get('verificationMode');

      if (verificationMode === 'skill' && userSkillId && skillName) {
        this.selectedSkill.set({
          userSkillId,
          skillId: skillId ?? userSkillId,
          name: skillName
        });
      }
    });
  }

  startVerification(): void {
    this.verificationStarted.set(true);
    this.verificationResult.set('pending');
    this.currentQuestionIndex.set(0);
    this.answers.set([]);
    this.assessmentScore.set(0);
  }

  recordAnswer(selectedIndex: number): void {
    const currentIndex = this.currentQuestionIndex();
    const currentQuestion = this.skillAssessmentQuestions[currentIndex];
    const nextAnswers = [...this.answers()];
    nextAnswers[currentIndex] = selectedIndex;
    this.answers.set(nextAnswers);

    const isCorrect = selectedIndex === currentQuestion.correctIndex;
    const currentScore = this.assessmentScore();
    this.assessmentScore.set(isCorrect ? currentScore + 1 : currentScore);

    if (currentIndex >= this.skillAssessmentQuestions.length - 1) {
      const passed = this.assessmentScore() >= 2;
      this.completeVerification(passed);
      return;
    }

    this.currentQuestionIndex.set(currentIndex + 1);
  }

  completeVerification(passed: boolean): void {
    const skill = this.selectedSkill();
    if (!skill || !skill.userSkillId) {
      return;
    }

    this.isUpdating.set(true);
    this.candidateSkillService.update(skill.userSkillId, { isVerified: passed })
      .subscribe({
        next: () => {
          this.verificationResult.set(passed ? 'passed' : 'failed');
          this.isUpdating.set(false);
        },
        error: () => {
          this.verificationResult.set('failed');
          this.isUpdating.set(false);
        }
      });
  }

  retryVerification(): void {
    this.startVerification();
  }

  backToSkills(): void {
    this.router.navigate(['/career-development/skills']);
  }

  currentQuestion(): SkillAssessmentQuestion {
    return this.skillAssessmentQuestions[this.currentQuestionIndex()];
  }

  answerCount(): number {
    return this.answers().filter(a => a !== undefined).length;
  }
}