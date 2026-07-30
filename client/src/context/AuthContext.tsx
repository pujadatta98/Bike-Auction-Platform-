import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { login as apiLogin, switchPersona as apiSwitchPersona, fetchCurrentUser } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  switchUserPersona: (persona: 'admin' | 'alex' | 'sarah') => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('apexbids_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (token) {
      fetchCurrentUser()
        .then((res) => {
          setUser(res.user);
        })
        .catch(() => {
          localStorage.removeItem('apexbids_token');
          setToken(null);
          setUser(null);
        })
        .finally(() => setIsLoading(false));
    } else {
      // Default to Alex (Buyer 1) for seamless demo experience if no token
      apiSwitchPersona('alex')
        .then((res) => {
          localStorage.setItem('apexbids_token', res.token);
          setToken(res.token);
          setUser(res.user);
        })
        .catch(() => {})
        .finally(() => setIsLoading(false));
    }
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await apiLogin(email, pass);
    localStorage.setItem('apexbids_token', res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const switchUserPersona = async (persona: 'admin' | 'alex' | 'sarah') => {
    setIsLoading(true);
    try {
      const res = await apiSwitchPersona(persona);
      localStorage.setItem('apexbids_token', res.token);
      setToken(res.token);
      setUser(res.user);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('apexbids_token');
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    if (token) {
      const res = await fetchCurrentUser();
      setUser(res.user);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        switchUserPersona,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
