const OLLAMA_BASE = "http://127.0.0.1:11434";

interface OllamaResponse {
  model: string;
  response: string;
  done: boolean;
}

/**
 * Generate a response from Ollama (non-streaming).
 */
export async function generate(
  prompt: string,
  model = "qwen2.5-coder:7b"
): Promise<string> {
  const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      prompt,
      stream: false,
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama error: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as OllamaResponse;
  return data.response;
}

/**
 * Chat with Ollama using message history.
 */
export async function chat(
  messages: { role: string; content: string }[],
  model = "qwen2.5-coder:7b"
): Promise<string> {
  const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama chat error: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as { message: { content: string } };
  return data.message.content;
}

/**
 * Check if Ollama is running and which models are available.
 */
export async function listModels(): Promise<string[]> {
  try {
    const res = await fetch(`${OLLAMA_BASE}/api/tags`);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      models: { name: string }[];
    };
    return data.models.map((m) => m.name);
  } catch {
    return [];
  }
}
