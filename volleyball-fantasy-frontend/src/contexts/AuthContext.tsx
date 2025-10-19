// src/contexts/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { AuthService, LoginRequest, RegisterRequest } from '../services/authService';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterRequest) => Promise<void>;
  logout: () => void;
  updateProfile: (userData: Partial<User> & { password?: string }) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      // Verificar si hay un token guardado
      const token = AuthService.getToken();
      if (token) {
        console.log('Found existing token, attempting to get profile...');
        // Intentar obtener el perfil del usuario
        const userData = await AuthService.getProfile();
        console.log('Profile loaded successfully:', userData.username);
        setUser(userData);
      } else {
        console.log('No token found, user not authenticated');
      }
    } catch (error) {
      // Si hay error, limpiar datos de autenticación
      console.error('Error al inicializar autenticación:', error);
      AuthService.logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      console.log('Attempting login for:', email);
      const credentials: LoginRequest = { email, password };
      const { user: userData } = await AuthService.login(credentials);
      console.log('Login successful in context, setting user:', userData.username);
      setUser(userData);
      
      // No necesitamos disparar eventos aquí porque AuthService ya lo hace
    } catch (error) {
      console.error('Login failed in context:', error);
      throw error; // Re-throw para que el componente pueda manejarlo
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData: RegisterRequest) => {
    setLoading(true);
    try {
      console.log('Attempting registration for:', userData.email);
      const { user: newUser } = await AuthService.register(userData);
      console.log('Registration successful in context, setting user:', newUser.username);
      setUser(newUser);
      
      // No necesitamos disparar eventos aquí porque AuthService ya lo hace
    } catch (error) {
      throw error; // Re-throw para que el componente pueda manejarlo
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (userData: Partial<User> & { password?: string }) => {
    try {
      const updatedUser = await AuthService.updateProfile(userData);
      setUser(updatedUser);
    } catch (error) {
      throw error;
    }
  };

  const refreshProfile = async () => {
    try {
      const userData = await AuthService.getProfile();
      setUser(userData);
    } catch (error) {
      console.error('Error al refrescar perfil:', error);
      throw error;
    }
  };

  const logout = () => {
    console.log('Logout called in AuthContext');
    AuthService.logout(); // Esto disparará el evento de logout
    setUser(null);
  };

  const value = {
    user,
    isAuthenticated: !!user,
    loading,
    login,
    register,
    logout,
    updateProfile,
    refreshProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};