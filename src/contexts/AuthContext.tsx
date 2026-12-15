import React, { createContext, useContext, ReactNode } from 'react';
import { User, AppPortalMode } from '../types';

interface AuthContextType {
  user: User;
  isAuthenticated: boolean;
  portalMode: AppPortalMode;
  isAdminMode: boolean;
  isReceptionMode: boolean;
  login: (schoolName?: string, email?: string, schoolId?: string) => void;
  logout: () => void;
  switchToAdmin: () => void;
  switchToReception: () => void;
}

const AL_NOOR_USER: User = {
  id: 'usr-school-1788371708568',
  name: 'مدرسة النور',
  email: 'nour2026@school.dz',
  role: 'school_owner',
  schoolId: 'school-1788371708568',
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const login = () => {};
  const logout = () => {};
  const switchToAdmin = () => {};
  const switchToReception = () => {};

  return (
    <AuthContext.Provider
      value={{
        user: AL_NOOR_USER,
        isAuthenticated: true,
        portalMode: 'reception',
        isAdminMode: false,
        isReceptionMode: true,
        login,
        logout,
        switchToAdmin,
        switchToReception,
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
