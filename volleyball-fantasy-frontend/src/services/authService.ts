// src/services/authService.ts
import { apiClient, ApiResponse } from '../config/api';
import { config } from '../env';
import { User } from '../types';
import { triggerLoginSuccess, triggerLogout } from '../utils/authEvents';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  country: string;
  region: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export class AuthService {
  // Iniciar sesión
  static async login(credentials: LoginRequest): Promise<AuthResponse> {
    try {
      const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', credentials);
      const { token, user } = response.data.data;
      
      // Guardar token y usuario en localStorage
      localStorage.setItem(config.STORAGE_KEYS.TOKEN, token);
      localStorage.setItem(config.STORAGE_KEYS.USER, JSON.stringify(user));
      
      // Guardar también con las claves que usa el LeaguesContext para compatibilidad
      localStorage.setItem('token', token);
      localStorage.setItem('userId', user.id);
      
      console.log('Login successful, user saved:', {
        id: user.id,
        username: user.username,
        email: user.email
      });
      
      // Disparar evento de login exitoso
      triggerLoginSuccess(user);
      
      return { token, user };
    } catch (error: any) {
      console.error('Login failed:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al iniciar sesión');
    }
  }

  // Registrar usuario
  static async register(userData: RegisterRequest): Promise<AuthResponse> {
    try {
      const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', userData);
      const { token, user } = response.data.data;
      
      // Guardar token y usuario en localStorage
      localStorage.setItem(config.STORAGE_KEYS.TOKEN, token);
      localStorage.setItem(config.STORAGE_KEYS.USER, JSON.stringify(user));
      
      // Guardar también con las claves que usa el LeaguesContext para compatibilidad
      localStorage.setItem('token', token);
      localStorage.setItem('userId', user.id);
      
      console.log('Registration successful, user saved:', {
        id: user.id,
        username: user.username,
        email: user.email
      });
      
      // Disparar evento de login exitoso (registro también es un login)
      triggerLoginSuccess(user);
      
      return { token, user };
    } catch (error: any) {
      console.error('Registration failed:', error.response?.data);
      throw error; // Pasar el error completo sin modificar
    }
  }

  // Obtener perfil del usuario
  static async getProfile(): Promise<User> {
    try {
      const response = await apiClient.get<ApiResponse<{ user: User }>>('/auth/profile');
      const user = response.data.data.user;
      
      // Actualizar usuario en localStorage
      localStorage.setItem(config.STORAGE_KEYS.USER, JSON.stringify(user));
      localStorage.setItem('userId', user.id);
      
      return user;
    } catch (error: any) {
      console.error('Get profile failed:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al obtener perfil');
    }
  }

  // Actualizar perfil
  static async updateProfile(userData: Partial<User> & { password?: string }): Promise<User> {
    try {
      const response = await apiClient.put<ApiResponse<{ user: User }>>('/auth/profile', userData);
      const updatedUser = response.data.data.user;
      
      // Actualizar usuario en localStorage
      localStorage.setItem(config.STORAGE_KEYS.USER, JSON.stringify(updatedUser));
      localStorage.setItem('userId', updatedUser.id);
      
      return updatedUser;
    } catch (error: any) {
      console.error('Update profile failed:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al actualizar perfil');
    }
  }

  // Cerrar sesión
  static logout(): void {
    console.log('Logging out user');
    
    // Limpiar localStorage
    localStorage.removeItem(config.STORAGE_KEYS.TOKEN);
    localStorage.removeItem(config.STORAGE_KEYS.USER);
    
    // Limpiar también las claves de compatibilidad
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    
    // Disparar evento de logout
    triggerLogout();
  }

  // Verificar si el usuario está autenticado
  static isAuthenticated(): boolean {
    const token = localStorage.getItem(config.STORAGE_KEYS.TOKEN) || localStorage.getItem('token');
    const user = localStorage.getItem(config.STORAGE_KEYS.USER) || localStorage.getItem('userId');
    return !!(token && user);
  }

  // Obtener usuario desde localStorage
  static getCurrentUser(): User | null {
    const userStr = localStorage.getItem(config.STORAGE_KEYS.USER);
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (error) {
        console.error('Error parsing user from localStorage:', error);
        return null;
      }
    }
    return null;
  }

  // Obtener token desde localStorage
  static getToken(): string | null {
    return localStorage.getItem(config.STORAGE_KEYS.TOKEN) || localStorage.getItem('token');
  }

  // Obtener ID del usuario actual
  static getCurrentUserId(): string | null {
    const user = this.getCurrentUser();
    if (user) {
      return  user.id || null;
    }
    
    // Fallback: intentar obtener desde localStorage directo
    return localStorage.getItem('userId');
  }
}