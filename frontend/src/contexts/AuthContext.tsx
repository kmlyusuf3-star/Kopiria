import React, { createContext, useEffect, useState } from "react";
import { User } from "@/types/auth.types";
import { authService } from "@/services/auth.service";
import { LoginFormValues } from "@/schemas/auth.schema";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (credentials: LoginFormValues) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("kopiria_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("kopiria_token")
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const profile = await authService.getMe();
        setUser(profile);
        localStorage.setItem("kopiria_user", JSON.stringify(profile));
      } catch {
        logout();
      } finally {
        setIsLoading(false);
      }
    };
    verifySession();
  }, [token]);

  const login = async (credentials: LoginFormValues) => {
    const data = await authService.login(credentials);
    localStorage.setItem("kopiria_token", data.token);
    localStorage.setItem("kopiria_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem("kopiria_token");
    localStorage.removeItem("kopiria_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}