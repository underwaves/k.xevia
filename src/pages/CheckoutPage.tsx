import React from 'react';
import { CartPage } from './CartPage';

/**
 * รวมประสบการณ์ตะกร้า + ที่อยู่จัดส่ง + แนบสลิปเข้าด้วยกันตามต้นแบบ Cart.dc.html
 * เส้นทาง /checkout ยังคงใช้งานได้และเลื่อนไปยังส่วนที่อยู่จัดส่งให้อัตโนมัติ
 */
export function CheckoutPage() {
  return <CartPage scrollToAddress />;
}
