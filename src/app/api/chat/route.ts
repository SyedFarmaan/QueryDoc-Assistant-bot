import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getEmbedding } from "../../../lib/embed";
import { streamText } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import jwt from "jsonwebtoken";

interface PdfDocumentResult {
  id: number;
  filename: string;
  chunk_text: string;
  full_text_preview: string;
  distance: number;
  embedding?: string | number[];
}

interface Thread {
  id: string;
  userId: number;
  email: string;
  title: string;
  updatedAt: Date;
}

interface MessagePart {
  type: "text" | "tool-invocation" | "tool-output" | "data" | "reasoning";
  text: string;
}

interface AssistantUIMessage {
  role: "user" | "system" | "assistant";
  parts: MessagePart[];
}

function cosineSimilarity(vecA: number[], vecB: number[]): number {
  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    magnitudeA += vecA[i] * vecA[i];
    magnitudeB += vecB[i] * vecB[i];
  }
  magnitudeA = Math.sqrt(magnitudeA);
  magnitudeB = Math.sqrt(magnitudeB);
  if (magnitudeA && magnitudeB) {
    return dotProduct / (magnitudeA * magnitudeB);
  } else {
    return 0;
  }
}

const prisma = new PrismaClient();
const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY!,
});
const SECRET = process.env.JWT_SECRET || "your-secret";

export async function OPTIONS(_req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    // Authentication check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, SECRET) as { userId: number };
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { email: true },
    });
    if (!user) throw new Error("User not found");

    // Parse the assistant-ui message format
    const { messages, threadId }: { messages: AssistantUIMessage[]; threadId?: string } = await req.json();

    if (!messages || messages.length === 0) {
      return NextResponse.json(
        { error: "Messages required" },
        { status: 400 }
      );
    }

    // Get the latest user message
    const userMessages = messages.filter((msg) => msg.role === "user");
    const latestMessage = userMessages[userMessages.length - 1];
    
    if (!latestMessage?.parts || latestMessage.parts.length === 0) {
      return NextResponse.json(
        { error: "No user message found" },
        { status: 400 }
      );
    }

    // Extract text content from the message parts
    const messageContent = latestMessage.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join(" ");

    if (!messageContent.trim()) {
      return NextResponse.json(
        { error: "No text content found in message" },
        { status: 400 }
      );
    }

    // Get or create thread
    let thread: Thread;
    if (threadId) {
      const foundThread = await prisma.thread.findFirst({
        where: { id: threadId, userId: decoded.userId, email: user.email },
      });
      if (!foundThread) {
        return NextResponse.json({ error: "Thread not found" }, { status: 404 });
      }
      thread = foundThread as Thread;
    } else {
      // If this looks like the first message in a brand-new UI thread (messages length is 1),
      // create a new thread. Otherwise (has prior context but no threadId), attempt to reuse
      // the most recent thread updated very recently to avoid creating duplicates.
      const isFirstMessageInNewThread = messages.length === 1;

      if (isFirstMessageInNewThread) {
        const title = messageContent.slice(0, 50) + (messageContent.length > 50 ? "..." : "");
        const createdThread = await prisma.thread.create({
          data: {
            userId: decoded.userId,
            email: user.email,
            title,
          },
        });
        thread = createdThread as Thread;
      } else {
        // Try to reuse most recent thread if it was just updated (client may not have threadId yet)
        const recent = await prisma.thread.findFirst({
          where: { userId: decoded.userId, email: user.email },
          orderBy: { updatedAt: "desc" },
        });
        const now = Date.now();
        const isRecent = recent && Math.abs(now - new Date(recent.updatedAt).getTime()) < 2 * 60 * 1000; // 2 minutes
        if (recent && isRecent) {
          thread = recent as unknown as Thread;
        } else {
          const title = messageContent.slice(0, 50) + (messageContent.length > 50 ? "..." : "");
          const createdThread = await prisma.thread.create({
            data: {
              userId: decoded.userId,
              email: user.email,
              title,
            },
          });
          thread = createdThread as Thread;
        }
      }
    }

    // Save user message
    await prisma.message.create({
      data: {
        threadId: thread.id,
        role: "user",
        content: messageContent,
      },
    });

    // Update thread timestamp
    await prisma.thread.update({
      where: { id: thread.id },
      data: { updatedAt: new Date() },
    });

    // Get embeddings and search for relevant documents
    const queryEmbedding = await getEmbedding(messageContent);
    const queryVector = `[${queryEmbedding.join(",")}]`;

    let results: PdfDocumentResult[];
    try {
      results = await prisma.$queryRawUnsafe<PdfDocumentResult[]>(
        `SELECT 
          id, filename, chunk_text, full_text_preview,
          VEC_COSINE_DISTANCE(embedding, ?) AS distance
         FROM pdf_documents
         ORDER BY distance ASC
         LIMIT 5`,
        queryVector
      );
    } catch (vecError) {
      console.log("VEC_COSINE_DISTANCE failed, trying alternative method:", vecError);
      try {
        results = await prisma.$queryRawUnsafe<PdfDocumentResult[]>(
          `SELECT 
            id, filename, chunk_text, full_text_preview,
            COSINE_DISTANCE(embedding, CAST(? AS VECTOR(384))) AS distance
           FROM pdf_documents
           ORDER BY distance ASC
           LIMIT 5`,
          queryVector
        );
      } catch (castError) {
        console.log("CAST method failed, using JSON-based similarity:", castError);
        const allDocs = await prisma.$queryRaw<PdfDocumentResult[]>`
          SELECT id, filename, chunk_text, full_text_preview, embedding
          FROM pdf_documents
        `;
        results = allDocs
          .map((doc) => {
            let docEmbedding: number[];
            try {
              docEmbedding =
                typeof doc.embedding === "string"
                  ? JSON.parse(doc.embedding)
                  : doc.embedding;
            } catch (error) {
              console.error("Error parsing embedding for doc", doc.id, error);
              return { ...doc, distance: 1.0 };
            }
            const distance = 1 - cosineSimilarity(queryEmbedding, docEmbedding);
            return { ...doc, distance };
          })
          .sort((a, b) => a.distance - b.distance)
          .slice(0, 5);
      }
    }

    // Filter relevant results
    const relevantResults = results?.filter(
      (r) => r.chunk_text && r.distance < 0.8
    ) || [];

    // Build context and system prompt
    const context = relevantResults
      .map((r) => `[Source: ${r.filename}]: ${r.chunk_text}`)
      .join("\n\n");

    const sourceFiles = [...new Set(relevantResults.map((r) => r.filename))];

    const systemPrompt = `
      You are a research assistant specializing in the works of R. Balakrishnan IAS.
      Answer questions based strictly on the provided research documents and context.

      Always produce your response in **well-structured Markdown** with:
      - Headings and subheadings for organization
      - Bullet points or numbered lists for clarity
      - Clear explanations with examples when relevant
      - A final section titled 'Sources' listing the filenames of the referenced documents

      Provide elaborate, insightful answers – the audience expects depth, not short summaries.
      If the user asks in Tamil, respond in Tamil; if in English, respond in English.
      If the context is insufficient, clearly state that instead of guessing, but suggest where related information might be found.

      Context from documents:
      ${context}

      The source documents are: ${sourceFiles.join(", ")}.
    `;

    // Build messages in Assistant UI compatible format and stream UI events
    const coreMessages = messages.map((msg) => ({
      role: msg.role,
      content: msg.parts
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join(" "),
    }));

    const enhancedMessages = [
      {
        role: "system" as const,
        content: systemPrompt,
      },
      ...coreMessages,
    ];

    let fullAssistantContent = "";
    const result = streamText({
      model: google("gemini-1.5-flash"),
      messages: enhancedMessages,
      temperature: 0.1,
      onFinish: async ({ text }) => {
        fullAssistantContent = text;
        await prisma.message.create({
          data: {
            threadId: thread.id,
            role: "assistant",
            content: fullAssistantContent,
          },
        });
        await prisma.thread.update({
          where: { id: thread.id },
          data: { updatedAt: new Date() },
        });
      },
    });

    return result.toUIMessageStreamResponse({
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "X-Thread-ID": thread.id,
      },
    });

  } catch (error) {
    console.error("Error in chat API:", error);
    
    if (error instanceof jwt.JsonWebTokenError) {
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: "Internal error" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}