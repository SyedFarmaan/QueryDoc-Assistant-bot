import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();
const SECRET = process.env.JWT_SECRET || 'your-secret';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    if (!token || token.split('.').length !== 3) {
      return NextResponse.json({ error: 'Malformed JWT' }, { status: 401 });
    }
    const decoded = jwt.verify(token, SECRET) as { userId: number };
    const user = await prisma.user.findUnique({ where: { id: decoded.userId }, select: { id: true } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Token valid' }, { status: 200 });
  } catch (error) {
    console.error('Verify error:', error);
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  } finally {
    await prisma.$disconnect();
  }
}