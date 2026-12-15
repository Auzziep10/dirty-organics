import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { AuthModal } from "./components/AuthModal";
import { Storefront } from "./pages/Storefront";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AccountPage } from "./pages/AccountPage";
import { CheckoutSuccessPage } from "./pages/CheckoutSuccessPage";
import { CastingCallPage } from "./pages/CastingCallPage";

function isCastingOnlyHost(): boolean {
  if (import.meta.env.VITE_CASTING_ONLY === "true") return true;
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.includes("dirtyorganics") ||
    host.includes("dirty-organics")
  ) {
    return false;
  }
  // Any separate custom domain (e.g. a dedicated casting URL) is locked
  // exclusively to the standalone casting call so talent can never reach
  // the Dirty Organics storefront.
  return true;
}

function AppRoutes() {
  const location = useLocation();
  const castingOnly = isCastingOnlyHost();

  if (castingOnly) {
    return (
      <Routes>
        <Route path="/:citySlug" element={<CastingCallPage />} />
        <Route path="*" element={<CastingCallPage />} />
      </Routes>
    );
  }

  const isStandaloneCasting =
    location.pathname === "/casting" ||
    location.pathname.startsWith("/casting/") ||
    location.pathname === "/lottery" ||
    location.pathname.startsWith("/lottery/");

  return (
    <>
      <Routes>
        <Route path="/" element={<Storefront />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/checkout/success" element={<CheckoutSuccessPage />} />
        <Route path="/casting" element={<CastingCallPage />} />
        <Route path="/casting/:citySlug" element={<CastingCallPage />} />
        <Route path="/lottery" element={<CastingCallPage />} />
        <Route path="/lottery/:citySlug" element={<CastingCallPage />} />
      </Routes>
      {!isStandaloneCasting && <AuthModal />}
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
