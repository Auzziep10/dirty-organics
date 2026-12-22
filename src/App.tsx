import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { AuthModal } from "./components/AuthModal";
import { Storefront } from "./pages/Storefront";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AccountPage } from "./pages/AccountPage";
import { CheckoutSuccessPage } from "./pages/CheckoutSuccessPage";
import { CastingCallPage } from "./pages/CastingCallPage";

const CastingAltPage = lazy(() => import("./pages/CastingAltPage"));

function CastingForm({ variant }: { variant: "original" | "redesign" }) {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-[#E2E2E2]" aria-busy="true" />}>
      <CastingAltPage variant={variant} />
    </Suspense>
  );
}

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

  // Centered original form. /casting-alt stays as an alias for links already shared.
  const path = location.pathname.replace(/\/$/, "");
  if (path === "/casting-2" || path === "/casting-alt") {
    return <CastingForm variant="original" />;
  }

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
        <Route path="/casting" element={<CastingForm variant="redesign" />} />
        <Route path="/casting/:citySlug" element={<CastingForm variant="redesign" />} />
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
