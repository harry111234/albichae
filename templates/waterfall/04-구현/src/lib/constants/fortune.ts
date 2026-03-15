import type { FortuneType, FortuneLevel, FortuneName } from '@/types';

/**
 * 생기복덕 8단계 정의
 * 천간 차이의 modulo 8에 따라 결정
 */
export const FORTUNE_TYPES: FortuneType[] = [
  { step: 0, name: '생기', level: '대길', message: '새롭게 도전하고 싶은 일이 있다면 지금이 적기입니다.' },
  { step: 1, name: '천의', level: '대길', message: '하늘의 귀인이 돕는 날입니다.' },
  { step: 2, name: '복덕', level: '대길', message: '복과 덕이 가득한 날입니다.' },
  { step: 3, name: '유혼', level: '반길', message: '작은 흔들림이 있을 수 있으나 큰 문제는 없습니다.' },
  { step: 4, name: '절체', level: '반길', message: '사소한 다툼이 생길 수 있는 날입니다.' },
  { step: 5, name: '귀혼', level: '소흉', message: '마음이 복잡하고 혼란스러울 수 있는 날입니다.' },
  { step: 6, name: '화해', level: '대흉', message: '예상치 못한 구설수에 주의하세요.' },
  { step: 7, name: '절명', level: '대흉', message: '안정을 택하는 게 좋은 날입니다.' },
];

/** 운세 등급별 색상 매핑 */
export const FORTUNE_LEVEL_COLORS: Record<FortuneLevel, string> = {
  '대길': 'text-fortune-great',
  '반길': 'text-fortune-half',
  '소흉': 'text-fortune-minor',
  '대흉': 'text-fortune-bad',
};

/** 운세 등급별 배경색 */
export const FORTUNE_LEVEL_BG: Record<FortuneLevel, string> = {
  '대길': 'bg-red-50',
  '반길': 'bg-orange-50',
  '소흉': 'bg-purple-50',
  '대흉': 'bg-blue-50',
};

/** 천간 (Heavenly Stems) */
export const HEAVENLY_STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'] as const;

/** 지지 (Earthly Branches) */
export const EARTHLY_BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'] as const;

/** 12시진 시간대 매핑 */
export const JIJI_TIME_MAP: Array<{
  name: string;
  branch: string;
  start: string;
  end: string;
  representative: string;
}> = [
  { name: '자시', branch: '자', start: '23:00', end: '01:00', representative: '00:00' },
  { name: '축시', branch: '축', start: '01:00', end: '03:00', representative: '02:00' },
  { name: '인시', branch: '인', start: '03:00', end: '05:00', representative: '04:00' },
  { name: '묘시', branch: '묘', start: '05:00', end: '07:00', representative: '06:00' },
  { name: '진시', branch: '진', start: '07:00', end: '09:00', representative: '08:00' },
  { name: '사시', branch: '사', start: '09:00', end: '11:00', representative: '10:00' },
  { name: '오시', branch: '오', start: '11:00', end: '13:00', representative: '12:00' },
  { name: '미시', branch: '미', start: '13:00', end: '15:00', representative: '14:00' },
  { name: '신시', branch: '신', start: '15:00', end: '17:00', representative: '16:00' },
  { name: '유시', branch: '유', start: '17:00', end: '19:00', representative: '18:00' },
  { name: '술시', branch: '술', start: '19:00', end: '21:00', representative: '20:00' },
  { name: '해시', branch: '해', start: '21:00', end: '23:00', representative: '22:00' },
];
