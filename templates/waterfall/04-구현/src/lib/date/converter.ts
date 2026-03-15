import { HEAVENLY_STEMS, EARTHLY_BRANCHES, JIJI_TIME_MAP } from '@/lib/constants/fortune';

/** 음력 날짜 정보 */
export interface LunarDate {
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
}

/** 야자시 보정 결과 */
export interface AdjustedDateTime {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  isYajasi: boolean;
  adjustedDate: string; // 보정된 날짜
}

/** 시진 정보 */
export interface JijiTimeInfo {
  name: string;
  branch: string;
  representative: string;
}

/**
 * 연도의 천간 인덱스를 구한다.
 * 갑(0) ~ 계(9) 순환: (year - 4) % 10
 * 예: 1984년 → (1984 - 4) % 10 = 0 → 갑
 */
export function getHeavenlyStemIndex(year: number): number {
  return ((year - 4) % 10 + 10) % 10;
}

/**
 * 연도의 지지 인덱스를 구한다.
 * 자(0) ~ 해(11) 순환: (year - 4) % 12
 */
export function getEarthlyBranchIndex(year: number): number {
  return ((year - 4) % 12 + 12) % 12;
}

/**
 * 연도의 천간을 반환
 */
export function getHeavenlyStem(year: number): string {
  return HEAVENLY_STEMS[getHeavenlyStemIndex(year)];
}

/**
 * 연도의 지지를 반환
 */
export function getEarthlyBranch(year: number): string {
  return EARTHLY_BRANCHES[getEarthlyBranchIndex(year)];
}

/**
 * 일주의 천간 인덱스를 구한다 (일진 계산).
 * 기준일(2000-01-01 = 갑진일, 천간 인덱스 0)으로부터의 차이로 계산.
 */
export function getDayStemIndex(dateStr: string): number {
  const baseDate = new Date('2000-01-01T00:00:00+09:00');
  const targetDate = new Date(`${dateStr}T00:00:00+09:00`);
  const diffDays = Math.floor((targetDate.getTime() - baseDate.getTime()) / (1000 * 60 * 60 * 24));
  return ((diffDays % 10) + 10) % 10;
}

/**
 * 시간(HH:MM)을 시진 정보로 변환
 */
export function getJijiTime(time: string | null): JijiTimeInfo | null {
  if (!time) return null;

  const [hours] = time.split(':').map(Number);
  // 23~01 → 자시, 01~03 → 축시, ...
  const index = hours === 23 ? 0 : Math.floor(((hours + 1) % 24) / 2);
  const jiji = JIJI_TIME_MAP[index];

  return {
    name: jiji.name,
    branch: jiji.branch,
    representative: jiji.representative,
  };
}

/**
 * 야자시(夜子時) 보정: 23:00~01:00 출생 시 날짜 보정
 * useYajasi=true → 23:00 이후도 당일로 간주
 * useYajasi=false → 23:00 이후는 다음날로 간주 (기본)
 */
export function applyYajasi(
  date: string,
  time: string | null,
  useYajasi: boolean,
): AdjustedDateTime {
  if (!time) {
    return { date, time: '', isYajasi: false, adjustedDate: date };
  }

  const [hours] = time.split(':').map(Number);
  const isYajasi = hours >= 23;

  let adjustedDate = date;
  if (isYajasi && !useYajasi) {
    // 야자시 미사용: 23시 이후는 다음날로 간주
    const d = new Date(`${date}T00:00:00+09:00`);
    d.setDate(d.getDate() + 1);
    adjustedDate = d.toISOString().split('T')[0];
  }

  return { date, time, isYajasi, adjustedDate };
}

/**
 * 양력 날짜 유효성 검증 (1900-01-01 ~ 2100-09-23)
 */
export function validateSolarDate(dateStr: string): boolean {
  const date = new Date(`${dateStr}T00:00:00+09:00`);
  if (isNaN(date.getTime())) return false;

  const min = new Date('1900-01-01T00:00:00+09:00');
  const max = new Date('2100-09-23T00:00:00+09:00');

  return date >= min && date <= max;
}

/**
 * 시간 형식 검증 (HH:MM, 00:00~23:59)
 */
export function validateTime(time: string): boolean {
  const match = time.match(/^(\d{2}):(\d{2})$/);
  if (!match) return false;

  const [, h, m] = match;
  const hours = parseInt(h, 10);
  const minutes = parseInt(m, 10);

  // 24:00 → 00:00 자동 보정
  if (hours === 24 && minutes === 0) return true;

  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

/**
 * KST 기준 오늘 날짜 (YYYY-MM-DD)
 */
export function getTodayKST(): string {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().split('T')[0];
}
