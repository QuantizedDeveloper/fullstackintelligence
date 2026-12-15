function getEndpoint(baseUrl) {
  const base = baseUrl.replace(/\/+$/, "");

  return base.endsWith("/chat/completions")
    ? base
    : `${base}/chat/completions`;
}

function parseEvent(event) {
  const dataLines = event
    .split(/\r?\n/)
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim());

  if (!dataLines.length) return null;

  const data = dataLines.join("\n");

  if (data === "[DONE]") {
    return { done: true };
  }

  let chunk;

  try {
    chunk = JSON.parse(data);
  } catch {
    return null;
  }

  if (chunk?.error) {
    throw new Error(
      chunk.error.message || "Provider streaming error."
    );
  }

  const content = chunk?.choices?.[0]?.delta?.content;

  return typeof content === "string" && content
    ? { content }
    : null;
}

export async function* streamOpenAICompatible(
  config,
  messages,
  options = {}
) {
  if (!config?.apiKey || !config?.model) {
    throw new Error("API key and model are required.");
  }

  if (!config?.baseUrl) {
    throw new Error("Provider endpoint is missing.");
  }

  let url;

  try {
    url = new URL(getEndpoint(config.baseUrl));
  } catch {
    throw new Error("Invalid provider endpoint.");
  }

  if (
    url.protocol !== "https:" &&
    url.hostname !== "localhost" &&
    url.hostname !== "127.0.0.1"
  ) {
    throw new Error("Provider endpoint must use HTTPS.");
  }

  const response = await fetch(url.toString(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: options.temperature ?? 0.3,
      max_tokens: options.maxTokens ?? 512,
      stream: true,
    }),
    signal: options.signal,
  });

  if (!response.ok) {
    let message = `Provider request failed (${response.status}).`;

    try {
      const data = await response.json();
      message =
        data?.error?.message ||
        data?.message ||
        message;
    } catch {
      // Keep generic HTTP error.
    }

    throw new Error(message);
  }

  if (!response.body) {
    throw new Error("Provider returned an empty response stream.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() || "";

      for (const event of events) {
        const result = parseEvent(event);

        if (result?.done) return;

        if (result?.content) {
          yield {
            choices: [{ delta: { content: result.content } }],
          };
        }
      }
    }

    buffer += decoder.decode();

    if (buffer.trim()) {
      const result = parseEvent(buffer);

      if (result?.content) {
        yield {
          choices: [{ delta: { content: result.content } }],
        };
      }
    }
  } finally {
    if (options.signal?.aborted) {
      await reader.cancel().catch(() => {});
    }

    reader.releaseLock();
  }
}
