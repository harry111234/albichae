'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import type { Gender, CalendarType } from '@/types';

export default function NewMemberPage() {
  const router = useRouter();
  const { token } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [form, setForm] = useState({
    name: '',
    relation: '본인',
    gender: 'F' as Gender,
    birthDate: '',
    birthTime: '',
    calendarType: 'solar' as CalendarType,
    isLeapMonth: false,
    useYajasi: false,
  });

  const handleSubmit = async () => {
    if (!token) return;
    setSubmitting(true);

    try {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          birthTime: form.birthTime || null,
        }),
      });

      if (res.ok) {
        router.push('/service/saju');
      } else {
        const data = await res.json();
        alert(data.error?.message ?? '등록에 실패했습니다.');
      }
    } finally {
      setSubmitting(false);
      setShowConfirm(false);
    }
  };

  return (
    <div className="px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">새로운 사람 등록</h1>

      <div className="space-y-5">
        {/* 이름 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">이름</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="이름을 입력하세요"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-300 focus:border-primary-400 outline-none"
          />
        </div>

        {/* 관계 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">관계</label>
          <select
            value={form.relation}
            onChange={(e) => setForm({ ...form, relation: e.target.value })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-300 outline-none"
          >
            {['본인', '배우자', '연인', '부모', '자녀', '친구'].map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        {/* 성별 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">성별</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: 'F', label: '여성' },
              { value: 'M', label: '남성' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm({ ...form, gender: opt.value as Gender })}
                className={`py-3 rounded-xl font-medium transition-colors ${
                  form.gender === opt.value
                    ? 'bg-primary-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 양력/음력 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">달력</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: 'solar', label: '양력' },
              { value: 'lunar', label: '음력' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm({ ...form, calendarType: opt.value as CalendarType, isLeapMonth: false })}
                className={`py-3 rounded-xl font-medium transition-colors ${
                  form.calendarType === opt.value
                    ? 'bg-accent-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 윤달 (음력인 경우만) */}
        {form.calendarType === 'lunar' && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isLeapMonth}
              onChange={(e) => setForm({ ...form, isLeapMonth: e.target.checked })}
              className="w-5 h-5 rounded border-gray-300 text-primary-500"
            />
            <span className="text-sm text-gray-700">윤달</span>
          </label>
        )}

        {/* 생년월일 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">생년월일</label>
          <input
            type="date"
            value={form.birthDate}
            onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-300 outline-none"
          />
        </div>

        {/* 태어난 시간 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            태어난 시간 <span className="text-gray-400">(선택)</span>
          </label>
          <input
            type="time"
            value={form.birthTime}
            onChange={(e) => setForm({ ...form, birthTime: e.target.value })}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-300 outline-none"
          />
        </div>

        {/* 야자시 */}
        {form.birthTime && parseInt(form.birthTime.split(':')[0]) >= 23 && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.useYajasi}
              onChange={(e) => setForm({ ...form, useYajasi: e.target.checked })}
              className="w-5 h-5 rounded border-gray-300 text-primary-500"
            />
            <span className="text-sm text-gray-700">
              야자시 적용 (23시 이후를 당일로 계산)
            </span>
          </label>
        )}

        {/* 등록 버튼 */}
        <button
          type="button"
          onClick={() => setShowConfirm(true)}
          disabled={!form.name || !form.birthDate}
          className="w-full py-4 bg-primary-500 hover:bg-primary-600 disabled:bg-gray-300 text-white font-semibold rounded-2xl transition-colors"
        >
          등록하기
        </button>
      </div>

      {/* 확인 모달 */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h2 className="text-lg font-bold text-gray-900 mb-4">입력하신 내용이 맞나요?</h2>
            <div className="space-y-2 text-sm text-gray-600 mb-6">
              <p>이름: {form.name}</p>
              <p>성별: {form.gender === 'F' ? '여성' : '남성'}</p>
              <p>생년월일: {form.birthDate} ({form.calendarType === 'solar' ? '양력' : '음력'})</p>
              {form.birthTime && <p>시간: {form.birthTime}</p>}
            </div>
            <p className="text-xs text-red-500 mb-4">한번 저장하면 수정이 어려워요!</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="py-3 bg-gray-100 text-gray-600 rounded-xl font-medium"
              >
                다시 확인
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="py-3 bg-primary-500 text-white rounded-xl font-medium disabled:opacity-50"
              >
                {submitting ? '등록중...' : '확인'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
