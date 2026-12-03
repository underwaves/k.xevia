import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSite } from '@/context/SiteContext';
import { PageHeader } from '@/components/GhostBrideOrnaments';

export function LoginPage() {
  const { config } = useSite();
  const { customer, refreshAuth } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!config.features.enableCustomerAccounts) {
    return (
      <div className="container-x pt-14 pb-20">
        <div className="xevie-card max-w-md mx-auto p-8 text-center space-y-4">
          <h1 className="text-2xl font-medium">ระบบบัญชีลูกค้าปิดใช้งานอยู่</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            คุณสามารถสั่งซื้อสินค้าได้ทันทีโดยไม่ต้องสมัครสมาชิก และตรวจสอบออเดอร์ได้ที่หน้าติดตามพัสดุ
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link to="/shop" className="btn-primary">เลือกชมสินค้า</Link>
            <Link to="/track" className="btn-secondary">ติดตามพัสดุ</Link>
          </div>
        </div>
      </div>
    );
  }

  if (customer) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { email, display_name: displayName, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'ไม่สามารถดำเนินการได้');
        return;
      }

      await refreshAuth();
      navigate('/account');
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-x pb-20 max-w-md space-y-8">
      <PageHeader
        eyebrow="Member Account"
        title={mode === 'login' ? 'เข้าสู่ระบบลูกค้า' : 'สมัครสมาชิกใหม่'}
        subtitle="บันทึกที่อยู่จัดส่งและดูประวัติออเดอร์ (สั่งซื้อแบบไม่สมัครสมาชิกได้เสมอ)"
        chibiSrc="/art/chibi-hamster.webp"
        chibiAlt="เซวี่ต้อนรับสมาชิก"
      />

      <div className="xevie-card p-6 sm:p-7 space-y-6">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={mode === 'login' ? 'btn-primary text-sm' : 'btn-ghost text-sm'}
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>เข้าสู่ระบบ</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={mode === 'register' ? 'btn-primary text-sm' : 'btn-ghost text-sm'}
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>สมัครสมาชิก</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium mb-1.5">
                ชื่อที่แสดง
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="ชื่อเล่นหรือชื่อของคุณ"
                className="xevie-input"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium mb-1.5">
              อีเมล
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="xevie-input"
            />
          </div>

          <div>
            <label htmlFor="auth-pass" className="block text-sm font-medium mb-1.5">
              รหัสผ่าน {mode === 'register' && '(อย่างน้อย 8 ตัวอักษร)'}
            </label>
            <input
              id="auth-pass"
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="xevie-input"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3.5 rounded-xl border text-xs sm:text-sm"
              style={{
                backgroundColor: 'var(--danger-bg)',
                borderColor: 'var(--danger-border)',
                color: 'var(--danger-text)',
              }}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full min-h-[48px]">
            {loading
              ? 'กำลังดำเนินการ...'
              : mode === 'login'
                ? 'เข้าสู่ระบบ'
                : 'สร้างบัญชีลูกค้า'}
          </button>
        </form>
      </div>
    </div>
  );
}
