import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { message, knownLanguageLabel, learningLanguageLabel } = await request.json();

    const prompt = `You are a language tutor. The user knows ${knownLanguageLabel} and wants to learn ${learningLanguageLabel}. Answer in ${learningLanguageLabel}. User says: ${message}`;

    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gemma3:1b',
        prompt,
        stream: false,
      }),
    });

    const data = await response.json();

    return NextResponse.json({ response: data.response });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to get response from Ollama' }, { status: 500 });
  }
}