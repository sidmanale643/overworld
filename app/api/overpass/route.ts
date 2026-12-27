import { z } from 'zod';

export const maxDuration = 30;

/** Where Overpass answers. Set OVERPASS_API_URL to use another public server, such as https://overpass.kumi.systems/api/interpreter. */
const ENDPOINT = process.env.OVERPASS_API_URL ?? 'https://overpass-api.de/api/interpreter';
const GIVE_UP_AFTER = 25_000;
/** Longest query accepted, in characters. A query for a few kinds of place nearby is a few hundred. */
const LONGEST = 8_000;

const Body = z.object({
  query: z.string().trim().min(1).max(LONGEST).refine((query) => /\[out:json\]/i.test(query), 'Ask for JSON: add [out:json] to the query'),
});

/** The answer to a query in Overpass QL about OpenStreetMap places: JSON, as `out:json` asks for. */
export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: z.prettifyError(body.error) }, { status: 400 });

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(GIVE_UP_AFTER)]);
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
        // Overpass asks callers to say who they are.
        'User-Agent': 'overworld/0.1 (fitness map)',
      },
      body: new URLSearchParams({ data: body.data.query }),
      signal,
    });
    if (!response.ok) {
      // Overpass explains a bad query in text, sometimes as a long HTML page.
      const problem = await response.text().catch(() => '');
      console.error('Overpass:', response.status, problem.slice(0, 500));
      return Response.json({ error: 'Overpass could not answer' }, { status: 502 });
    }

    const answer = await response.json().catch(() => null);
    if (!answer || !Array.isArray(answer.elements)) {
      console.error('Overpass: the answer has no elements');
      return Response.json({ error: 'Overpass answered with something unexpected' }, { status: 502 });
    }
    return Response.json(answer);
  } catch (error) {
    if (!request.signal.aborted) console.error('Overpass:', error);
    return Response.json({ error: 'The places could not be loaded' }, { status: 502 });
  }
}
