import type { PipelineStatus } from './saju';

/** 궁합 분석 결과 */
export interface GunghapResult {
  id: string;
  userId: string;
  member1Id: string;
  member2Id: string;
  member1Name: string;
  member2Name: string;
  pipelineStatus: PipelineStatus;
  startedAt: Date | null;
  completedAt: Date | null;
  errorMessage: string | null;
  retryCount: number;
  isPaid: boolean;
  paidAt: Date | null;
  result: GunghapAnalysis | null;
  createdAt: Date;
  updatedAt: Date;
}

/** AI 궁합 분석 결과 */
export interface GunghapAnalysis {
  overallScore: number;
  compatibility: {
    personality: { score: number; description: string };
    emotion: { score: number; description: string };
    lifestyle: { score: number; description: string };
    values: { score: number; description: string };
    communication: { score: number; description: string };
  };
  strengths: string[];
  challenges: string[];
  advice: string;
}

/** 궁합 생성 DTO */
export interface CreateGunghapDTO {
  member1Id: string;
  member2Id: string;
}

/** 궁합 목록 아이템 */
export interface GunghapListItem {
  id: string;
  member1Name: string;
  member2Name: string;
  pipelineStatus: PipelineStatus;
  isPaid: boolean;
  createdAt: Date;
}
