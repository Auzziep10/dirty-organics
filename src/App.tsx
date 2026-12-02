import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { AuthModal } from "./components/AuthModal";
import { Storefront } from "./pages/Storefront";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AccountPage } from "./pages/AccountPage";
import { CheckoutSuccessPage } from "./pages/CheckoutSuccessPage";

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Storefront />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/checkout/success" element={<CheckoutSuccessPage />} />
          </Routes>
          <AuthModal />
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
