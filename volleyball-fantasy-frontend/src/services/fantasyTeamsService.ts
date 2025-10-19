// src/services/fantasyTeamService.ts
import { config } from '../env';
import { Player } from '../types';

// Interfaces actualizadas para coincidir con TeamContext
export interface FantasyTeam {
  _id: string;
  user: string;
  league: string;
  teamName?: string;
  squad: {
    opposites: Player[];
    liberos: Player[];
    middles: Player[];
    receivers: Player[];
    setters: Player[];
    coaches: Player[];
  };
  formation: {
    lineup: Player[];
    bench: Player[];
    captain?: Player;
  };
  totalValue: number;
  currentBudget: number;
}

export interface FantasyTeamResponse {
  success: boolean;
  data: {
    fantasyTeam: FantasyTeam;
  };
  team: FantasyTeam; // Para compatibilidad con TeamContext
  message?: string;
}

export interface UpdateFormationRequest {
  lineup: string[];
  bench: string[];
  captain?: string;
}

export interface TransferRequest {
  playerInId: string;
  playerOutId: string;
}

export interface TeamValueResponse {
  totalValue: number;
  currentBudget: number;
  availableBudget: number;
  playersCount: number;
}

export interface FormationValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  positionCheck: {
    required: { position: string; count: number; current: number; }[];
    validation: boolean;
  };
  budgetCheck: {
    totalCost: number;
    available: number;
    validation: boolean;
  };
}

export class FantasyTeamService {
  private static getAuthHeaders() {
    const token = localStorage.getItem(config.STORAGE_KEYS.TOKEN);
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    };
  }

  // Obtener mi equipo (requiere autenticación) - Compatible con TeamContext
  static async getFantasyTeam(leagueId: string): Promise<FantasyTeamResponse> {
    const response = await fetch(`${config.API_BASE_URL}/fantasy-teams/league/${leagueId}`, {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Error al obtener el equipo fantasy');
    }

    const data = await response.json();
    // Adaptar para compatibilidad con TeamContext
    return {
      ...data,
      team: data.data.fantasyTeam // TeamContext espera response.team
    };
  }

  // Obtener mi equipo (requiere autenticación) - Método original
  static async getMyTeam(leagueId: string): Promise<FantasyTeamResponse> {
    return this.getFantasyTeam(leagueId);
  }

  // Obtener equipo de otro usuario (sin autenticación)
  static async getUserTeam(userId: string, leagueId: string): Promise<FantasyTeamResponse> {
    const response = await fetch(`${config.API_BASE_URL}/fantasy-teams/user/${userId}/league/${leagueId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Error al obtener el equipo del usuario');
    }

    const data = await response.json();
    // Adaptar para compatibilidad
    return {
      ...data,
      team: data.data.fantasyTeam
    };
  }

  // Actualizar formación (requiere autenticación) - Compatible con TeamContext
  static async updateFormation(leagueId: string, formation: UpdateFormationRequest): Promise<FantasyTeamResponse> {
    const response = await fetch(`${config.API_BASE_URL}/fantasy-teams/league/${leagueId}/formation`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(formation)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Error al actualizar la formación');
    }

    const data = await response.json();
    return {
      ...data,
      team: data.data?.fantasyTeam || data.data?.formation // Adaptar según respuesta del backend
    };
  }

  // Realizar transferencia - Nueva función para TeamContext
  static async makeTransfer(leagueId: string, transferData: TransferRequest): Promise<FantasyTeamResponse> {
    const response = await fetch(`${config.API_BASE_URL}/fantasy-teams/league/${leagueId}/transfer`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(transferData)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Error al realizar la transferencia');
    }

    const data = await response.json();
    return {
      ...data,
      team: data.data.fantasyTeam
    };
  }

  // Validar formación - Nueva función para TeamContext
  static async validateFormation(lineup: string[]): Promise<FormationValidation> {
    const response = await fetch(`${config.API_BASE_URL}/fantasy-teams/validate-formation`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ lineup })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Error al validar la formación');
    }

    return response.json();
  }

  // Obtener valor del equipo (requiere autenticación) - Compatible con TeamContext
  static async getTeamValue(leagueId: string): Promise<TeamValueResponse> {
    const response = await fetch(`${config.API_BASE_URL}/fantasy-teams/league/${leagueId}/value`, {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Error al obtener el valor del equipo');
    }

    const data = await response.json();
    return data.data || data; // Adaptar según estructura de respuesta
  }

  // Crear equipo inicial - Nueva función para TeamContext
  static async createInitialTeam(leagueId: string, teamData: { 
    teamName: string; 
    players: string[]; 
    captain: string; 
  }): Promise<FantasyTeamResponse> {
    const response = await fetch(`${config.API_BASE_URL}/fantasy-teams/league/${leagueId}/create`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(teamData)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Error al crear el equipo inicial');
    }

    const data = await response.json();
    return {
      ...data,
      team: data.data.fantasyTeam
    };
  }
}