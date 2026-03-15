import type { AIMessage } from '../provider';
import type { Member } from '@/types';

/**
 * 궁합 분석을 위한 AI 프롬프트 생성
 */
export function buildGunghapPrompt(member1: Member, member2: Member): AIMessage[] {
  return [
    {
      role: 'system',
      content: `당신은 한국 전통 궁합(宮合) 전문가입니다.
두 사람의 사주팔자를 기반으로 궁합을 분석합니다.

분석 시 다음 원칙을 따릅니다:
- 두 사람의 오행 상생상극 관계를 분석합니다.
- 성격, 감정, 생활방식, 가치관, 소통 5가지 영역을 평가합니다.
- 각 영역별 점수(0~100)와 종합 점수를 제공합니다.
- 긍정적이고 건설적인 조언을 제공합니다.

반드시 아래 JSON 형식으로 응답하세요.`,
    },
    {
      role: 'user',
      content: `다음 두 사람의 궁합을 분석해주세요:

[첫번째 사람]
- 이름: ${member1.name}
- 성별: ${member1.gender === 'M' ? '남성' : '여성'}
- 생년월일: ${member1.birthDate} (${member1.calendarType === 'solar' ? '양력' : '음력'})
- 출생시간: ${member1.birthTime ?? '모름'}

[두번째 사람]
- 이름: ${member2.name}
- 성별: ${member2.gender === 'M' ? '남성' : '여성'}
- 생년월일: ${member2.birthDate} (${member2.calendarType === 'solar' ? '양력' : '음력'})
- 출생시간: ${member2.birthTime ?? '모름'}

아래 JSON 형식으로 응답해주세요:
{
  "overallScore": 85,
  "compatibility": {
    "personality": { "score": 80, "description": "성격 궁합 분석 (2~3문장)" },
    "emotion": { "score": 90, "description": "감정 궁합 분석 (2~3문장)" },
    "lifestyle": { "score": 75, "description": "생활방식 궁합 분석 (2~3문장)" },
    "values": { "score": 85, "description": "가치관 궁합 분석 (2~3문장)" },
    "communication": { "score": 88, "description": "소통 궁합 분석 (2~3문장)" }
  },
  "strengths": ["강점 1", "강점 2", "강점 3"],
  "challenges": ["주의점 1", "주의점 2"],
  "advice": "종합 조언 (3~5문장)"
}`,
    },
  ];
}
