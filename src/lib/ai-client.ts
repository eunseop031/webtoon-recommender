import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export function getAI(): { client: Anthropic; model: string } {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const model = process.env.AI_MODEL;
  if (!apiKey || !model) throw new Error("AI 설정이 없습니다");
  return { client: new Anthropic({ apiKey }), model };
}
