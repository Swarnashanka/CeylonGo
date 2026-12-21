import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { WhatsAppFab } from './components/WhatsAppFab';
import { useAuth } from './context/AuthContext';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { TourDetail } from './pages/TourDetail';
import { Tours } from './pages/Tours';
import { NotFound } from './pages/NotFound';
import { MyBookings } from './pages/MyBookings';
import { MyPayments } from './pages/MyPayments';
import { Checkout } from './pages/Checkout';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminTours } from './pages/admin/AdminTours';
import { AdminBookings } from './pages/admin/AdminBookings';
import { AdminPayments } from './pages/admin/AdminPayments';
import { AdminCurrencies } from './pages/admin/AdminCurrencies';
import { AdminLayout } from './pages/admin/AdminLayout';

/** Scrolls to the top whenever the route changes. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  const { status } = useAuth();
  const location = useLocation();

  // The hosted checkout page renders without the public site chrome.
  const isCheckout = location.pathname.startsWith('/pay/');

  if (isCheckout) {
    return (
      <>
        <ScrollToTop />
        <Routes>
          <Route path="/pay/:reference" element={<Checkout />} />
          <Route path="*" element={<NotFound standalone />} />
        </Routes>
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        {status === 'loading' ? (
          <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
            Loading Kandy Lanka…
          </div>
        ) : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/tours" element={<Tours />} />
            <Route path="/tours/:slug" element={<TourDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/account/bookings" element={<MyBookings />} />
              <Route path="/account/payments" element={<MyPayments />} />
            </Route>

            <Route element={<ProtectedRoute admin />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="tours" element={<AdminTours />} />
                <Route path="bookings" element={<AdminBookings />} />
                <Route path="payments" element={<AdminPayments />} />
                <Route path="currencies" element={<AdminCurrencies />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
      </main>
      {!isCheckout && <Footer />}
      <WhatsAppFab />
    </div>
  );
}
