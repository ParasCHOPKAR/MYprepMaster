import { NextResponse } from "next/server";
import { translateSchema } from "@/validators/schemas";
import { translateTexts } from "@/services/translate.service";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = translateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid translation request" },
        { status: 400 }
      );
    }

    const inputList = parsed.data.texts?.length
      ? parsed.data.texts
      : parsed.data.text
      ? [parsed.data.text]
      : [];

    if (inputList.length === 0) {
      return NextResponse.json(
        { error: "Provide `text` or `texts` to translate" },
        { status: 400 }
      );
    }

    const result = await translateTexts({
      texts: inputList,
      from: parsed.data.from,
      to: parsed.data.to,
    });

    return NextResponse.json({
      to: parsed.data.to,
      provider: result.provider,
      translatedText: result.translations[0] ?? "",
      translations: result.translations,
    });
  } catch {
    return NextResponse.json(
      { error: "Translation service temporarily unavailable" },
      { status: 500 }
    );
  }
}
