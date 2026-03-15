/**
 * ALBICHAE Cloud Functions
 *
 * Firestore onCreate 트리거로 AI 분석 파이프라인을 비동기 실행합니다.
 * - onSajuResultCreated: 멤버 생성 시 사주 분석 자동 시작
 * - onGunghapCreated: 궁합 생성 시 궁합 분석 자동 시작
 */

import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import OpenAI from 'openai';

initializeApp();
const db = getFirestore();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const AI_MODEL = process.env.AI_MODEL ?? 'gpt-4o';
const MAX_RETRIES = 3;

/**
 * 사주 분석 트리거
 * Firestore: users/{uid}/members/{memberId}/sajuResult/main 문서 생성 시 실행
 */
export const onSajuResultCreated = onDocumentCreated(
  'users/{uid}/members/{memberId}/sajuResult/{docId}',
  async (event) => {
    const { uid, memberId } = event.params;
    const sajuRef = db
      .collection('users').doc(uid)
      .collection('members').doc(memberId)
      .collection('sajuResult').doc('main');

    // 멤버 정보 조회
    const memberDoc = await db
      .collection('users').doc(uid)
      .collection('members').doc(memberId)
      .get();

    if (!memberDoc.exists) {
      console.error(`멤버를 찾을 수 없습니다: ${uid}/${memberId}`);
      return;
    }

    const member = memberDoc.data()!;

    // 파이프라인: computing
    await sajuRef.update({
      'pipeline.status': 'computing',
      'pipeline.startedAt': FieldValue.serverTimestamp(),
      'pipeline.errorMessage': null,
    });

    try {
      const response = await openai.chat.completions.create({
        model: AI_MODEL,
        messages: [
          {
            role: 'system',
            content: `당신은 한국 전통 사주팔자(四柱八字) 전문가입니다.
사용자의 생년월일시를 기반으로 사주팔자를 분석하여 운세를 풀이합니다.
긍정적이고 건설적인 조언을 제공합니다.
반드시 JSON 형식으로 응답하세요.`,
          },
          {
            role: 'user',
            content: `다음 정보로 사주팔자를 분석해주세요:
- 이름: ${member.name}
- 성별: ${member.gender === 'M' ? '남성' : '여성'}
- 생년월일: ${member.birthDate} (${member.calendarType === 'solar' ? '양력' : '음력'}${member.isLeapMonth ? ', 윤달' : ''})
- 출생시간: ${member.birthTime ?? '모름'}

JSON 형식:
{
  "fourPillars": {
    "year": { "heavenlyStem": "", "earthlyBranch": "" },
    "month": { "heavenlyStem": "", "earthlyBranch": "" },
    "day": { "heavenlyStem": "", "earthlyBranch": "" },
    "hour": { "heavenlyStem": "", "earthlyBranch": "" }
  },
  "fiveElements": {
    "wood": 0, "fire": 0, "earth": 0, "metal": 0, "water": 0,
    "dominant": "", "lacking": ""
  },
  "personality": "",
  "career": "",
  "relationship": "",
  "health": "",
  "advice": ""
}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 4096,
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error('AI 응답이 비어있습니다.');

      const result = JSON.parse(content);

      // 파이프라인: completed
      await sajuRef.update({
        'pipeline.status': 'completed',
        'pipeline.completedAt': FieldValue.serverTimestamp(),
        result,
        updatedAt: FieldValue.serverTimestamp(),
      });

      console.log(`사주 분석 완료: ${uid}/${memberId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
      console.error(`사주 분석 실패: ${uid}/${memberId}`, error);

      const currentDoc = await sajuRef.get();
      const retryCount = currentDoc.data()?.pipeline?.retryCount ?? 0;

      if (retryCount < MAX_RETRIES) {
        // 재시도
        await sajuRef.update({
          'pipeline.retryCount': retryCount + 1,
          'pipeline.status': 'ready',
          'pipeline.errorMessage': `재시도 ${retryCount + 1}/${MAX_RETRIES}: ${errorMessage}`,
        });
      } else {
        // 최종 실패
        await sajuRef.update({
          'pipeline.status': 'error',
          'pipeline.errorMessage': errorMessage,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    }
  },
);

/**
 * 궁합 분석 트리거
 * Firestore: gunghap/{gunghapId} 문서 생성 시 실행
 */
export const onGunghapCreated = onDocumentCreated(
  'gunghap/{gunghapId}',
  async (event) => {
    const { gunghapId } = event.params;
    const gunghapRef = db.collection('gunghap').doc(gunghapId);
    const gunghapDoc = await gunghapRef.get();

    if (!gunghapDoc.exists) return;

    const gunghap = gunghapDoc.data()!;

    // 두 멤버 조회
    const member1Doc = await db.doc(gunghap.member1Path).get();
    const member2Doc = await db.doc(gunghap.member2Path).get();

    if (!member1Doc.exists || !member2Doc.exists) {
      await gunghapRef.update({
        'pipeline.status': 'error',
        'pipeline.errorMessage': '멤버를 찾을 수 없습니다.',
      });
      return;
    }

    const member1 = member1Doc.data()!;
    const member2 = member2Doc.data()!;

    // 파이프라인: computing
    await gunghapRef.update({
      'pipeline.status': 'computing',
      'pipeline.startedAt': FieldValue.serverTimestamp(),
    });

    try {
      const response = await openai.chat.completions.create({
        model: AI_MODEL,
        messages: [
          {
            role: 'system',
            content: `당신은 한국 전통 궁합(宮合) 전문가입니다.
두 사람의 사주를 기반으로 궁합을 분석합니다.
긍정적이고 건설적인 조언을 제공합니다.
반드시 JSON 형식으로 응답하세요.`,
          },
          {
            role: 'user',
            content: `두 사람의 궁합을 분석해주세요:

[첫번째] ${member1.name} (${member1.gender === 'M' ? '남' : '여'}, ${member1.birthDate})
[두번째] ${member2.name} (${member2.gender === 'M' ? '남' : '여'}, ${member2.birthDate})

JSON 형식:
{
  "overallScore": 85,
  "compatibility": {
    "personality": { "score": 80, "description": "" },
    "emotion": { "score": 90, "description": "" },
    "lifestyle": { "score": 75, "description": "" },
    "values": { "score": 85, "description": "" },
    "communication": { "score": 88, "description": "" }
  },
  "strengths": ["", ""],
  "challenges": ["", ""],
  "advice": ""
}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 4096,
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error('AI 응답이 비어있습니다.');

      const result = JSON.parse(content);

      await gunghapRef.update({
        'pipeline.status': 'completed',
        'pipeline.completedAt': FieldValue.serverTimestamp(),
        result,
        updatedAt: FieldValue.serverTimestamp(),
      });

      console.log(`궁합 분석 완료: ${gunghapId}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
      console.error(`궁합 분석 실패: ${gunghapId}`, error);

      await gunghapRef.update({
        'pipeline.status': 'error',
        'pipeline.errorMessage': errorMessage,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  },
);
