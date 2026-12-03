import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  type OrderAdminView,
  type OrderStatus,
} from '@/types';
import { useConfirm } from '@/context/ConfirmDialogContext';

const STATUS_OPTIONS: OrderStatus[] = [
  'received',
  'slip_verified',
  'preparing',
  'shipped',
  'delivered',
  'slip_invalid',
  'cancelled',
];

export function AdminOrdersTab({ csrfToken }: { csrfToken: string }) {
  const confirm = useConfirm();
  const [orders, setOrders] = useState<OrderAdminView[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [slipModalOrder, setSlipModalOrder] = useState<OrderAdminView | null>(null);
  const [editingOrder, setEditingOrder] = useState<OrderAdminView | null>(null);
  const [carrierInput, setCarrierInput] = useState('');
  const [trackingInput, setTrackingInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [statusInput, setStatusInput] = useState<OrderStatus>('received');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (query.trim()) params.set('q', query.trim());
    const res = await fetch(`/api/admin/orders?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  const openEditor = (order: OrderAdminView) => {
    setEditingOrder(order);
    setStatusInput(order.status);
    setCarrierInput(order.carrier_name || '');
    setTrackingInput(order.tracking_number || '');
    setNoteInput(order.admin_note || '');
  };

  const quickUpdateStatus = async (orderId: number, status: OrderStatus) => {
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setActionError(data.error || 'อัปเดตสถานะออเดอร์ไม่สำเร็จ');
        return;
      }
      loadOrders();
    } catch {
      setActionError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    }
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    setSaving(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/orders/${editingOrder.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          status: statusInput,
          carrier_name: carrierInput,
          tracking_number: trackingInput,
          admin_note: noteInput,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setActionError(data.error || 'บันทึกการเปลี่ยนแปลงไม่สำเร็จ');
        return;
      }
      setEditingOrder(null);
      loadOrders();
    } catch {
      setActionError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async (order: OrderAdminView) => {
    const ok = await confirm({
      title: 'ยืนยันการลบออเดอร์',
      message: `ต้องการลบออเดอร์ ${order.order_code} ออกจากระบบใช่หรือไม่?`,
      confirmText: 'ลบออเดอร์',
    });
    if (!ok) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrfToken },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setActionError(data.error || 'ลบออเดอร์ไม่สำเร็จ');
        return;
      }
      loadOrders();
    } catch {
      setActionError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    }
  };

  return (
    <div className="space-y-5">
      {/* แถบเครื่องมือค้นหา + กรอง + ส่งออก CSV */}
      <div className="xevie-card p-4 sm:p-5 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="กรองสถานะออเดอร์"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="xevie-input w-auto text-sm"
          >
            <option value="all">ทุกสถานะ</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS_LABELS[st]}
              </option>
            ))}
          </select>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadOrders();
            }}
            className="flex gap-2 flex-1 sm:flex-none"
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหารหัส / ชื่อ / เบอร์..."
              className="xevie-input w-full sm:w-56 text-sm"
            />
            <button type="submit" aria-label="ค้นหา" className="btn-ghost text-sm px-3.5 shrink-0">
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>

        <a href="/api/admin/orders/export.csv" className="btn-secondary text-sm shrink-0">
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>ส่งออก CSV</span>
        </a>
      </div>

      {/* แถบแจ้งข้อผิดพลาด */}
      {actionError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border text-sm"
          style={{
            backgroundColor: 'var(--danger-bg)',
            borderColor: 'var(--danger-border)',
            color: 'var(--danger-text)',
          }}
        >
          {actionError}
        </div>
      )}

      {/* รายการออเดอร์ */}
      {loading ? (
        <div className="xevie-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          กำลังโหลดรายการออเดอร์...
        </div>
      ) : orders.length === 0 ? (
        <div className="xevie-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          ไม่พบรายการออเดอร์
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const isDanger = ord.status === 'slip_invalid' || ord.status === 'cancelled';
            return (
              <article key={ord.id} className="xevie-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-sans text-xl sm:text-2xl font-bold tracking-wider" style={{ color: 'var(--cream)' }}>
                        {ord.order_code}
                      </span>
                      <span
                        className="xevie-chip font-medium text-xs px-2.5 py-1"
                        style={{
                          backgroundColor: isDanger ? 'var(--danger-bg)' : 'rgba(255, 111, 192, 0.16)',
                          borderColor: isDanger ? 'var(--danger-border)' : 'var(--line)',
                          color: isDanger ? 'var(--danger-text)' : 'var(--pink-soft)',
                        }}
                      >
                        {ORDER_STATUS_LABELS[ord.status]}
                      </span>
                      {ord.is_demo && (
                        <span
                          className="xevie-chip"
                          style={{
                            backgroundColor: 'var(--gold-soft)',
                            borderColor: 'var(--hairline-gold)',
                            color: 'var(--gold-text)',
                          }}
                        >
                          ตัวอย่าง
                        </span>
                      )}
                    </div>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      สั่งเมื่อ: {ord.created_at}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-semibold" style={{ color: 'var(--gold-text)' }}>
                      ฿{ord.total.toLocaleString('th-TH')}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      สินค้า ฿{ord.subtotal.toLocaleString('th-TH')} + ส่ง ฿{ord.shipping_fee.toLocaleString('th-TH')}
                    </p>
                  </div>
                </div>

                <div
                  className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm pt-4 border-t"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="space-y-1">
                    <p className="font-semibold">
                      ผู้รับ: {ord.customer_name} ({ord.phone})
                    </p>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {ord.address_line} จ.{ord.province} {ord.postal_code}
                    </p>
                    {ord.note && (
                      <p className="text-xs" style={{ color: 'var(--gold-text)' }}>
                        หมายเหตุลูกค้า: {ord.note}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="font-semibold">รายการสินค้า</p>
                    <ul className="text-xs space-y-0.5" style={{ color: 'var(--text-muted)' }}>
                      {ord.items.map((it, idx) => (
                        <li key={idx}>
                          • {it.product_name}{' '}
                          {Object.values(it.selected_options).length > 0 &&
                            `(${Object.values(it.selected_options).join(', ')})`}{' '}
                          ×{it.quantity}
                        </li>
                      ))}
                    </ul>
                    {(ord.carrier_name || ord.tracking_number) && (
                      <p className="text-xs font-semibold pt-1">
                        ขนส่ง: {ord.carrier_name || '-'} · เลขพัสดุ: {ord.tracking_number || '-'}
                      </p>
                    )}
                  </div>
                </div>

                {/* ปุ่มจัดการออเดอร์ */}
                <div
                  className="flex flex-wrap items-center gap-2 pt-4 border-t"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  {ord.has_slip ? (
                    <button
                      type="button"
                      onClick={() => setSlipModalOrder(ord)}
                      className="btn-secondary text-xs px-4"
                    >
                      <Eye className="w-4 h-4" /> ดูสลิปขนาดเต็ม
                    </button>
                  ) : (
                    <span className="text-xs px-3 py-2" style={{ color: 'var(--text-muted)' }}>
                      (ไม่มีไฟล์สลิป)
                    </span>
                  )}

                  {ord.status === 'received' && (
                    <>
                      <button
                        type="button"
                        onClick={() => quickUpdateStatus(ord.id, 'slip_verified')}
                        className="btn-primary text-xs px-4"
                      >
                        <CheckCircle2 className="w-4 h-4" /> อนุมัติสลิป
                      </button>
                      <button
                        type="button"
                        onClick={() => quickUpdateStatus(ord.id, 'slip_invalid')}
                        className="btn-ghost text-xs px-4"
                        style={{ color: 'var(--danger-text)', borderColor: 'var(--danger-border)' }}
                      >
                        <XCircle className="w-4 h-4" /> ปฏิเสธสลิป
                      </button>
                    </>
                  )}

                  <button type="button" onClick={() => openEditor(ord)} className="btn-ghost text-xs px-4">
                    เปลี่ยนสถานะ / ใส่เลขพัสดุ
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteOrder(ord)}
                    className="btn-ghost text-xs px-3.5 ml-auto"
                    style={{ color: 'var(--danger-text)' }}
                  >
                    <Trash2 className="w-4 h-4" /> ลบ
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal ดูสลิปขนาดเต็ม */}
      {slipModalOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bg-deep) 82%, transparent)' }}
          onClick={() => setSlipModalOrder(null)}
        >
          <div
            className="xevie-card max-w-2xl w-full p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-medium">
                สลิปโอนเงิน — {slipModalOrder.order_code} (฿{slipModalOrder.total.toLocaleString('th-TH')})
              </h3>
              <button
                type="button"
                onClick={() => setSlipModalOrder(null)}
                aria-label="ปิด"
                className="btn-icon shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <img
              src={`/api/admin/orders/${slipModalOrder.id}/slip`}
              alt={`สลิปโอนเงินออเดอร์ ${slipModalOrder.order_code}`}
              className="w-full max-h-[65vh] object-contain rounded-xl border"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
            />

            <div className="flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={async () => {
                  await quickUpdateStatus(slipModalOrder.id, 'slip_verified');
                  setSlipModalOrder(null);
                }}
                className="btn-primary text-sm"
              >
                <CheckCircle2 className="w-4 h-4" /> อนุมัติสลิปนี้
              </button>
              <button
                type="button"
                onClick={async () => {
                  await quickUpdateStatus(slipModalOrder.id, 'slip_invalid');
                  setSlipModalOrder(null);
                }}
                className="btn-ghost text-sm"
                style={{ color: 'var(--danger-text)', borderColor: 'var(--danger-border)' }}
              >
                <XCircle className="w-4 h-4" /> ปฏิเสธสลิป
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal แก้ไขสถานะ + ขนส่ง/เลขพัสดุ */}
      {editingOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bg-deep) 82%, transparent)' }}
          onClick={() => setEditingOrder(null)}
        >
          <form
            onSubmit={handleSaveOrder}
            className="xevie-card max-w-lg w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-medium">จัดการออเดอร์ {editingOrder.order_code}</h3>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                aria-label="ปิด"
                className="btn-icon shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">สถานะออเดอร์</label>
              <select
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value as OrderStatus)}
                className="xevie-input"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {ORDER_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                ชื่อขนส่ง (พิมพ์ชื่อขนส่งเอง เช่น ไปรษณีย์ไทย EMS, Flash, J&amp;T, Kerry)
              </label>
              <input
                type="text"
                value={carrierInput}
                onChange={(e) => setCarrierInput(e.target.value)}
                placeholder="เช่น ไปรษณีย์ไทย EMS"
                className="xevie-input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">เลขพัสดุ</label>
              <input
                type="text"
                value={trackingInput}
                onChange={(e) => setTrackingInput(e.target.value)}
                placeholder="กรอกเลขพัสดุ"
                className="xevie-input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                หมายเหตุถึงลูกค้า (แสดงบนหน้าติดตามพัสดุ)
              </label>
              <textarea
                rows={2}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="ข้อความเพิ่มเติม เช่น เหตุผลที่สลิปไม่ผ่าน หรือกำหนดจัดส่ง"
                className="xevie-input py-2.5"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingOrder(null)} className="btn-ghost">
                ยกเลิก
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'กำลังบันทึก...' : 'บันทึกการเปลี่ยนแปลง'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
