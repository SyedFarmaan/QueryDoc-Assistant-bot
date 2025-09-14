// import { openai } from "@ai-sdk/openai";
// import { streamText, UIMessage, convertToModelMessages } from "ai";

// export async function POST(req: Request) {
//   const { messages }: { messages: UIMessage[] } = await req.json();
//   const result = streamText({
//     model: openai("gpt-4o"),
//     messages: convertToModelMessages(messages),
//   });

//   return result.toUIMessageStreamResponse();
// }

import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getEmbedding } from "../../../lib/embed";
import { streamText, convertToCoreMessages, UIMessage } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import jwt from "jsonwebtoken";
// import { DataStreamResponse } from "assistant-stream";

interface PdfDocumentResult {
  id: number;
  filename: string;
  chunk_text: string;
  full_text_preview: string;
  distance: number;
  embedding?: string | number[];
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

export async function OPTIONS(req: NextRequest) {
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
    // console.log("Request headers:", req.headers);
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    // break;
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, SECRET) as { userId: number };
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { email: true },
    });
    if (!user) throw new Error("User not found");

    // Parse the assistant-ui message format
    const { messages } = await req.json();
    // console.log("Received messages:", messages);

    if (!messages || messages.length === 0) {
      return NextResponse.json(
        { error: "Messages required" },
        { status: 400 }
      );
    }

    // Get the latest user message
    const userMessages = messages.filter((msg: any) => msg.role === "user");
    const latestMessage = userMessages[userMessages.length - 1];
    
    if (!latestMessage?.parts || latestMessage.parts.length === 0) {
      return NextResponse.json(
        { error: "No user message found" },
        { status: 400 }
      );
    }

    // Extract text content from the message parts
    const messageContent = latestMessage.parts
      .filter((part: any) => part.type === "text")
      .map((part: any) => part.text)
      .join(" ");

    if (!messageContent.trim()) {
      return NextResponse.json(
        { error: "No text content found in message" },
        { status: 400 }
      );
    }

    // Log the chat
    await prisma.chatLog.create({
      data: {
        userId: decoded.userId,
        email: user.email,
        question: messageContent,
      },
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
            } catch (_) {
              console.error("Error parsing embedding for doc", doc.id);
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

    if (relevantResults.length === 0) {
      // Use streamText with a simple response when no relevant documents found
      const result = streamText({
        model: google("gemini-1.5-flash"),
        messages: convertToCoreMessages(messages),
        system: "You are a research assistant specializing in the works of R. Balakrishnan IAS. I couldn't find any relevant information in the documents to answer the current question.",
      });

      return result.toTextStreamResponse();
    }

    // Build context from relevant results
    const context = relevantResults
      .map((r) => `[Source: ${r.filename}]: ${r.chunk_text}`)
      .join("\n\n");

    const sourceFiles = [...new Set(relevantResults.map((r) => r.filename))];

    // Create enhanced system prompt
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

    // Create messages array with system prompt and context
    const enhancedMessages = [
      {
        role: "system" as const,
        content: systemPrompt,
      },
      ...convertToCoreMessages(messages),
    ];

    // Use streamText with Gemini
    const result = streamText({
      model: google("gemini-1.5-flash"),
      messages: enhancedMessages,
      // maxTokens: 2000,
      temperature: 0.1,
    });

    // const stream = result.toDataStream(); // Use .toDataStream() instead of .toTextStreamResponse()

    return result.toUIMessageStreamResponse({
        headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization",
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