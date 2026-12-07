import { useEffect } from "react";
import { ConfigProvider, Spin } from "antd";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./contexts/authContext";
import { useUser } from "./contexts/userContext";
import Navbar from "./components/Navbar";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import Payments from "./pages/Payments";
import Settings from "./pages/Settings";
import {
  CheckoutPage,
  CheckoutResultPage,
  PaymentFailurePage,
  PaymentReceiptPage,
} from "./pages/Checkout";
import ProtectedRoutes from "./utils/ProtectedRoute";
import { getAntdTheme, globalStyles } from "./utils/uiConfig";
import "./App.css";

function App() {
  const { isAuthenticated, loading } = useAuth();
  const { mode } = useUser();

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    return () => {
      delete document.documentElement.dataset.theme;
    };
  }, [mode]);

  if (loading) {
    return <Spin fullscreen tip="Preparing your workspace..." size="large" />;
  }

  return (
    <ConfigProvider theme={getAntdTheme(mode)}>
      <style>{globalStyles}</style>
      <div data-theme={mode}>
        {isAuthenticated ? (
          <Routes>
            <Route path="/checkout/:code" element={<CheckoutPage />} />
            <Route path="/checkout/result" element={<CheckoutResultPage />} />
            <Route
              path="/checkout/success/:reference"
              element={<PaymentReceiptPage successPage />}
            />
            <Route
              path="/checkout/receipt/:reference"
              element={<PaymentReceiptPage />}
            />
            <Route
              path="/checkout/failure/:reference"
              element={<PaymentFailurePage />}
            />
            <Route
              path="/"
              element={
                <ProtectedRoutes>
                  <Navbar />
                </ProtectedRoutes>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="payments" element={<Payments />} />
              <Route path="transactions" element={<Transactions />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        ) : (
          <Routes>
            <Route path="/checkout/:code" element={<CheckoutPage />} />
            <Route path="/checkout/result" element={<CheckoutResultPage />} />
            <Route
              path="/checkout/success/:reference"
              element={<PaymentReceiptPage successPage />}
            />
            <Route
              path="/checkout/receipt/:reference"
              element={<PaymentReceiptPage />}
            />
            <Route
              path="/checkout/failure/:reference"
              element={<PaymentFailurePage />}
            />
            <Route path="*" element={<Auth />} />
          </Routes>
        )}
      </div>
    </ConfigProvider>
  );
}

export default App;
