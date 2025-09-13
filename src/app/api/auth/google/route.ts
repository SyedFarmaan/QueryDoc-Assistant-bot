import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { getAuth } from 'firebase-admin/auth';
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';

const prisma = new PrismaClient();
const SECRET = process.env.JWT_SECRET || 'your-secret'; // Use env var!

// Initialize Firebase Admin (server-side)
if (getApps().length === 0) {
  initializeApp({
    credential: applicationDefault(), // Or use service account JSON
    projectId: process.env.FIREBASE_PROJECT_ID,
  });
}

export async function POST(req: NextRequest) {
  try {
    const { idToken } = await req.json();
    if (!idToken) {
      return NextResponse.json({ error: 'Missing ID token' }, { status: 400 });
    }

    // Verify Firebase ID token
    const decodedToken = await getAuth().verifyIdToken(idToken);
    const { email, uid } = decodedToken;

    if (!email) {
      return NextResponse.json({ error: 'Email not found' }, { status: 400 });
    }

    // Check if user exists in Prisma
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Create new user for Google signup
      user = await prisma.user.create({
        data: {
          email,
          provider: 'google',
          googleId: uid, // Google's unique ID
        },
      });
    } else if (user.provider !== 'google') {
      // Optional: Link if existing email user (handle carefully to avoid account takeover)
      // For now, assume we allow login if email matches
      await prisma.user.update({
        where: { id: user.id },
        data: { googleId: uid },
      });
    }

    // Generate your custom JWT
    const token = jwt.sign({ userId: user.id }, SECRET, { expiresIn: '1h' });
    return NextResponse.json({ token }, { status: 200 });
  } catch (error) {
    console.error('Google auth error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}