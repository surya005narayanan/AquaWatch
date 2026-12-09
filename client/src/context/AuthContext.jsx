import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem('aquawatch_token'));

  useEffect(() => {
    async function loadUser() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const response = await api.getMe();
        if (response && response.user) {
          setUser(response.user);
        } else {
          logout();
        }
      } catch (err) {
        // If token invalid, clear it
        if (err.status === 401) {
          logout();
        }
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, [token]);

  const login = async (email, password, allowedRoles = null) => {
    const res = await api.login({ email, password });
    if (res.success && res.token) {
      if (allowedRoles && !allowedRoles.includes(res.user.role)) {
        const err = new Error(
          res.user.role === 'CITIZEN'
            ? 'This is a Citizen account. Please sign in through the User Portal.'
            : 'This is an Admin/Maintenance account. Please sign in through the Admin Portal.'
        );
        err.code = 'WRONG_PORTAL';
        err.actualRole = res.user.role;
        throw err;
      }
      localStorage.setItem('aquawatch_token', res.token);
      setToken(res.token);
      setUser(res.user);
      return res.user;
    }
    throw new Error(res.error || 'Login failed.');
  };

  const register = async (userData) => {
    const res = await api.register(userData);
    if (res.success && res.token) {
      localStorage.setItem('aquawatch_token', res.token);
      setToken(res.token);
      setUser(res.user);
      return res.user;
    }
    throw new Error(res.error || 'Registration failed.');
  };

  const logout = () => {
    localStorage.removeItem('aquawatch_token');
    setToken(null);
    setUser(null);
  };

  const isAdmin = user?.role === 'ADMINISTRATOR';
  const isMaintenance = user?.role === 'MAINTENANCE';
  const isCitizen = user?.role === 'CITIZEN' || !user;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        isAdmin,
        isMaintenance,
        isCitizen,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
