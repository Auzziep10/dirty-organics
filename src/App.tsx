import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { Storefront } from "./pages/Storefront";
import { AdminPlaceholder } from "./pages/AdminPlaceholder";

export function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Storefront />} />
          <Route path="/admin" element={<AdminPlaceholder />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
