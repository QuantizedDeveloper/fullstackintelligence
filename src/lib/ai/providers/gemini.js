export async function* streamGemini(
  config,
  messages,
  options = {}
) {
  if (!config?.apiKey || !config?.model) {
    throw new Error("Gemini API key and model are required.");
  }

  const systemInstruction = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n");

  const contents = messages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));

  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${encodeURIComponent(config.model)}:streamGenerateContent?alt=sse`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": config.apiKey,
    },
    body: JSON.stringify({
      ...(systemInstruction
        ? {
            systemInstruction: {
              parts: [{ text: systemInstruction }],
            },
          }
        : {}),
      contents,
      generationConfig: {
        temperature: options.temperature ?? 0.3,
        maxOutputTokens: options.maxTokens ?? 512,
      },
    }),
    signal: options.signal,
  });

  if (!response.ok) {
    let message = `Gemini request failed (${response.status}).`;

    try {
      const data = await response.json();
      message =
        data?.error?.message || message;
    } catch {}

    throw new Error(message);
  }

  if (!response.body) {
    throw new Error("Gemini returned an empty response stream.");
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
        const dataLine = event
          .split(/\r?\n/)
          .find((line) => line.startsWith("data:"));

        if (!dataLine) continue;

        let data;

        try {
          data = JSON.parse(dataLine.slice(5).trim());
        } catch {
          continue;
        }

        if (data?.error) {
          throw new Error(
            data.error.message || "Gemini streaming error."
          );
        }

        const text = data?.candidates?.[0]?.content?.parts
          ?.map((part) => part.text || "")
          .join("");

        if (text) {
          yield {
            choices: [
              {
                delta: { content: text },
              },
            ],
          };
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
