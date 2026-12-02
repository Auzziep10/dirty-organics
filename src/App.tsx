import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { Storefront } from "./pages/Storefront";
import { AdminDashboard } from "./pages/AdminDashboard";
import { CheckoutSuccessPage } from "./pages/CheckoutSuccessPage";

export function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Storefront />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/checkout/success" element={<CheckoutSuccessPage />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
