import { NextRequest, NextResponse } from 'next/server';

type Lang = 'ru' | 'kk' | 'en';

function isTutor(request: NextRequest): boolean {
  return (
    request.cookies.get('stepny_auth')?.value === '1' &&
    request.cookies.get('stepny_role')?.value === 'tutor'
  );
}

// Временно прячем формулы, чтобы переводчик их не испортил
function maskFormulas(input: string): { masked: string; tokens: string[] } {
  const tokens: string[] = [];
  const pattern =
    /\\(?:frac|sqrt)\[[^\]]*\]\{[^}]*\}|\\frac\{[^}]*\}\{[^}]*\}|\\sqrt\{[^}]*\}|sqrt\([^)]*\)|\\[a-zA-Z]+|[a-zA-Z0-9]+\^\{[^}]*\}|[a-zA-Z0-9]+\^[a-zA-Z0-9-]+/g;

  const masked = input.replace(pattern, (match) => {
    const idx = tokens.length;
    tokens.push(match);
    return `[[M${idx}]]`;
  });

  return { masked, tokens };
}

function unmaskFormulas(input: string, tokens: string[]): string {
  return input.replace(/\[\[\s*M(\d+)\s*\]\]/gi, (_, num) => {
    const idx = Number(num);
    return tokens[idx] ?? '';
  });
}

async function translatePair(text: string, from: Lang, to: Lang): Promise<string> {
  if (!text.trim() || from === to) return text;
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=${from}|${to}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return text;
    const data = (await res.json()) as {
      responseData?: { translatedText?: string };
    };
    const translated = data?.responseData?.translatedText;
    return translated ? translated.trim() : text;
  } catch {
    return text;
  }
}

export async function POST(request: NextRequest) {
  if (!isTutor(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const text = String(body.text || '').trim();
    const from: Lang =
      body.from === 'kk' || body.from === 'en' ? body.from : 'ru';

    if (!text) {
      return NextResponse.json({ ru: '', kk: '', en: '' });
    }

    const { masked, tokens } = maskFormulas(text);

    const targets: Lang[] = (['ru', 'kk', 'en'] as Lang[]).filter(
      (l) => l !== from
    );

    const results: Record<Lang, string> = { ru: '', kk: '', en: '' };
    results[from] = text;

    await Promise.all(
      targets.map(async (target) => {
        const raw = await translatePair(masked, from, target);
        results[target] = unmaskFormulas(raw, tokens);
      })
    );

    return NextResponse.json(results);
  } catch {
    return NextResponse.json({ error: 'Translate failed' }, { status: 500 });
  }
}
