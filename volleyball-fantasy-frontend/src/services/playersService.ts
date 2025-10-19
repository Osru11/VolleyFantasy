// src/services/playersService.ts
import { apiClient, ApiResponse } from '../config/api';
import { Player, Position } from '../types';

export interface PlayersQuery {
  page?: number;
  limit?: number;
  position?: Position;
  team?: string;
  sortBy?: 'name' | 'price' | 'points' | 'marketValue' | 'average';
  sortOrder?: 'asc' | 'desc';
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  status?: 'alineable' | 'lesionado' | 'sancionado';
}

export interface PlayersResponse {
  players: Player[];
  total: number;
  page: number;
  totalPages: number;
  filters: {
    positions: Position[];
    teams: { id: string; name: string; logo?: string }[];
    priceRange: { min: number; max: number };
  };
}

export interface PlayerDetailsResponse {
  player: Player;
  stats?: {
    recentPerformance: { gameweek: number; points: number; minutes: number }[];
    seasonStats: {
      totalPoints: number;
      averagePoints: number;
      gamesPlayed: number;
      minutesPlayed: number;
      aces: number;
      blocks: number;
      attacks: number;
      errors: number;
    };
    upcomingFixtures: {
      opponent: string;
      date: string;
      difficulty: number; // 1-5
    }[];
  };
}

export interface TeamPlayersResponse {
  players: Player[];
  team: {
    id: string;
    name: string;
    logo?: string;
  };
}

export class PlayersService {
  // Obtener lista de jugadores con filtros
  static async getPlayers(query: PlayersQuery = {}): Promise<PlayersResponse> {
    try {
      const params = new URLSearchParams();
      
      if (query.page) params.append('page', query.page.toString());
      if (query.limit) params.append('limit', query.limit.toString());
      if (query.position) params.append('position', query.position);
      if (query.team) params.append('team', query.team);
      if (query.sortBy) params.append('sortBy', query.sortBy);
      if (query.sortOrder) params.append('sortOrder', query.sortOrder);
      if (query.search) params.append('search', query.search);
      if (query.minPrice) params.append('minPrice', query.minPrice.toString());
      if (query.maxPrice) params.append('maxPrice', query.maxPrice.toString());
      if (query.status) params.append('status', query.status);

      const response = await apiClient.get<ApiResponse<PlayersResponse>>(`/players?${params.toString()}`);
      return response.data.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al obtener los jugadores');
    }
  }

  // Obtener detalles de un jugador específico
  static async getPlayer(playerId: string): Promise<PlayerDetailsResponse> {
    try {
      const response = await apiClient.get<ApiResponse<PlayerDetailsResponse>>(`/players/${playerId}`);
      return response.data.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al obtener el jugador');
    }
  }

  // Obtener jugadores por equipo
  static async getPlayersByTeam(teamId: string): Promise<TeamPlayersResponse> {
    try {
      const response = await apiClient.get<ApiResponse<TeamPlayersResponse>>(`/players/team/${teamId}`);
      return response.data.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al obtener jugadores del equipo');
    }
  }

  // Buscar jugadores
  static async searchPlayers(searchTerm: string, filters?: Partial<PlayersQuery>): Promise<PlayersResponse> {
    try {
      const query: PlayersQuery = {
        search: searchTerm,
        limit: 20,
        ...filters
      };
      
      return await this.getPlayers(query);
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al buscar jugadores');
    }
  }

  // Obtener jugadores más valorados
  static async getTopPlayers(position?: Position, limit = 10): Promise<Player[]> {
    try {
      const query: PlayersQuery = {
        sortBy: 'marketValue',
        sortOrder: 'desc',
        limit,
        position
      };
      
      const response = await this.getPlayers(query);
      return response.players;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al obtener los mejores jugadores');
    }
  }

  // Obtener jugadores con mejor rendimiento
  static async getTopPerformers(gameweek?: number, limit = 10): Promise<Player[]> {
    try {
      const query: PlayersQuery = {
        sortBy: 'points',
        sortOrder: 'desc',
        limit
      };
      
      const response = await this.getPlayers(query);
      return response.players;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al obtener los mejores jugadores');
    }
  }

  // Obtener jugadores disponibles (no lesionados/sancionados)
  static async getAvailablePlayers(query: Omit<PlayersQuery, 'status'> = {}): Promise<PlayersResponse> {
    try {
      return await this.getPlayers({ ...query, status: 'alineable' });
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al obtener jugadores disponibles');
    }
  }

  // Obtener recomendaciones de jugadores
  static async getRecommendedPlayers(budget: number, position?: Position): Promise<Player[]> {
    try {
      const query: PlayersQuery = {
        maxPrice: budget,
        position,
        status: 'alineable',
        sortBy: 'average',
        sortOrder: 'desc',
        limit: 10
      };
      
      const response = await this.getPlayers(query);
      return response.players;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al obtener recomendaciones');
    }
  }

  // Comparar jugadores
  static async comparePlayers(playerIds: string[]): Promise<PlayerDetailsResponse[]> {
    try {
      const promises = playerIds.map(id => this.getPlayer(id));
      return await Promise.all(promises);
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Error al comparar jugadores');
    }
  }
}