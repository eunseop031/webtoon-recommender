import { getPublicCatalog } from "@/lib/catalog";
import { recommend } from "@/lib/recommend";
import { recommendRequestSchema } from "@/lib/taste/schema";

export const maxDuration = 30;

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = recommendRequestSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "invalid_request" }, { status: 400 });
  return Response.json(await recommend(parsed.data, getPublicCatalog()));
}
