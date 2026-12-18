import { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/prisma';
import bcrypt from 'bcryptjs';
import * as jose from 'jose';
import { getJwtSecretBytes } from '../../../lib/jwtSecret';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ code: 'MISSING_CREDENTIALS' });
    }

    // Find admin
    const admin = await prisma.admin.findUnique({
      where: { username },
    });

    if (!admin) {
      return res.status(401).json({ code: 'INVALID_CREDENTIALS' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      return res.status(401).json({ code: 'INVALID_CREDENTIALS' });
    }

    const secret = getJwtSecretBytes();
    if (!secret) return res.status(500).json({ code: 'AUTH_NOT_CONFIGURED' });

    // Create JWT
    const token = await new jose.SignJWT({ 
      id: admin.id, 
      username: admin.username,
      role: 'admin'
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('2h')
      .sign(secret);

    // Set cookie
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `admin_token=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=7200${secure}`);

    return res.status(200).json({ 
      message: 'Login successful',
      user: { 
        id: admin.id, 
        username: admin.username,
        theme: admin.theme || 'dark',
        language: admin.language || 'en'
      }
    });
  } catch (error: any) {
    console.error('Login error:', error);
    const errorMessage = String(error?.message || '');
    const databaseUnavailable = error?.code === 'P1001'
      || error?.name === 'PrismaClientInitializationError'
      || /can't reach database server|connection refused|connection timed out|timed out fetching a new connection/i.test(errorMessage);

    if (databaseUnavailable) {
      return res.status(503).json({ code: 'DATABASE_UNAVAILABLE' });
    }

    return res.status(500).json({ code: 'SERVER_ERROR' });
  }
}
