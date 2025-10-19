import React from 'react';
import { Navigate } from 'react-router-dom';

const Home: React.FC = () => {
  // Redirigir a Mis Ligas por defecto
  return <Navigate to="/my-leagues" replace />;
};

export default Home;