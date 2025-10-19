// src/contexts/TeamContext.tsx
import React, { createContext, useContext, useState } from 'react';
import { 
  FantasyTeam, 
  FantasyTeamService, 
  UpdateFormationRequest, 
  TransferRequest, 
  TeamValueResponse,
  FormationValidation
} from '../services/fantasyTeamsService';

interface TeamContextType {
  currentTeam: FantasyTeam | null;
  loading: boolean;
  error: string | null;
  
  // Funciones del equipo
  loadTeam: (leagueId: string) => Promise<void>;
  updateFormation: (leagueId: string, formation: UpdateFormationRequest) => Promise<void>;
  makeTransfer: (leagueId: string, playerInId: string, playerOutId: string) => Promise<void>;
  validateFormation: (lineup: string[]) => Promise<FormationValidation>;
  getTeamValue: (leagueId: string) => Promise<TeamValueResponse>;
  createInitialTeam: (leagueId: string, teamData: { teamName: string; players: string[]; captain: string; }) => Promise<void>;
  clearTeam: () => void;
  clearError: () => void;
}

const TeamContext = createContext<TeamContextType | undefined>(undefined);

export const TeamProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTeam, setCurrentTeam] = useState<FantasyTeam | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = () => setError(null);
  const clearTeam = () => setCurrentTeam(null);

  const loadTeam = async (leagueId: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await FantasyTeamService.getFantasyTeam(leagueId);
      setCurrentTeam(response.team);
    } catch (err: any) {
      setError(err.message || 'Error al cargar el equipo');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateFormation = async (leagueId: string, formation: UpdateFormationRequest) => {
    setLoading(true);
    setError(null);
    try {
      const response = await FantasyTeamService.updateFormation(leagueId, formation);
      setCurrentTeam(response.team);
    } catch (err: any) {
      setError(err.message || 'Error al actualizar la formación');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const makeTransfer = async (leagueId: string, playerInId: string, playerOutId: string) => {
    setLoading(true);
    setError(null);
    try {
      const transferData: TransferRequest = {
        playerInId,
        playerOutId
      };
      const response = await FantasyTeamService.makeTransfer(leagueId, transferData);
      setCurrentTeam(response.team);
    } catch (err: any) {
      setError(err.message || 'Error al realizar la transferencia');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const validateFormation = async (lineup: string[]): Promise<FormationValidation> => {
    try {
      return await FantasyTeamService.validateFormation(lineup);
    } catch (err: any) {
      setError(err.message || 'Error al validar la formación');
      throw err;
    }
  };

  const getTeamValue = async (leagueId: string): Promise<TeamValueResponse> => {
    try {
      return await FantasyTeamService.getTeamValue(leagueId);
    } catch (err: any) {
      setError(err.message || 'Error al obtener el valor del equipo');
      throw err;
    }
  };

  const createInitialTeam = async (leagueId: string, teamData: { teamName: string; players: string[]; captain: string; }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await FantasyTeamService.createInitialTeam(leagueId, teamData);
      setCurrentTeam(response.team);
    } catch (err: any) {
      setError(err.message || 'Error al crear el equipo inicial');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const value: TeamContextType = {
    currentTeam,
    loading,
    error,
    loadTeam,
    updateFormation,
    makeTransfer,
    validateFormation,
    getTeamValue,
    createInitialTeam,
    clearTeam,
    clearError
  };

  return (
    <TeamContext.Provider value={value}>
      {children}
    </TeamContext.Provider>
  );
};

export const useTeam = () => {
  const context = useContext(TeamContext);
  if (context === undefined) {
    throw new Error('useTeam must be used within a TeamProvider');
  }
  return context;
};