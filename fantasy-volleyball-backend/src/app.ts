// src/app.ts
import './alias';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

import { config } from '@/config';
import { DatabaseConnection } from '@/config/database';
import { errorHandler } from '@/middleware/errorHandler';
import { generalLimiter } from '@/middleware/rateLimiting';
import corsOptions from '@/middleware/cors';
import routes from '@/routes';

// Cargar variables de entorno
dotenv.config();

class App {
  public app: express.Application;
  private db: DatabaseConnection;

  constructor() {
    this.app = express();
    this.db = DatabaseConnection.getInstance();
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Seguridad
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
        },
      },
      crossOriginEmbedderPolicy: false
    }));

    // CORS
    this.app.use(cors(corsOptions));

    // Rate limiting
    this.app.use(generalLimiter);

    // Logging
    if (config.nodeEnv === 'development') {
      this.app.use(morgan('dev'));
    } else {
      this.app.use(morgan('combined'));
    }

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Headers de seguridad adicionales
    this.app.use((req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('X-XSS-Protection', '1; mode=block');
      next();
    });
  }

  private initializeRoutes(): void {
    // API routes
    this.app.use('/api/v1', routes);

    // Ruta raíz
    this.app.get('/', (req, res) => {
      res.json({
        success: true,
        message: 'Fantasy Volleyball API v1.0.0',
        documentation: '/api/v1/health',
        timestamp: new Date()
      });
    });

    // Ruta para rutas no encontradas
    this.app.use('*', (req, res) => {
      res.status(404).json({
        success: false,
        message: 'Ruta no encontrada',
        path: req.originalUrl
      });
    });
  }

  private initializeErrorHandling(): void {
    this.app.use(errorHandler);
  }

  public async connectDatabase(): Promise<void> {
    await this.db.connect();
  }

  public async start(port: number): Promise<void> {
    return new Promise((resolve) => {
      this.app.listen(port, () => {
        console.log(`🚀 Servidor ejecutándose en puerto ${port}`);
        console.log(`🌍 Entorno: ${config.nodeEnv}`);
        resolve();
      });
    });
  }
}

export default App;

