'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import type { MemberWithStatus } from '@/types';

export default function SajuPage() {
  const { token } = useAuth();
  const [members, setMembers] = useState<MemberWithStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;

    fetch('/api/members', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setMembers(data.data ?? []))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">사주 분석</h1>
        <Link
          href="/service/member/new"
          className="px-4 py-2 bg-primary-500 text-white text-sm font-medium rounded-xl hover:bg-primary-600 transition-colors"
        >
          + 새로운 사람
        </Link>
      </div>

      {members.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">🔮</div>
          <p className="text-gray-500 mb-4">아직 등록된 사람이 없어요</p>
          <Link
            href="/service/member/new"
            className="inline-block px-6 py-3 bg-primary-500 text-white font-medium rounded-xl"
          >
            사주 보러 가기
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {members.map((member) => (
            <MemberCard key={member.id} member={member} />
          ))}
        </div>
      )}
    </div>
  );
}

function MemberCard({ member }: { member: MemberWithStatus }) {
  const statusDisplay = getStatusDisplay(member.pipelineStatus, member.isPaid);

  return (
    <Link
      href={`/service/saju/${member.id}`}
      className="block bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-gray-900">{member.name}</span>
            <span className="text-xs text-gray-400">{member.relation}</span>
          </div>
          <p className="text-sm text-gray-500">
            {member.birthDate} ({member.calendarType === 'solar' ? '양력' : '음력'})
            {member.birthTime ? ` ${member.birthTime}` : ''}
          </p>
        </div>
        <div className={`px-3 py-1.5 rounded-full text-sm font-medium ${statusDisplay.className}`}>
          {statusDisplay.label}
        </div>
      </div>
    </Link>
  );
}

function getStatusDisplay(status: string, isPaid: boolean) {
  if (isPaid) return { label: '✓ 열람완료', className: 'bg-green-50 text-green-700' };
  switch (status) {
    case 'ready': return { label: '준비중', className: 'bg-gray-50 text-gray-500' };
    case 'computing': return { label: '분석중...', className: 'bg-blue-50 text-blue-600 animate-pulse' };
    case 'completed': return { label: '1츄르', className: 'bg-primary-50 text-primary-700' };
    case 'error': return { label: '⚠ 오류', className: 'bg-red-50 text-red-600' };
    default: return { label: status, className: 'bg-gray-50 text-gray-500' };
  }
}
