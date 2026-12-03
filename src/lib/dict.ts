export interface DictInfo {
  phonetic?: string;
  audio?: string;
  meanings: { pos: string; def: string; example?: string }[];
}

const cache = new Map<string, DictInfo | null>();

interface RawEntry {
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  meanings?: { partOfSpeech: string; definitions: { definition: string; example?: string }[] }[];
}

export async function lookup(word: string): Promise<DictInfo | null> {
  const w = word.replace(/\(.*?\)/g, "").trim().toLowerCase();
  if (!w) return null;
  if (cache.has(w)) return cache.get(w) ?? null;
  try {
    const r = await fetch(`https://api.dictionaryapi.dev/v2/entries/en/${encodeURIComponent(w)}`);
    if (!r.ok) throw new Error("not found");
    const j = (await r.json()) as RawEntry[];
    const e = j[0];
    const info: DictInfo = {
      phonetic: e.phonetic || e.phonetics?.find((p) => p.text)?.text,
      audio: e.phonetics?.find((p) => p.audio)?.audio,
      meanings: (e.meanings || []).slice(0, 3).map((m) => ({
        pos: m.partOfSpeech,
        def: m.definitions[0]?.definition ?? "",
        example: m.definitions.find((d) => d.example)?.example,
      })),
    };
    cache.set(w, info);
    return info;
  } catch {
    return null;
  }
}
