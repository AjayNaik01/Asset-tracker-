import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import Role from '../models/Role';

export interface AuthRequest extends Request {
  user?: any;
}

export const protect = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      res.status(401).json({ error: 'Not authorized to access this route' });
      return;
    }

    const jwtSecret = process.env.JWT_SECRET || 'asset_tracker_dev_jwt_key_123';
    const decoded: any = jwt.verify(token, jwtSecret);

    const currentUser = await User.findById(decoded.userId).select('+isActive +permissions');
    if (!currentUser) {
      res.status(401).json({ error: 'The user belonging to this token no longer exists.' });
      return;
    }

    if (!currentUser.isActive) {
      res.status(403).json({ error: 'Your account has been deactivated.' });
      return;
    }

    // Role-based permission fallback if user permissions are empty
    if (!currentUser.permissions || currentUser.permissions.length === 0) {
      const roleData = await Role.findOne({ role: currentUser.role });
      if (roleData) {
        currentUser.permissions = roleData.permissions;
      }
    }

    req.user = currentUser;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Not authorized to access this route' });
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: `User role '${req.user.role}' is not authorized to access this route` });
      return;
    }
    next();
  };
};

/**
 * Middleware to check for specific granular permissions
 */
export const hasPermission = (permission: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const { permissions = [] } = req.user;
    
    // Admin always has all permissions or specific permission check
    if (req.user.role === 'admin' || permissions.includes(permission)) {
      return next();
    }

    res.status(403).json({ 
      error: `Permission Denied: You do not have the required permission (${permission})` 
    });
  };
};
