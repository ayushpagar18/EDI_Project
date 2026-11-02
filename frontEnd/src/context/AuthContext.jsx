import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Rehydrate user on mount from backend session cookie
  useEffect(() => {
    const rehydrate = async () => {
      try {
        const res = await axios.get(
          'http://localhost:5000/api/v1/users/current-user',
          { withCredentials: true }
        );
        if (res.data?.data) {
          setUser(res.data.data);
        }
      } catch {
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    };
    rehydrate();
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, authLoading }}>
      {children}
    </AuthContext.Provider>
  );
}
