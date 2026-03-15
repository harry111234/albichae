import { FORTUNE_TYPES } from '@/lib/constants/fortune';
import { getHeavenlyStemIndex, getDayStemIndex } from '@/lib/date/converter';
import type { FortuneType } from '@/types';

/**
 * 생기복덕법(生氣福德法) 일일운세 계산기
 *
 * 알고리즘:
 * 1. 출생년의 천간(天干) 인덱스를 구한다.
 * 2. 대상일의 일진 천간 인덱스를 구한다.
 * 3. 두 천간의 차이를 구한다.
 * 4. 차이를 8로 나눈 나머지로 8단계 중 하나를 결정한다.
 *
 * 8단계 순환:
 * 생기(대길) → 천의(대길) → 복덕(대길) → 유혼(반길) →
 * 절체(반길) → 귀혼(소흉) → 화해(대흉) → 절명(대흉)
 */
export function calculateDailyFortune(
  birthYear: number,
  targetDate: string,
): FortuneType {
  // 출생년 천간 인덱스 (0~9)
  const birthStemIndex = getHeavenlyStemIndex(birthYear);

  // 대상일 일진 천간 인덱스 (0~9)
  const dayStemIndex = getDayStemIndex(targetDate);

  // 차이 계산 후 8단계 매핑
  const diff = dayStemIndex - birthStemIndex;
  const step = ((diff % 8) + 8) % 8;

  return FORTUNE_TYPES[step];
}

/**
 * 특정 달의 일별 운세를 미리 계산 (캘린더 뷰용)
 */
export function calculateMonthlyFortunes(
  birthYear: number,
  year: number,
  month: number,
): Map<string, FortuneType> {
  const result = new Map<string, FortuneType>();
  const daysInMonth = new Date(year, month, 0).getDate();

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    result.set(dateStr, calculateDailyFortune(birthYear, dateStr));
  }

  return result;
}
