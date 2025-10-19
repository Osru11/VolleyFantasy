// src/hooks/useTeam.ts
import { useState, useEffect } from 'react';
import { FantasyTeamService } from '../services/fantasyTeamsService';
import { Player } from '../types';

interface FantasyTeam {
  _id: string;
  user: string;
  league: string;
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

export const useTeam = (leagueId?: string) => {
  const [fantasyTeam, setFantasyTeam] = useState<FantasyTeam | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMyTeam = async (lgId?: string) => {
    const targetLeagueId = lgId || leagueId;
    if (!targetLeagueId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await FantasyTeamService.getMyTeam(targetLeagueId);
      setFantasyTeam(response.data.fantasyTeam);
    } catch (err: any) {
      console.error('Error loading my team:', err);
      setError(err.message || 'Error al cargar mi equipo');
    } finally {
      setLoading(false);
    }
  };

  const loadUserTeam = async (userId: string, lgId?: string) => {
    const targetLeagueId = lgId || leagueId;
    if (!targetLeagueId || !userId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await FantasyTeamService.getUserTeam(userId, targetLeagueId);
      setFantasyTeam(response.data.fantasyTeam);
    } catch (err: any) {
      console.error('Error loading user team:', err);
      setError(err.message || 'Error al cargar el equipo del usuario');
    } finally {
      setLoading(false);
    }
  };

  const updateFormation = async (formation: {
    lineup: string[];
    bench: string[];
    captain?: string;
  }) => {
    if (!leagueId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await FantasyTeamService.updateFormation(leagueId, formation);
      
      // Recargar el equipo después de actualizar
      await loadMyTeam();
      
      return response;
    } catch (err: any) {
      console.error('Error updating formation:', err);
      setError(err.message || 'Error al actualizar la formación');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getTeamValue = async () => {
    if (!leagueId) return null;

    try {
      const response = await FantasyTeamService.getTeamValue(leagueId);
      console.log('getTeamValue Response:',response)
      return response;
    } catch (err: any) {
      console.error('Error getting team value:', err);
      setError(err.message || 'Error al obtener el valor del equipo');
      return null;
    }
  };

  const getAllPlayers = (): Player[] => {
    if (!fantasyTeam) return [];
    
    const { squad } = fantasyTeam;
    return [
      ...squad.opposites,
      ...squad.liberos,
      ...squad.middles,
      ...squad.receivers,
      ...squad.setters,
      ...squad.coaches
    ];
  };

  const clearError = () => {
    setError(null);
  };

  return {
    fantasyTeam,
    loading,
    error,
    loadMyTeam,
    loadUserTeam,
    updateFormation,
    getTeamValue,
    getAllPlayers,
    clearError
  };
};