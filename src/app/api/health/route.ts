import { NextResponse } from "next/server";
import { getGeminiModel, isGeminiConfigured, isSupabaseConfigured } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured: isGeminiConfigured(),
    geminiModel: getGeminiModel(),
  });
}
