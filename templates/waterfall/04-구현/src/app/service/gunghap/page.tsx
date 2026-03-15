'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import type { GunghapResult } from '@/types';

export default function GunghapPage() {
  const { token } = useAuth();
  const [list, setList] = useState<GunghapResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetch('/api/gunghap', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => setList(data.data ?? []))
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
        <h1 className="text-2xl font-bold text-gray-900">궁합</h1>
        <Link
          href="/service/gunghap/new"
          className="px-4 py-2 bg-primary-500 text-white text-sm font-medium rounded-xl hover:bg-primary-600 transition-colors"
        >
          + 궁합 보기
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">💕</div>
          <p className="text-gray-500 mb-4">아직 궁합 결과가 없어요</p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((item) => (
            <Link
              key={item.id}
              href={`/service/gunghap/${item.id}`}
              className="block bg-white rounded-2xl p-4 shadow-sm border border-gray-100"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{item.member1Name}</span>
                  <span className="text-pink-500">❤️</span>
                  <span className="font-semibold">{item.member2Name}</span>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  item.isPaid ? 'bg-green-50 text-green-700' :
                  item.pipeline.status === 'completed' ? 'bg-primary-50 text-primary-700' :
                  'bg-gray-50 text-gray-500'
                }`}>
                  {item.isPaid ? '✓ 열람완료' : item.pipeline.status === 'completed' ? '1츄르' : item.pipeline.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
