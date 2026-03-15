'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getTodayKST } from '@/lib/date/converter';
import { FORTUNE_LEVEL_COLORS, FORTUNE_LEVEL_BG } from '@/lib/constants/fortune';
import type { MemberWithStatus, FortuneResult } from '@/types';

export default function FortunePage() {
  const { token } = useAuth();
  const [members, setMembers] = useState<MemberWithStatus[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [fortune, setFortune] = useState<FortuneResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch('/api/members', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        const list = data.data ?? [];
        setMembers(list);
        if (list.length > 0) setSelectedMemberId(list[0].id);
      });
  }, [token]);

  const fetchFortune = async () => {
    if (!token || !selectedMemberId) return;
    setLoading(true);

    try {
      const res = await fetch('/api/fortune/daily-senggibokduck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ memberId: selectedMemberId, today: getTodayKST() }),
      });
      const data = await res.json();
      setFortune(data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedMemberId) fetchFortune();
  }, [selectedMemberId]);

  return (
    <div className="px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">오늘의 운세</h1>

      {/* 멤버 선택 */}
      <select
        value={selectedMemberId}
        onChange={(e) => setSelectedMemberId(e.target.value)}
        className="w-full px-4 py-3 border border-gray-200 rounded-xl mb-6 outline-none"
      >
        <option value="">사람을 선택하세요</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>{m.name} ({m.relation})</option>
        ))}
      </select>

      {loading && (
        <div className="flex justify-center py-16">
          <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
        </div>
      )}

      {fortune && !loading && (
        <div className={`rounded-2xl p-6 ${FORTUNE_LEVEL_BG[fortune.fortuneLevel]}`}>
          <div className="text-center mb-6">
            <div className={`text-4xl font-bold mb-2 ${FORTUNE_LEVEL_COLORS[fortune.fortuneLevel]}`}>
              {fortune.fortuneTitle}
            </div>
            <div className={`text-lg font-semibold ${FORTUNE_LEVEL_COLORS[fortune.fortuneLevel]}`}>
              {fortune.fortuneLevel}
            </div>
          </div>

          <p className="text-gray-700 text-center leading-relaxed mb-6">
            {fortune.message}
          </p>

          {!fortune.isPaidDetail && (
            <button
              onClick={async () => {
                if (!token) return;
                const res = await fetch('/api/fortune/daily-senggibokduck/detail', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({ memberId: selectedMemberId, dateKey: fortune.dateKey }),
                });
                const data = await res.json();
                if (data.data) setFortune(data.data);
              }}
              className="w-full py-3 bg-white/80 hover:bg-white text-primary-700 font-medium rounded-xl border border-primary-200 transition-colors"
            >
              🐱 1냥으로 상세 운세 보기
            </button>
          )}

          {fortune.isPaidDetail && fortune.detailResult && (
            <div className="mt-4 space-y-3 bg-white/60 rounded-xl p-4">
              <DetailItem label="종합운" text={fortune.detailResult.overallLuck} />
              <DetailItem label="재물운" text={fortune.detailResult.moneyLuck} />
              <DetailItem label="애정운" text={fortune.detailResult.loveLuck} />
              <DetailItem label="건강운" text={fortune.detailResult.healthLuck} />
              <DetailItem label="조언" text={fortune.detailResult.advice} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DetailItem({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <span className="text-sm font-semibold text-gray-800">{label}</span>
      <p className="text-sm text-gray-600 mt-0.5">{text}</p>
    </div>
  );
}
