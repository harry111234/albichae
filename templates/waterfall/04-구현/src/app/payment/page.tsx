'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import type { CreditPackage, CreditBalance } from '@/types';

export default function PaymentPage() {
  const { token } = useAuth();
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;

    Promise.all([
      fetch('/api/payments/packages', { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json()),
      fetch('/api/credits/balance', { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json()),
    ]).then(([pkgData, balData]) => {
      setPackages(pkgData.data ?? []);
      setBalance(balData.data);
      setLoading(false);
    });
  }, [token]);

  const handleCheckout = async (packageId: string) => {
    if (!token) return;

    const res = await fetch('/api/payments/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ packageId, returnUrl: `${window.location.origin}/payment/complete` }),
    });

    const data = await res.json();
    if (data.data?.checkoutUrl) {
      window.location.href = data.data.checkoutUrl;
    }
  };

  const handleExchange = async () => {
    if (!token) return;

    const res = await fetch('/api/credits/nyang/exchange', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();
    if (data.data) {
      setBalance({ credit: data.data.creditAfter, creditNyang: data.data.nyangAfter });
      alert(`${data.data.exchangedCredit}츄르로 환전되었습니다!`);
    } else {
      alert(data.error?.message ?? '환전에 실패했습니다.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">충전소</h1>

      {/* 잔액 카드 */}
      {balance && (
        <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-2xl p-6 text-white mb-6">
          <p className="text-sm opacity-80 mb-1">내 잔액</p>
          <div className="flex items-end gap-4">
            <div>
              <span className="text-3xl font-bold">{balance.credit}</span>
              <span className="text-sm ml-1">츄르</span>
            </div>
            <div>
              <span className="text-2xl font-bold">{balance.creditNyang}</span>
              <span className="text-sm ml-1">냥</span>
            </div>
          </div>
          {balance.creditNyang >= 3 && (
            <button
              onClick={handleExchange}
              className="mt-3 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-sm font-medium transition-colors"
            >
              냥 → 츄르 환전 ({Math.floor(balance.creditNyang / 3)}츄르)
            </button>
          )}
        </div>
      )}

      {/* 패키지 목록 */}
      <h2 className="text-lg font-semibold text-gray-900 mb-3">츄르 패키지</h2>
      <div className="space-y-3">
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className={`bg-white rounded-2xl p-4 border ${pkg.isBest ? 'border-primary-400 ring-2 ring-primary-100' : 'border-gray-100'} relative`}
          >
            {pkg.isBest && (
              <span className="absolute -top-2.5 right-4 bg-primary-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                BEST
              </span>
            )}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{pkg.name}</h3>
                <p className="text-sm text-gray-500 mt-0.5">
                  {pkg.churr}츄르
                  {pkg.bonus > 0 && <span className="text-primary-600"> +{pkg.bonus}보너스</span>}
                  {pkg.nyang > 0 && <span className="text-accent-500"> +{pkg.nyang}냥</span>}
                </p>
              </div>
              <button
                onClick={() => handleCheckout(pkg.id)}
                className="px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white font-medium rounded-xl transition-colors"
              >
                {pkg.price.toLocaleString()}원
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
