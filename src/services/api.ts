import {
  ExtractedAttributes,
  ItemReport,
  VerificationQuestion,
  VerificationVerdict,
} from '../types';

export interface AnalyzeItemPayload {
  type: 'lost' | 'found';
  category: string;
  description: string;
  color: string;
  brandOrMarks: string;
  location: string;
  timestamp: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export interface RawMatchCandidateResult {
  candidateId: string;
  overallConfidence: number;
  visualAttributeScore: number;
  descriptionScore: number;
  timeProximityScore: number;
  locationProximityScore: number;
  explanation: string;
  sharedClues: string[];
  discrepancies: string[];
}

export interface GenerateVerificationResult {
  questions: VerificationQuestion[];
  evaluatorRubric: string;
}

export interface EvaluateVerificationResult {
  verdict: VerificationVerdict;
  confidenceScore: number;
  reasoning: string;
  followUpQuestion?: string;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string' && data.error.trim().length > 0
        ? data.error
        : `Request failed with status ${response.status}.`;
    throw new Error(message);
  }
  return data as T;
}

export async function analyzeItemWithGemini(
  payload: AnalyzeItemPayload
): Promise<ExtractedAttributes> {
  const result = await postJson<{ extracted: ExtractedAttributes }>('/api/analyze-item', payload);
  return result.extracted;
}

export async function matchItemsWithGemini(
  targetItem: ItemReport,
  candidates: ItemReport[]
): Promise<RawMatchCandidateResult[]> {
  const result = await postJson<{ matches: RawMatchCandidateResult[] }>('/api/match-items', {
    targetItem,
    candidates,
  });
  return result.matches;
}

export async function generateVerificationQuestions(
  lostItem: ItemReport,
  foundItem: ItemReport,
  matchExplanation: string
): Promise<GenerateVerificationResult> {
  return postJson<GenerateVerificationResult>('/api/verification/generate', {
    lostItem,
    foundItem,
    matchExplanation,
  });
}

export async function evaluateVerificationAnswers(params: {
  lostItem: ItemReport;
  foundItem: ItemReport;
  questions: VerificationQuestion[];
  answers: Record<string, string>;
  evaluatorRubric: string;
}): Promise<EvaluateVerificationResult> {
  return postJson<EvaluateVerificationResult>('/api/verification/evaluate', params);
}
