import React, { useState } from 'react';
import { Search, Filter, Clock, Euro, TrendingUp, TrendingDown, Users, ShoppingCart } from 'lucide-react';
import { Player, Position } from '../../types';

const Market: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'buy' | 'sell'>('buy');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPosition, setSelectedPosition] = useState<Position | 'all'>('all');
  const [sortBy, setSortBy] = useState<'price' | 'points' | 'value'>('price');
  const [budget] = useState(100592903);

  // TODO AÑADIR API DEL MERCADO REAL
  const [marketPlayers] = useState<Player[]>([]);

  // Mock data para jugadores en venta del usuario
  const [playerOffers] = useState([]);

  const positions: { value: Position | 'all'; label: string }[] = [
    { value: 'all', label: 'Todas' },
    { value: 'C', label: 'Central' },
    { value: 'CO', label: 'Colocador' },
    { value: 'OP', label: 'Opuesto' },
    { value: 'R', label: 'Receptor' },
    { value: 'L', label: 'Líbero' },
    { value: 'ENT', label: 'Entrenador' }
  ];

  const getPositionColor = (position: Position): string => {
    const colors = {
      'C': 'bg-blue-500',
      'CO': 'bg-green-500',
      'OP': 'bg-red-500', 
      'R': 'bg-yellow-500',
      'L': 'bg-purple-500',
      'ENT': 'bg-gray-500'
    };
    return colors[position];
  };

  const filteredPlayers = marketPlayers.filter(player => {
    const matchesSearch = player.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPosition = selectedPosition === 'all' || player.position === selectedPosition;
    return matchesSearch && matchesPosition;
  });

  const PlayerCard: React.FC<{ player: Player; showBuyButton?: boolean }> = ({ player, showBuyButton = false }) => (
    <div className="bg-dark-200 rounded-lg p-4 hover:bg-dark-100 transition-colors">
      <div className="flex items-center space-x-3 mb-3">
        <div className="w-12 h-12 bg-gray-600 rounded-full flex items-center justify-center">
          <span className="text-white font-medium text-sm">
            {player.name.charAt(0)}
          </span>
        </div>
        
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <span className={`px-2 py-1 text-xs font-medium rounded text-white ${getPositionColor(player.position)}`}>
              {player.position}
            </span>
            <span className="text-white font-medium">{player.name}</span>
            <span className="text-xs text-gray-400">PFSY {player.points}</span>
          </div>
          
          <div className="flex items-center space-x-4 text-sm text-gray-400">
            <span>{player.team}</span>
            <span>Valor: {player.marketValue.toLocaleString()}</span>
            <span className="text-green-400">Precio: {player.price.toLocaleString()}</span>
          </div>
        </div>
        
        {showBuyButton && (
          <button className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
            Fichar
          </button>
        )}
      </div>
      
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>23:54:48</span>
        <div className="flex items-center space-x-1">
          <Clock className="w-3 h-3" />
          <span>Alineable</span>
        </div>
      </div>
    </div>
  );

  const OfferCard: React.FC<{ offer: any }> = ({ offer }) => (
    <div className="bg-dark-200 rounded-lg p-4">
      <div className="flex items-center space-x-3 mb-3">
        <div className="w-12 h-12 bg-gray-600 rounded-full flex items-center justify-center">
          <span className="text-white font-medium text-sm">
            {offer.name.charAt(0)}
          </span>
        </div>
        
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <span className={`px-2 py-1 text-xs font-medium rounded text-white ${getPositionColor(offer.position)}`}>
              {offer.position}
            </span>
            <span className="text-white font-medium">{offer.name}</span>
            <span className="text-xs text-gray-400">PFSY 0</span>
          </div>
          
          <div className="flex items-center space-x-4 text-sm">
            <span className="text-green-400">Alineable</span>
            <span className="text-gray-400">Valor: {offer.marketValue.toLocaleString()}</span>
            <span className="text-yellow-400">Precio: {offer.price.toLocaleString()}</span>
          </div>
          
          <div className="flex items-center space-x-2 mt-1 text-xs text-gray-400">
            <span>🔒 {offer.clauseValue.toLocaleString()}</span>
            <Clock className="w-3 h-3" />
            <span>{offer.timeLeft}</span>
          </div>
        </div>
        
        <button className="bg-primary-600 hover:bg-primary-700 text-white px-3 py-2 rounded-lg text-sm transition-colors">
          Oferta ({offer.offers})
        </button>
      </div>
    </div>
  );

  const EmptyState: React.FC<{ message: string }> = ({ message }) => (
    <div className="text-center py-8">
      <Users className="w-12 h-12 text-gray-500 mx-auto mb-2" />
      <p className="text-gray-400">{message}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-dark-300">
      {/* Header */}
      <div className="bg-dark-200 border-b border-gray-700">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-white">Mercado</h1>
            <div className="flex items-center space-x-2 text-sm">
              <Euro className="w-4 h-4 text-green-400" />
              <span className="text-green-400 font-semibold">
                {budget.toLocaleString()} €
              </span>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex space-x-1">
            <button
              onClick={() => setActiveTab('buy')}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'buy'
                  ? 'bg-dark-300 text-white border-b-2 border-blue-500'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-1">
                <TrendingDown className="w-4 h-4" />
                <span>Compra</span>
              </div>
            </button>
            
            <button
              onClick={() => setActiveTab('sell')}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'sell'
                  ? 'bg-dark-300 text-white border-b-2 border-red-500'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-1">
                <TrendingUp className="w-4 h-4" />
                <span>Venta</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="p-4">
        {activeTab === 'buy' && (
          <div className="space-y-6">
            {/* Filtros */}
            <div className="bg-dark-200 rounded-lg p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Búsqueda */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Buscar jugadores..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-dark-100 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-primary-500 focus:outline-none"
                  />
                </div>

                {/* Filtro de posición */}
                <select 
                  value={selectedPosition}
                  onChange={(e) => setSelectedPosition(e.target.value as Position | 'all')}
                  className="px-4 py-2 bg-dark-100 border border-gray-600 rounded-lg text-white focus:border-primary-500 focus:outline-none"
                >
                  {positions.map(pos => (
                    <option key={pos.value} value={pos.value}>{pos.label}</option>
                  ))}
                </select>

                {/* Ordenar por */}
                <select 
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'price' | 'points' | 'value')}
                  className="px-4 py-2 bg-dark-100 border border-gray-600 rounded-lg text-white focus:border-primary-500 focus:outline-none"
                >
                  <option value="price">Precio</option>
                  <option value="points">Puntos</option>
                  <option value="value">Valor</option>
                </select>
              </div>
            </div>

            {/* Lista de jugadores disponibles */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">Jugadores Disponibles</h3>
              
              {filteredPlayers.length === 0 ? (
                <EmptyState message="No se encontraron jugadores" />
              ) : (
                <div className="grid gap-4">
                  {filteredPlayers.map(player => (
                    <PlayerCard key={player.id} player={player} showBuyButton />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'sell' && (
          <div className="space-y-6">
            {/* Mis jugadores en venta */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-4">Mis Ofertas</h3>
              
              {playerOffers.length === 0 ? (
                <EmptyState message="No tienes jugadores en venta" />
              ) : (
                <div className="space-y-4">
                  {playerOffers.map(offer => (
                    <OfferCard /*key={offer.id}*/ offer={offer} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Market;