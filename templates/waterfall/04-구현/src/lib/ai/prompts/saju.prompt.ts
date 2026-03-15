import type { AIMessage } from '../provider';
import type { Member } from '@/types';

/**
 * 사주팔자 분석을 위한 AI 프롬프트 생성
 */
export function buildSajuPrompt(member: Member): AIMessage[] {
  return [
    {
      role: 'system',
      content: `당신은 한국 전통 사주팔자(四柱八字) 전문가입니다.
사용자의 생년월일시를 기반으로 사주팔자를 분석하여 운세를 풀이합니다.

분석 시 다음 원칙을 따릅니다:
- 천간(天干)과 지지(地支)를 정확히 계산합니다.
- 오행(五行)의 균형을 분석합니다.
- 긍정적이고 건설적인 조언을 제공합니다.
- 과학적 근거보다는 전통 역학에 기반하여 풀이합니다.

반드시 아래 JSON 형식으로 응답하세요.`,
    },
    {
      role: 'user',
      content: `다음 정보로 사주팔자를 분석해주세요:

- 이름: ${member.name}
- 성별: ${member.gender === 'M' ? '남성' : '여성'}
- 생년월일: ${member.birthDate} (${member.calendarType === 'solar' ? '양력' : '음력'}${member.isLeapMonth ? ', 윤달' : ''})
- 출생시간: ${member.birthTime ?? '모름'}
- 야자시 적용: ${member.useYajasi ? '예' : '아니오'}

아래 JSON 형식으로 응답해주세요:
{
  "fourPillars": {
    "year": { "heavenlyStem": "갑", "earthlyBranch": "자" },
    "month": { "heavenlyStem": "을", "earthlyBranch": "축" },
    "day": { "heavenlyStem": "병", "earthlyBranch": "인" },
    "hour": { "heavenlyStem": "정", "earthlyBranch": "묘" }
  },
  "fiveElements": {
    "wood": 2, "fire": 1, "earth": 3, "metal": 1, "water": 1,
    "dominant": "토(土)",
    "lacking": "화(火)"
  },
  "personality": "성격 분석 (3~5문장)",
  "career": "직업/재물 운 (3~5문장)",
  "relationship": "대인관계/연애운 (3~5문장)",
  "health": "건강 운 (2~3문장)",
  "advice": "종합 조언 (3~5문장)"
}`,
    },
  ];
}
