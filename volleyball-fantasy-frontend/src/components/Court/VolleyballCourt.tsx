import React from 'react';
import { Plus } from 'lucide-react';

// Tipos simulados para el ejemplo
interface Player {
  id: string;
  name: string;
  position: 'C' | 'CO' | 'OP' | 'R' | 'L' | 'ENT';
}

interface VolleyballCourtProps {
  players: Player[];
  onPlayerClick: (player: Player) => void;
  availablePlayers?: Player[];
}

const VolleyballCourt: React.FC<VolleyballCourtProps> = ({ 
  players = [], 
  onPlayerClick,
  availablePlayers = []
}) => {
  
  const getPositionColor = (position: 'C' | 'CO' | 'OP' | 'R' | 'L' | 'ENT'): string => {
    const colors: Record<'C' | 'CO' | 'OP' | 'R' | 'L' | 'ENT', string> = {
      'C': 'bg-blue-500',
      'CO': 'bg-green-500',
      'OP': 'bg-red-500', 
      'R': 'bg-yellow-500',
      'L': 'bg-purple-500',
      'ENT': 'bg-gray-500'
    };
    return colors[position];
  };

  const organizePlayersForFormation = () => {
    const organized = {
      libero: players.find(p => p.position === 'L'),
      colocador: players.find(p => p.position === 'CO'),
      opuesto: players.find(p => p.position === 'OP'),
      centrales: players.filter(p => p.position === 'C'),
      receptores: players.filter(p => p.position === 'R')
    };
    
    return organized;
  };

  const positionedPlayers = organizePlayersForFormation();

  const PlayerCard: React.FC<{ 
    player?: Player; 
    position: string; 
    isEmpty?: boolean;
  }> = ({ player, position, isEmpty = false }) => (
    <div 
      className={`w-24 h-24 rounded-lg cursor-pointer transition-all duration-200 flex flex-col items-center justify-center relative
        ${player 
          ? 'bg-slate-700 border border-slate-600 hover:border-slate-500 shadow-md' 
          : 'bg-slate-800 border border-dashed border-slate-600 hover:border-slate-500'
        }`}
      onClick={() => player && onPlayerClick(player)}
    >
      {player ? (
        <>
          {/* Iniciales del jugador */}
          <div className="text-white text-lg font-bold mb-1">
            {player.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </div>
          
          {/* Nombre */}
          <div className="text-slate-300 text-xs text-center px-1 truncate w-full">
            {player.name.split(' ')[0]}
          </div>
          
          {/* Posición badge */}
          <div className={`absolute -top-2 -left-2 w-6 h-6 rounded-full ${getPositionColor(player.position)} 
            flex items-center justify-center text-white text-xs font-bold border-2 border-slate-800`}>
            {player.position}
          </div>
        </>
      ) : (
        <>
          <Plus className="w-6 h-6 text-slate-500 mb-1" />
          <span className="text-slate-500 text-xs font-medium">{position}</span>
        </>
      )}
    </div>
  );

  // Datos de ejemplo para la demostración
  const samplePlayers: Player[] = [];

  const currentPlayers = players.length > 0 ? players : samplePlayers;
  const currentPositioned = players.length > 0 ? positionedPlayers : {
    libero: samplePlayers.find(p => p.position === 'L'),
    colocador: samplePlayers.find(p => p.position === 'CO'),
    opuesto: samplePlayers.find(p => p.position === 'OP'),
    centrales: samplePlayers.filter(p => p.position === 'C'),
    receptores: samplePlayers.filter(p => p.position === 'R')
  };

  return (
    <div className="min-h-screen bg-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-white text-3xl font-bold">Formación de Equipo</h1>
        </div>

        {/* Cancha centrada */}
        <div className="flex justify-center">
          <div className="bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 rounded-2xl p-8 shadow-2xl">
            {/* Medio campo de voleibol - Vista superior */}
            <div className="relative bg-green-500 mx-auto rounded-xl border-2 border-white/20" 
                 style={{ width: '600px', height: '450px' }}>
              
              {/* Líneas del campo */}
              <div className="absolute inset-4 border-2 border-white/80 rounded-lg"></div>
              
              {/* Red (línea izquierda - donde está la red) */}
              <div className="absolute left-4 top-4 bottom-4 w-1 bg-white/90 shadow-lg"></div>
              
              {/* Línea de ataque (3 metros de la red) */}
              <div className="absolute top-4 bottom-4 w-0.5 bg-white/60" style={{ left: '32%' }}></div>
              
              {/* Posiciones en medio campo */}
              <div className="relative w-full h-full p-6">
                {/* Fila cerca de la red */}
                <div className="absolute left-12 top-8 bottom-8 w-32">
                  <div className="flex flex-col justify-between h-full">
                    {/* Posición 4 - OH (Outside Hitter) */}
                    <PlayerCard 
                      player={currentPositioned.receptores[0]} 
                      position="OH"
                    />
                    
                    {/* Posición 3 - MB (Middle Blocker) */}
                    <PlayerCard 
                      player={currentPositioned.centrales[0]} 
                      position="MB"
                    />
                    
                    {/* Posición 2 - OPP (Opposite) */}
                    <PlayerCard 
                      player={currentPositioned.opuesto} 
                      position="OPP"
                    />
                  </div>
                </div>
                
                {/* Fila trasera (back row) */}
                <div className="absolute left-64 top-8 bottom-8 w-32">
                  <div className="flex flex-col justify-between h-full">
                    {/* Posición 5 - SET (Setter) */}
                    <PlayerCard 
                      player={currentPositioned.colocador} 
                      position="SET"
                    />
                    
                    {/* Posición 6 - MB (Middle Back) */}
                    <PlayerCard 
                      player={currentPositioned.centrales[1]} 
                      position="MB"
                    />
                    
                    {/* Posición 1 - OH (Outside Hitter back) */}
                    <PlayerCard 
                      player={currentPositioned.receptores[1]} 
                      position="OH"
                    />
                  </div>
                </div>

                {/* Líbero - Posición especial en la derecha */}
                <div className="absolute right-12 top-1/2 transform -translate-y-1/2">
                  <PlayerCard 
                    player={currentPositioned.libero} 
                    position="LIB"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Información adicional - solo leyenda de posiciones */}
        <div className="mt-8 text-center">
          <div className="inline-flex items-center space-x-6 bg-slate-800 rounded-xl px-6 py-3 border border-slate-700">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span className="text-slate-300 text-sm">Central (C)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-slate-300 text-sm">Colocador (CO)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-slate-300 text-sm">Opuesto (OP)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span className="text-slate-300 text-sm">Receptor (R)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              <span className="text-slate-300 text-sm">Líbero (L)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VolleyballCourt;