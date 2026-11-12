export interface CareerPathwayTemplate {
  id: string;
  currentRole: string;
  targetRole: string;
  summary: string;
  isPublic: boolean;
  isActive: boolean;
  isSubscribed: boolean;
  sourceCandidateId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}
