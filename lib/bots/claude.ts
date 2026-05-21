import Anthropic from "@anthropic-ai/sdk";
import { DEFAULT_BOT_MODEL } from "./constants";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("Missing ANTHROPIC_API_KEY");
    client = new Anthropic({ apiKey });
  }
  return client;
}

export interface ClaudeResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
  model: string;
}

export async function claudeJson<T>(
  system: string,
  user: string,
  model: string = DEFAULT_BOT_MODEL
): Promise<{ data: T; usage: Omit<ClaudeResult, "text"> & { text: string } }> {
  const response = await getClient().messages.create({
    model,
    max_tokens: 1024,
    system,
    messages: [{ role: "user", content: user }],
  });

  const text =
    response.content[0]?.type === "text" ? response.content[0].text : "";
  const cleaned = text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
  const data = JSON.parse(cleaned) as T;

  return {
    data,
    usage: {
      text: cleaned,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      model,
    },
  };
}

export async function claudeText(
  system: string,
  user: string,
  maxTokens = 512,
  model: string = DEFAULT_BOT_MODEL
): Promise<ClaudeResult> {
  const response = await getClient().messages.create({
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
  });

  const text =
    response.content[0]?.type === "text" ? response.content[0].text.trim() : "";

  return {
    text,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    model,
  };
}
