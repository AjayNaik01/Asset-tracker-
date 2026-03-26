import { Router, Request, Response } from 'express';
import { login } from '../controllers/authController';

const router = Router();

// Test Health Route
router.get('/health', (req: Request, res: Response) => {
  res.json({ message: "Auth service is running!" });
});

// Authentication endpoints
router.post('/login', login);

export default router;
