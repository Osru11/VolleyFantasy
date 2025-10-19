// src/services/leaguesService.ts
import { apiClient, ApiResponse } from '../config/api';
import { League } from '../types';

export interface CreateLeagueRequest {
  name: string;
  description?: string;
  isPrivate: boolean;
  maxParticipants?: number;
}

export interface JoinLeagueRequest {
  inviteCode: string;
}

// Updated to match API response structure
export interface LeagueStanding {
  _id: string;
  user: {
    _id: string;
    username: string;
  };
  teamName: string;
  totalPoints: number;
  weeklyPoints: number;
  ranking: number;
  position?: number; // Keep this as optional for backwards compatibility
}

export interface LeagueResponse {
  league: League & {
    joinCode?: string;
    participants?: number;
  };
}

export interface LeaguesListResponse {
  leagues: (League & {
    inviteCode?: string;
    participants?: number;
    userPosition?: number;
  })[];
  total: number;
  page: number;
  totalPages: number;
}

export class LeaguesService {
  // Crear una nueva liga
  static async createLeague(leagueData: CreateLeagueRequest): Promise<LeagueResponse> {
    try {
      const response = await apiClient.post<ApiResponse<LeagueResponse>>('/leagues', leagueData);
      return response.data.data;
    } catch (error: any) {
      console.error('Error creating league:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al crear la liga');
    }
  }

  // Obtener mis ligas
  static async getMyLeagues(): Promise<LeaguesListResponse> {
    try {
      const response = await apiClient.get<ApiResponse<LeaguesListResponse>>('/leagues/my-leagues');
      console.log('My leagues response:', response.data.data);
      
      // Verificar la estructura de la respuesta
      const rawData = response.data.data;
      
      // ✅ CORRECCIÓN: Manejar diferentes formatos de respuesta
      let leagues: any[];
      
      if (rawData.leagues) {
        // Formato: { leagues: [...] }
        leagues = rawData.leagues;
      } else if (Array.isArray(rawData)) {
        // Formato: [...]
        leagues = rawData;
      } else {
        console.error('Formato de respuesta inesperado:', rawData);
        throw new Error('Formato de respuesta inválido');
      }
      
      // ✅ Transformar los datos para asegurar que tengan el campo 'id'
      const transformedLeagues = leagues.map(league => ({
        ...league,
        id: league._id || league.id, // Priorizar _id de MongoDB
        currentParticipants: league.participants?.length || 0,
      }));
      
      console.log('Transformed leagues:', transformedLeagues);
      
      return {
        leagues: transformedLeagues,
        total: transformedLeagues.length,
        page: 1,
        totalPages: 1
      };
    } catch (error: any) {
      console.error('Error getting my leagues:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al obtener las ligas');
    }
  }

  // Unirse a una liga con código
  static async joinLeague(joinData: JoinLeagueRequest): Promise<LeagueResponse> {
    try {
      const response = await apiClient.post<ApiResponse<LeagueResponse>>('/leagues/join', joinData);
      return response.data.data;
    } catch (error: any) {
      console.error('Error joining league:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al unirse a la liga');
    }
  }

  // ❌ REMOVED: getLeague method since the API endpoint doesn't exist
  // The league data is already complete in getMyLeagues() response
  /*
  static async getLeague(leagueId: string): Promise<LeagueResponse> {
    // This endpoint doesn't exist in the backend
    // League data is already available from getMyLeagues()
  }
  */

  // Obtener clasificación de una liga
  static async getLeagueStandings(leagueId: string): Promise<{ standings: LeagueStanding[] }> {
    try {
      // ✅ VALIDACIÓN: Verificar que leagueId es válido
      if (!leagueId || leagueId === 'undefined' || typeof leagueId !== 'string') {
        throw new Error(`ID de liga inválido: ${leagueId}`);
      }
      
      // Verificar formato de ObjectId
      if (leagueId.length !== 24 || !/^[0-9a-fA-F]{24}$/.test(leagueId)) {
        throw new Error(`Formato de ID inválido: ${leagueId}`);
      }
      
      console.log('Getting league standings for:', leagueId);
      const response = await apiClient.get<ApiResponse<{ standings: LeagueStanding[] }>>(`/leagues/${leagueId}/standings`);
      console.log('League standings response:', response.data.data);
      return response.data.data;
    } catch (error: any) {
      console.error('Error getting league standings:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al obtener la clasificación');
    }
  }

  // Actualizar configuración de liga (solo admin)
  static async updateLeague(leagueId: string, updateData: Partial<CreateLeagueRequest>): Promise<LeagueResponse> {
    try {
      const response = await apiClient.put<ApiResponse<LeagueResponse>>(`/leagues/${leagueId}`, updateData);
      return response.data.data;
    } catch (error: any) {
      console.error('Error updating league:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al actualizar la liga');
    }
  }

  // Salir de una liga
  static async leaveLeague(leagueId: string): Promise<{ message: string }> {
    try {
      const response = await apiClient.delete<ApiResponse<{ message: string }>>(`/leagues/${leagueId}/leave`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error leaving league:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al salir de la liga');
    }
  }

  // Obtener ligas públicas disponibles
  static async getPublicLeagues(page = 1, limit = 20): Promise<LeaguesListResponse> {
    try {
      const response = await apiClient.get<ApiResponse<LeaguesListResponse>>(`/leagues/public?page=${page}&limit=${limit}`);
      return response.data.data;
    } catch (error: any) {
      console.error('Error getting public leagues:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al obtener las ligas públicas');
    }
  }

  // Invitar usuarios a una liga privada
  static async inviteToLeague(leagueId: string, emails: string[]): Promise<{ message: string }> {
    try {
      const response = await apiClient.post<ApiResponse<{ message: string }>>(`/leagues/${leagueId}/invite`, { emails });
      return response.data.data;
    } catch (error: any) {
      console.error('Error inviting to league:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Error al enviar invitaciones');
    }
  }
}