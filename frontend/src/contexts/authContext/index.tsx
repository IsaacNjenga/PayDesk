/* eslint-disable react-refresh/only-export-components -- Context hooks live beside their provider. */
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { api } from "../../services/api";

export type Merchant = {
  username: string;
  email: string;
  id?: string;
  role?: string;
  businessName?: string;
  avatar?: string | null;
};

type AuthContextValue = {
  user: Merchant | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  collapsed: boolean;
  setCollapsed: Dispatch<SetStateAction<boolean>>;
  login: (user: Merchant, accessToken: string, refreshToken: string) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getStoredUser(): Merchant | null {
  const storedUser = localStorage.getItem("user");
  if (!storedUser) return null;

  try {
    const parsedUser: unknown = JSON.parse(storedUser);
    if (
      typeof parsedUser === "object" &&
      parsedUser !== null &&
      "username" in parsedUser &&
      "email" in parsedUser &&
      typeof parsedUser.username === "string" &&
      typeof parsedUser.email === "string"
    ) {
      return parsedUser as Merchant;
    }
  } catch {
    localStorage.removeItem("user");
  }

  return null;
}

function getStoredToken(): string | null {
  const token = localStorage.getItem("token");
  if (token?.startsWith("preview_")) {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    return null;
  }
  return token;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Merchant | null>(() =>
    getStoredToken() ? getStoredUser() : null,
  );
  const [token, setToken] = useState<string | null>(getStoredToken);
  const [collapsed, setCollapsed] = useState(false);
  const isAuthenticated = Boolean(user && token);

  useEffect(() => {
    const clearSession = () => {
      setUser(null);
      setToken(null);
    };
    window.addEventListener("paydesk:session-expired", clearSession);
    return () =>
      window.removeEventListener("paydesk:session-expired", clearSession);
  }, []);

  function login(
    userData: Merchant,
    accessToken: string,
    refreshToken: string,
  ) {
    setUser(userData);
    setToken(accessToken);
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("token", accessToken);
    localStorage.setItem("refreshToken", refreshToken);
  }

  async function logout() {
    try {
      if (token) await api.post("/auth/sign-out");
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        loading: false,
        collapsed,
        setCollapsed,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
