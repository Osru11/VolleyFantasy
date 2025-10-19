// src/routes/auth.ts
import { Router } from 'express';
import * as authController from '@/controllers/authController';
import { validateUserRegistration, validateUserLogin } from '@/middleware/validation';
import { authLimiter } from '@/middleware/rateLimiting';
import { authenticate } from '@/middleware/auth';

const router = Router();

// Rutas públicas
router.post('/register', authLimiter, validateUserRegistration, authController.register);
router.post('/login', authLimiter, validateUserLogin, authController.login);

// Rutas protegidas
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, authController.updateProfile);

export default router;
