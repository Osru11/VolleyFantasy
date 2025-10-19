// src/env.ts
export const config = {
  // URL base de la API
  API_BASE_URL: /*process.env.REACT_APP_API_BASE_URL ||*/ 'http://192.168.0.18:5000/api/v1',
  
  // Claves para localStorage
  STORAGE_KEYS: {
    TOKEN: 'volleyball_fantasy_token',
    USER: 'volleyball_fantasy_user',
    REFRESH_TOKEN: 'volleyball_fantasy_refresh_token'
  },
  
  // Configuraciones de la aplicación
  APP: {
    NAME: 'Volleyball Fantasy',
    VERSION: '1.0.0'
  }
};

// Validar variables de entorno requeridas
if (process.env.NODE_ENV === 'production') {
  if (!process.env.REACT_APP_API_BASE_URL) {
    console.warn('REACT_APP_API_BASE_URL no está configurada. Usando URL por defecto.');
  }
}

export default config;