import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, MapPin, Package, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ORDER_STATUS_LABELS, type OrderPublicView, type SavedAddress } from '@/types';

export function AccountPage() {
  const { customer, csrfToken, loading, logout } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [orders, setOrders] = useState<OrderPublicView[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);

  const [label, setLabel] = useState('ที่อยู่หลัก');
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = async () => {
    const [addrRes, ordRes] = await Promise.all([
      fetch('/api/account/addresses'),
      fetch('/api/account/orders'),
    ]);
    if (addrRes.ok) {
      const d = await addrRes.json();
      setAddresses(d.addresses || []);
    }
    if (ordRes.ok) {
      const d = await ordRes.json();
      setOrders(d.orders || []);
    }
  };

  useEffect(() => {
    if (!loading && !customer) {
      navigate('/login', { replace: true });
      return;
    }
    if (customer) {
      loadData();
    }
  }, [customer, loading, navigate]);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = await fetch('/api/account/addresses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
      },
      body: JSON.stringify({
        label,
        recipient_name: recipientName,
        phone,
        address_line: addressLine,
        province,
        postal_code: postalCode,
        is_default: addresses.length === 0,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFormError(data.error || 'ไม่สามารถบันทึกที่อยู่ได้');
      return;
    }
    setRecipientName('');
    setPhone('');
    setAddressLine('');
    setProvince('');
    setPostalCode('');
    setShowAddForm(false);
    loadData();
  };

  const handleDeleteAddress = async (id: number) => {
    await fetch(`/api/account/addresses/${id}`, {
      method: 'DELETE',
      headers: csrfToken ? { 'X-CSRF-Token': csrfToken } : {},
    });
    loadData();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (loading || !customer) return null;

  return (
    <div className="container-x pt-10 pb-20 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="xevie-eyebrow is-left !text-[0.72rem]">My Account</p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-medium">
            สวัสดีคุณ {customer.display_name}
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            {customer.email}
          </p>
        </div>

        <button type="button" onClick={handleLogout} className="btn-ghost self-start text-sm">
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>ออกจากระบบ</span>
        </button>
      </div>

      <div className="hairline" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* ที่อยู่ที่บันทึกไว้ */}
        <section className="lg:col-span-5 xevie-card p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-medium flex items-center gap-2">
              <MapPin className="w-5 h-5" style={{ color: 'var(--gold-text)' }} aria-hidden="true" />
              <span>ที่อยู่ที่บันทึกไว้</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="btn-secondary text-xs px-3.5"
            >
              <Plus className="w-4 h-4" /> เพิ่มที่อยู่
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddAddress}
              className="p-4 rounded-2xl border space-y-3"
              style={{ backgroundColor: 'var(--surface-alt)', borderColor: 'var(--border)' }}
            >
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="ชื่อเรียก เช่น บ้าน / ที่ทำงาน"
                className="xevie-input text-sm"
              />
              <input
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="ชื่อผู้รับ"
                className="xevie-input text-sm"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="เบอร์โทร (9–10 หลัก)"
                className="xevie-input text-sm"
              />
              <textarea
                rows={2}
                required
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="ที่อยู่จัดส่ง"
                className="xevie-input text-sm py-2.5"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  placeholder="จังหวัด"
                  className="xevie-input text-sm"
                />
                <input
                  type="text"
                  required
                  maxLength={5}
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  placeholder="รหัสไปรษณีย์"
                  className="xevie-input text-sm"
                />
              </div>
              {formError && (
                <p className="text-xs" style={{ color: 'var(--danger-text)' }}>
                  {formError}
                </p>
              )}
              <button type="submit" className="btn-primary w-full text-sm">
                บันทึกที่อยู่
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              ยังไม่มีที่อยู่ที่บันทึกไว้
            </p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-4 rounded-2xl border text-sm flex justify-between gap-3"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-semibold">
                      {addr.label} · {addr.recipient_name}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {addr.phone}
                    </p>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {addr.address_line} {addr.province} {addr.postal_code}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label="ลบที่อยู่"
                    className="btn-icon shrink-0"
                    style={{ color: 'var(--danger-text)' }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ประวัติคำสั่งซื้อ */}
        <section className="lg:col-span-7 xevie-card p-6 sm:p-7 space-y-5">
          <h2 className="text-xl font-medium flex items-center gap-2">
            <Package className="w-5 h-5" style={{ color: 'var(--gold-text)' }} aria-hidden="true" />
            <span>ประวัติคำสั่งซื้อของฉัน</span>
          </h2>

          {orders.length === 0 ? (
            <div className="space-y-3 text-sm" style={{ color: 'var(--text-muted)' }}>
              <p>ยังไม่มีคำสั่งซื้อที่ผูกกับบัญชีนี้</p>
              <Link to="/shop" className="btn-primary text-sm">
                เลือกชมสินค้า
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <article
                  key={ord.order_code}
                  className="p-5 rounded-2xl border space-y-3"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-sans text-lg sm:text-xl font-bold tracking-wider">{ord.order_code}</span>
                    <span className="xevie-chip zone-chip-preorder">
                      {ORDER_STATUS_LABELS[ord.status]}
                    </span>
                  </div>
                  <ul className="text-xs space-y-1" style={{ color: 'var(--text-muted)' }}>
                    {ord.items.map((it, i) => (
                      <li key={i}>
                        {it.product_name} ×{it.quantity}
                      </li>
                    ))}
                  </ul>
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t text-sm"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <span className="font-semibold" style={{ color: 'var(--gold-text)' }}>
                      ยอดรวม ฿{ord.total.toLocaleString('th-TH')}
                    </span>
                    {ord.tracking_number && (
                      <span className="text-xs">
                        {ord.carrier_name}: <strong>{ord.tracking_number}</strong>
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
