/* eslint-disable react-refresh/only-export-components -- Context hooks live beside their provider. */
import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

export type Merchant = {
  username: string;
  email: string;
  businessName?: string;
  avatar?: string;
};

type AuthContextValue = {
  user: Merchant | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  collapsed: boolean;
  setCollapsed: Dispatch<SetStateAction<boolean>>;
  login: (user: Merchant, token: string) => void;
  logout: () => void;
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

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Merchant | null>(getStoredUser);
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("token"),
  );
  const [collapsed, setCollapsed] = useState(false);
  const isAuthenticated = Boolean(user && token);

  function login(userData: Merchant, userToken: string) {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("token", userToken);
  }

  function logout() {
    setUser(null);
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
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
