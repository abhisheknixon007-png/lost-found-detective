export type ReportType = 'lost' | 'found';

export type ItemCategory =
  | 'Phone'
  | 'Wallet'
  | 'Backpack'
  | 'Keys'
  | 'Laptop'
  | 'Umbrella'
  | 'Earbuds'
  | 'Accessories'
  | 'Other';

export type CaseStatus =
  | 'Reported'
  | 'Matched'
  | 'Verification Pending'
  | 'Verified'
  | 'Recovered';

export interface ExtractedAttributes {
  conciseTitle: string;
  category: string;
  color: string;
  material: string;
  brand: string;
  distinguishingFeatures: string[];
  summary: string;
}

export interface TimelineEvent {
  id: string;
  stage: CaseStatus;
  title: string;
  detail: string;
  timestamp: string;
}

export interface ItemReport {
  id: string;
  type: ReportType;
  title: string;
  category: ItemCategory;
  description: string;
  color: string;
  brandOrMarks: string;
  /** Sealed notes only known to the finder/custodian (never shown to claimant) */
  privateDetails?: string;
  location: string;
  timestamp: string;
  reportedAt: string;
  reporterName: string;
  reporterContact: string;
  photoUrl?: string;
  status: CaseStatus;
  extractedAttributes: ExtractedAttributes;
  timeline: TimelineEvent[];
}

export interface VerificationQuestion {
  id: string;
  prompt: string;
  focusArea: string;
}

export type VerificationVerdict = 'verified' | 'needs_more_info' | 'rejected';

export interface VerificationEvaluation {
  verdict: VerificationVerdict;
  confidenceScore: number;
  reasoning: string;
  followUpQuestion?: string;
  evaluatedAt: string;
}

export interface VerificationSession {
  questions: VerificationQuestion[];
  /** Kept sealed for AI evaluation only; never rendered to claimant */
  evaluatorRubric: string;
  answers: Record<string, string>;
  evaluation?: VerificationEvaluation;
  createdAt: string;
}

export interface HandoverPlan {
  pickupLocation: string;
  pickupTime: string;
  notes: string;
  scheduledAt: string;
  completedAt?: string;
}

export interface MatchRecord {
  id: string;
  lostItemId: string;
  foundItemId: string;
  overallConfidence: number;
  visualAttributeScore: number;
  descriptionScore: number;
  timeProximityScore: number;
  locationProximityScore: number;
  explanation: string;
  sharedClues: string[];
  discrepancies: string[];
  createdAt: string;
  /** Minutes elapsed between report and match creation, for average match time stat */
  matchTimeMinutes: number;
  dismissed?: boolean;
  verification?: VerificationSession;
  handover?: HandoverPlan;
}

export type NotificationKind = 'match' | 'verification' | 'approval' | 'recovery' | 'system';

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  relatedItemId?: string;
  relatedMatchId?: string;
}

export type ToastTone = 'success' | 'info' | 'error' | 'warning';

export interface ToastMessage {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

export type ActiveTab = 'dashboard' | 'report' | 'matches' | 'notifications' | 'cases';
