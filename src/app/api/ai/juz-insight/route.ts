import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { JUZ_SUMMARIES } from "@/lib/calendar";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const juz = Math.min(30, Math.max(1, Number(body.juz) || 1));
    const fallback = JUZ_SUMMARIES[juz - 1] || JUZ_SUMMARIES[0];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        juz,
        title: fallback.title,
        insight: fallback.theme,
        source: "static",
      });
    }

    const client = new GoogleGenAI({ apiKey });
    const interaction = await client.interactions.create({
      model: "gemini-3.8-flash",
      input: `Kur'an-ı Kerim ${juz}. Cüz (${fallback.title}) için Türkçe, sıcak, teşvik edici ve en fazla 2 cümlelik kısa bir günlük okuma teması yaz. Yalnızca 2 cümle döndür.`,
    });

    const text = interaction.output_text?.trim();
    return NextResponse.json({
      juz,
      title: fallback.title,
      insight: text || fallback.theme,
      source: text ? "gemini-3.8-flash" : "static",
    });
  } catch (err) {
    console.error("[api/ai/juz-insight]", err);
    return NextResponse.json(
      {
        juz: 1,
        title: JUZ_SUMMARIES[0].title,
        insight: JUZ_SUMMARIES[0].theme,
        source: "static",
      },
      { status: 200 }
    );
  }
}
