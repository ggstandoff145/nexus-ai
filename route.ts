import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) return NextResponse.json({error:"Добавь OPENAI_API_KEY в .env.local"}, {status:500});
    const {prompt} = await req.json();
    if (!prompt?.trim()) return NextResponse.json({error:"Напиши описание изображения."},{status:400});
    const client = new OpenAI({apiKey:process.env.OPENAI_API_KEY});
    const result = await client.images.generate({model:"dall-e-3", prompt, size:"1024x1024", quality:"standard", n:1});
    return NextResponse.json({url:result.data?.[0]?.url});
  } catch(e) {
    console.error(e);
    return NextResponse.json({error:"Не удалось создать изображение. Проверь доступ к модели генерации."},{status:500});
  }
}