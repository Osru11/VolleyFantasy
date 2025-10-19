// src/middleware/rateLimiting.ts
import rateLimit from 'express-rate-limit';
import { config } from '@/config';

export const generalLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    success: false,
    message: 'Demasiadas peticiones, intenta de nuevo más tarde'
  },
  standardHeaders: true,
  legacyHeaders: false
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // máximo 5 intentos de login por IP
  message: {
    success: false,
    message: 'Demasiados intentos de login, intenta de nuevo en 15 minutos'
  },
  skipSuccessfulRequests: true
});

export const transferLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 10, // máximo 10 transferencias por minuto
  message: {
    success: false,
    message: 'Demasiadas transferencias, espera un momento'
  }
});