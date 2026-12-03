import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ClipboardList,
  Dices,
  Gift,
  Images,
  Lock,
  LogOut,
  Package,
  Palette,
  Settings,
  Sparkles,
  StickyNote,
} from 'lucide-react';
import { useSite } from '@/context/SiteContext';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminStoryTab } from './AdminStoryTab';
import { AdminCreditsTab } from './AdminCreditsTab';
import { AdminArtArchiveTab } from './AdminArtArchiveTab';
import { AdminWardrobeTab } from './AdminWardrobeTab';
import { AdminGachaTab } from './AdminGachaTab';
import { AdminEventsTab } from './AdminEventsTab';
import { AdminFanNotesTab } from './AdminFanNotesTab';
import { AdminSettingsTab } from './AdminSettingsTab';

type AdminTab =
  | 'orders'
  | 'products'
  | 'story'
  | 'gacha'
  | 'events'
  | 'wardrobe'
  | 'credits'
  | 'art'
  | 'notes'
  | 'settings';

export function AdminPage() {
  const { refreshConfig } = useSite();
  const [checking, setChecking] = useState(true);
  const [adminUser, setAdminUser] = useState<{ id: number; username: string } | null>(null);
  const [csrfToken, setCsrfToken] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const checkSession = async () => {
    setChecking(true);
    try {
      const res = await fetch('/api/admin/me');
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          setAdminUser(data.admin);
          setCsrfToken(data.csrfToken || '');
        } else {
          setAdminUser(null);
          setCsrfToken('');
        }
      }
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
        return;
      }
      setAdminUser(data.admin);
      setCsrfToken(data.csrfToken || '');
      setPassword('');
    } catch {
      setLoginError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: csrfToken ? { 'X-CSRF-Token': csrfToken } : {},
    });
    setAdminUser(null);
    setCsrfToken('');
  };

  if (checking) {
    return (
      <div className="container-x pt-20 pb-20 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        กำลังตรวจสอบสิทธิ์ผู้ดูแลร้าน...
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="container-x pt-14 pb-20 max-w-md">
        <div className="double-gold-outer">
          <div className="double-gold-inner p-7 sm:p-8 space-y-6">
            <div className="text-center space-y-2.5">
              <div
                className="w-12 h-12 mx-auto rounded-2xl flex items-center justify-center border"
                style={{
                  backgroundColor: 'var(--pink-soft)',
                  borderColor: 'var(--hairline-gold)',
                  color: 'var(--pink-light)',
                }}
              >
                <Lock className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="xevie-eyebrow !text-[0.72rem]">Store Admin</p>
              <h1 className="text-2xl font-medium">เข้าสู่ระบบผู้ดูแลร้าน</h1>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                สำหรับจัดการออเดอร์ ตรวจสลิป สินค้า เครดิต และการตั้งค่าร้าน Xevie
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="adm-user" className="block text-sm font-medium mb-1.5">
                  ชื่อผู้ใช้ผู้ดูแล
                </label>
                <input
                  id="adm-user"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="xevie-input"
                />
              </div>

              <div>
                <label htmlFor="adm-pass" className="block text-sm font-medium mb-1.5">
                  รหัสผ่าน
                </label>
                <input
                  id="adm-pass"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="xevie-input"
                />
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 p-3.5 rounded-xl border text-xs sm:text-sm"
                  style={{
                    backgroundColor: 'var(--danger-bg)',
                    borderColor: 'var(--danger-border)',
                    color: 'var(--danger-text)',
                  }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{loginError}</span>
                </div>
              )}

              <button type="submit" disabled={loggingIn} className="btn-primary w-full min-h-[48px]">
                {loggingIn ? 'กำลังตรวจสอบ...' : 'เข้าสู่หลังบ้าน'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'orders', label: 'ออเดอร์และสลิป', icon: ClipboardList },
    { id: 'products', label: 'สินค้าและโซน', icon: Package },
    { id: 'story', label: 'ประวัติเจ้าสาว', icon: BookOpen },
    { id: 'gacha', label: 'สุ่มกาชา', icon: Dices },
    { id: 'events', label: 'อีเว้นท์ & แจกของ', icon: Gift },
    { id: 'wardrobe', label: 'ห้องแต่งตัว & โมเดล', icon: Sparkles },
    { id: 'credits', label: 'เครดิตนักวาด', icon: Palette },
    { id: 'art', label: 'คลังผลงานอาร์ต', icon: Images },
    { id: 'notes', label: 'บอร์ดโน้ตแฟนคลับ', icon: StickyNote },
    { id: 'settings', label: 'ตั้งค่าร้าน', icon: Settings },
  ];

  return (
    <div className="container-x pt-8 sm:pt-10 pb-20 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="xevie-eyebrow is-left !text-[0.72rem]">Admin Dashboard</p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-medium">หลังบ้านร้าน Xevie (เซวี่)</h1>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            เข้าสู่ระบบในชื่อ: <strong style={{ color: 'var(--text)' }}>{adminUser.username}</strong>
          </p>
        </div>

        <button type="button" onClick={handleLogout} className="btn-ghost self-start text-sm">
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>ออกจากระบบผู้ดูแล</span>
        </button>
      </div>

      {/* แท็บเมนูหลังบ้าน */}
      <div
        className="flex flex-wrap gap-2 pb-4 border-b"
        style={{ borderColor: 'var(--border)' }}
        role="tablist"
        aria-label="หมวดการจัดการร้าน"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={active ? 'btn-primary text-sm px-5' : 'btn-ghost text-sm px-4'}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'orders' && <AdminOrdersTab csrfToken={csrfToken} />}
      {activeTab === 'products' && (
        <AdminProductsTab csrfToken={csrfToken} onStoreChanged={refreshConfig} />
      )}
      {activeTab === 'story' && (
        <AdminStoryTab csrfToken={csrfToken} onSettingsSaved={refreshConfig} />
      )}
      {activeTab === 'gacha' && (
        <AdminGachaTab csrfToken={csrfToken} onSettingsSaved={refreshConfig} />
      )}
      {activeTab === 'events' && <AdminEventsTab csrfToken={csrfToken} />}
      {activeTab === 'wardrobe' && (
        <AdminWardrobeTab csrfToken={csrfToken} onSettingsSaved={refreshConfig} />
      )}
      {activeTab === 'credits' && (
        <AdminCreditsTab csrfToken={csrfToken} onOpenArtTab={() => setActiveTab('art')} />
      )}
      {activeTab === 'art' && (
        <AdminArtArchiveTab csrfToken={csrfToken} onSettingsSaved={refreshConfig} />
      )}
      {activeTab === 'notes' && <AdminFanNotesTab csrfToken={csrfToken} />}
      {activeTab === 'settings' && (
        <AdminSettingsTab
          csrfToken={csrfToken}
          onSettingsSaved={refreshConfig}
          onCsrfTokenChange={setCsrfToken}
        />
      )}
    </div>
  );
}
