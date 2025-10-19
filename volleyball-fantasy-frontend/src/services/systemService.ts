// src/services/systemService.ts
import { apiClient, ApiResponse } from '../config/api';

export interface SystemStats {
  totalUsers: number;
  activeLeagues: number;
  totalPlayers: number;
  totalTransfers: number;
  currentGameweek: number;
  nextDeadline: string;
  serverTime: string;
  version: string;
}

export interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  message: string;
  timestamp: string;
  uptime: number;
  database: {
    connected: boolean;
    responseTime: number;
  };
}

export class SystemService {
  // Verificar el estado de salud de la API
  static async healthCheck(): Promise<HealthCheckResponse> {
    try {
      const response = await apiClient.get<ApiResponse<HealthCheckResponse>>('/health');
      return response.data.data;
    } catch (error: any) {
      // Si la API no responde, devolvemos un estado no saludable
      return {
        status: 'unhealthy',
        message: 'API no disponible',
        timestamp: new Date().toISOString(),
        uptime: 0,
        database: {
          connected: false,
          responseTime: 0
        }
      };
    }
  }

  // Obtener estadísticas del sistema
  static async getStats(): Promise<SystemStats> {
    try {
      const response = await apiClient.get<ApiResponse<SystemStats>>('/stats');
      return response.data.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al obtener las estadísticas del sistema');
    }
  }

  // Verificar si hay actualizaciones disponibles
  static async checkForUpdates(): Promise<{
    hasUpdate: boolean;
    currentVersion: string;
    latestVersion: string;
    updateNotes?: string;
  }> {
    try {
      const response = await apiClient.get<ApiResponse<any>>('/system/updates');
      return response.data.data;
    } catch (error: any) {
      // Si no podemos verificar actualizaciones, asumimos que no las hay
      return {
        hasUpdate: false,
        currentVersion: '1.0.0',
        latestVersion: '1.0.0'
      };
    }
  }

  // Obtener información de la próxima jornada
  static async getGameweekInfo(): Promise<{
    current: number;
    next: number;
    deadline: string;
    timeRemaining: number;
    fixtures: Array<{
      id: string;
      homeTeam: string;
      awayTeam: string;
      date: string;
    }>;
  }> {
    try {
      const response = await apiClient.get<ApiResponse<any>>('/system/gameweek');
      return response.data.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al obtener información de la jornada');
    }
  }
}