import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { SiteProvider } from '@/context/SiteContext';
import { CartProvider } from '@/context/CartContext';
import { AuthProvider } from '@/context/AuthContext';
import { ConfirmDialogProvider } from '@/context/ConfirmDialogContext';
import { Layout } from '@/components/Layout';
import { AgeGateModal } from '@/components/AgeGateModal';
import { BackgroundMusicPlayer } from '@/components/BackgroundMusicPlayer';
import { HomePage } from '@/pages/HomePage';
import { StoryPage } from '@/pages/StoryPage';
import { ShopPage } from '@/pages/ShopPage';
import { GachaPage } from '@/pages/GachaPage';
import { WallpapersPage } from '@/pages/WallpapersPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { TrackPage } from '@/pages/TrackPage';
import { ArtArchivePage } from '@/pages/ArtArchivePage';
import { EventsPage } from '@/pages/EventsPage';
import { FanNotesPage } from '@/pages/FanNotesPage';
import { WardrobePage } from '@/pages/WardrobePage';
import { ArtistsPage } from '@/pages/ArtistsPage';
import { ContactPage } from '@/pages/ContactPage';
import { LoginPage } from '@/pages/LoginPage';
import { AccountPage } from '@/pages/AccountPage';
import { AdminPage } from '@/pages/admin/AdminPage';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Xevie · ห้องหอเจ้าสาวผี',
  '/story': 'ประวัติเจ้าสาวผี · Xevie',
  '/wardrobe': 'ห้องแต่งตัวเจ้าสาวผี · Xevie',
  '/outfits': 'ห้องแต่งตัวเจ้าสาวผี · Xevie',
  '/shop': 'ร้านค้าห้องหอ · Xevie',
  '/gacha': 'สุ่มกาชา — วิญญาณเจ้าสาว · Xevie',
  '/wallpapers': 'วอลเปเปอร์ฟรี · Xevie',
  '/cart': 'ตะกร้าและแนบสลิป · Xevie',
  '/checkout': 'ตะกร้าและแนบสลิป · Xevie',
  '/track': 'เช็กเลขพัสดุ · Xevie',
  '/gallery': 'คลังผลงานอาร์ต · Xevie',
  '/artworks': 'คลังผลงานอาร์ต · Xevie',
  '/notes': 'บอร์ดโน้ตห้องหอ · Xevie',
  '/guestbook': 'บอร์ดโน้ตห้องหอ · Xevie',
  '/events': 'โซนอีเว้นท์ & แจกของ · Xevie',
  '/credits': 'เครดิตภาพ · Xevie',
  '/artists': 'เครดิตภาพ · Xevie',
  '/contact': 'ช่องทางติดตาม · Xevie',
  '/login': 'เข้าสู่ระบบ · Xevie',
  '/account': 'บัญชีของฉัน · Xevie',
  '/admin': 'ผู้ดูแลร้าน · Xevie',
};

function AppShell() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const [ageVerified, setAgeVerified] = useState(false);

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      window.setTimeout(() => {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
    const title =
      PAGE_TITLES[location.pathname] ||
      (location.pathname.startsWith('/products/')
        ? 'รายละเอียดสินค้า · Xevie'
        : PAGE_TITLES['/']);
    document.title = title;
  }, [location.pathname, location.hash]);

  return (
    <>
      <BackgroundMusicPlayer />
      {!isAdminRoute && <AgeGateModal onVerifiedChange={setAgeVerified} />}
      <Layout inert={!isAdminRoute && !ageVerified}>
        <div key={location.pathname} className="xevie-page-enter">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/index.html" element={<Navigate to="/" replace />} />

            <Route path="/story" element={<StoryPage />} />
            <Route path="/story.html" element={<Navigate to="/story" replace />} />

            <Route path="/wardrobe" element={<WardrobePage />} />
            <Route path="/outfits" element={<WardrobePage />} />

            <Route path="/shop" element={<ShopPage />} />
            <Route path="/shop.html" element={<Navigate to="/shop" replace />} />

            <Route path="/gacha" element={<GachaPage />} />
            <Route path="/gacha.html" element={<Navigate to="/gacha" replace />} />
            <Route path="/Gacha.dc.html" element={<Navigate to="/gacha" replace />} />

            <Route path="/wallpapers" element={<WallpapersPage />} />
            <Route path="/wallpapers.html" element={<Navigate to="/wallpapers" replace />} />

            <Route path="/products/:slug" element={<ProductDetailPage />} />

            <Route path="/cart" element={<CartPage />} />
            <Route path="/cart.html" element={<Navigate to="/cart" replace />} />
            <Route path="/checkout" element={<CheckoutPage />} />

            <Route path="/track" element={<TrackPage />} />
            <Route path="/track.html" element={<Navigate to="/track" replace />} />

            <Route path="/gallery" element={<ArtArchivePage />} />
            <Route path="/artworks" element={<ArtArchivePage />} />

            <Route path="/notes" element={<FanNotesPage />} />
            <Route path="/guestbook" element={<Navigate to="/notes" replace />} />

            <Route path="/events" element={<EventsPage />} />
            <Route path="/event" element={<Navigate to="/events" replace />} />

            <Route path="/credits" element={<ArtistsPage />} />
            <Route path="/credits.html" element={<Navigate to="/credits" replace />} />
            <Route path="/artists" element={<ArtistsPage />} />

            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Layout>
    </>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <SiteProvider>
        <AuthProvider>
          <CartProvider>
            <ConfirmDialogProvider>
              <BrowserRouter>
                <AppShell />
              </BrowserRouter>
            </ConfirmDialogProvider>
          </CartProvider>
        </AuthProvider>
      </SiteProvider>
    </ThemeProvider>
  );
}

export default App;
