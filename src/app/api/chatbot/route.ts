import { NextResponse } from "next/server";
import { z } from "zod";
import { readDbAsync } from "@/lib/db/store";
import { getSessionUser } from "@/lib/auth/session";
import { runFreeChatbot } from "@/services/chatbot.service";

const chatbotRequestSchema = z.object({
  message: z.string().trim().min(1, "Please enter a question").max(4000),
  language: z.enum(["EN", "HI", "MR", "BOTH"]).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(12000),
      })
    )
    .max(20)
    .optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = chatbotRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid question format" },
        { status: 400 }
      );
    }

    const db = await readDbAsync();
    const user = await getSessionUser();
    const language = parsed.data.language ?? user?.preferredLanguage ?? "BOTH";

    const response = await runFreeChatbot(
      db,
      parsed.data.message,
      parsed.data.history ?? [],
      language,
      user
    );

    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      { error: "Unable to process your question right now. Please try again." },
      { status: 500 }
    );
  }
}
