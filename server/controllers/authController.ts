import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import Role from '../models/Role';
import Session from '../models/Session';

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Please provide email and password' });
      return;
    }

    // 1. Identify User & Validate Credentials
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Account is deactivated' });
      return;
    }

    // 2. Fetch RBAC Permissions mapped to User's Role
    let permissions: string[] = [];
    const roleDoc = await Role.findOne({ role: user.role });
    if (roleDoc) {
      permissions = roleDoc.permissions;
    } else {
      // Fallback defaults if the role hasn't actually been seeded to DB yet
      permissions = (user.role === 'admin')
        ? ['CREATE_ASSET', 'VIEW_REPORT', 'DELETE_ASSET', 'MANAGE_USERS']
        : ['SCAN_ASSET'];
    }

    // 3. Generate Secure JWT Token for UI Requests
    const jwtSecret = process.env.JWT_SECRET || 'asset_tracker_dev_jwt_key_123';
    const accessToken = jwt.sign(
      { userId: user._id, role: user.role },
      jwtSecret,
      { expiresIn: '1d' }
    );

    // 4. Map a Session (Refresh Token mapping) in DB 
    const sessionToken = jwt.sign({ userId: user._id }, jwtSecret, { expiresIn: '7d' });
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

    await Session.create({
      userId: user._id,
      token: sessionToken,
      expiresAt
    });

    // 5. Build and send UI-ready payload
    res.status(200).json({
      success: true,
      token: accessToken,
      refreshToken: sessionToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: permissions // Frontend can use this to hide/show buttons!
      }
    });
  } catch (error: any) {
    console.error('Login Error:', error);
    res.status(500).json({ error: 'Server error during login API execution' });
  }
};
