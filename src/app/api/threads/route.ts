import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();
const SECRET = process.env.JWT_SECRET || "your-secret";

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.split(" ")[1];
    const decoded = jwt.verify(token!, SECRET) as { userId: number };

    const threads = await prisma.thread.findMany({
      where: { userId: decoded.userId },
      orderBy: { updatedAt: "desc" },
      take: 10,
    });

    return NextResponse.json({ threads });
  } catch (error) {
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}