/** AI 파이프라인 상태 */
export type PipelineStatus = 'ready' | 'computing' | 'completed' | 'error';

/** 파이프라인 정보 */
export interface Pipeline {
  status: PipelineStatus;
  startedAt: Date | null;
  completedAt: Date | null;
  errorMessage: string | null;
  retryCount: number;
}

/** 사주 분석 결과 */
export interface SajuResult {
  id: string;
  memberId: string;
  userId: string;
  pipelineStatus: PipelineStatus;
  startedAt: Date | null;
  completedAt: Date | null;
  errorMessage: string | null;
  retryCount: number;
  isPaid: boolean;
  paidAt: Date | null;
  result: SajuAnalysis | null;
  createdAt: Date;
  updatedAt: Date;
}

/** AI 사주 분석 결과 */
export interface SajuAnalysis {
  fourPillars: {
    year: { heavenlyStem: string; earthlyBranch: string };
    month: { heavenlyStem: string; earthlyBranch: string };
    day: { heavenlyStem: string; earthlyBranch: string };
    hour: { heavenlyStem: string; earthlyBranch: string } | null;
  };
  fiveElements: {
    wood: number;
    fire: number;
    earth: number;
    metal: number;
    water: number;
    dominant: string;
    lacking: string;
  };
  personality: string;
  career: string;
  relationship: string;
  health: string;
  advice: string;
}

/** 사주 상태 응답 */
export interface SajuStatusResponse {
  memberId: string;
  memberName: string;
  pipelineStatus: PipelineStatus;
  isPaid: boolean;
  errorMessage: string | null;
}
