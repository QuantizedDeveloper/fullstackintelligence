export async function* streamAnthropic(
  config,
  messages,
  options = {}
) {
  if (!config?.apiKey || !config?.model) {
    throw new Error("Anthropic API key and model are required.");
  }

  const systemMessage = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n");

  const conversationMessages = messages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      role: message.role,
      content: message.content,
    }));

  const response = await fetch(
    "https://api.anthropic.com/v1/messages",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": config.apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: options.maxTokens ?? 512,
        temperature: options.temperature ?? 0.3,
        system: systemMessage,
        messages: conversationMessages,
        stream: true,
      }),
      signal: options.signal,
    }
  );

  if (!response.ok) {
    let message = `Anthropic request failed (${response.status}).`;

    try {
      const data = await response.json();
      message = data?.error?.message || message;
    } catch {}

    throw new Error(message);
  }

  if (!response.body) {
    throw new Error("Anthropic returned an empty response stream.");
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
        const eventType = event
          .split(/\r?\n/)
          .find((line) => line.startsWith("event:"))
          ?.slice(6)
          .trim();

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

        if (eventType === "error") {
          throw new Error(
            data?.error?.message || "Anthropic streaming error."
          );
        }

        if (
          eventType === "content_block_delta" &&
          data?.delta?.type === "text_delta"
        ) {
          yield {
            choices: [
              {
                delta: {
                  content: data.delta.text,
                },
              },
            ],
          };
        }

        if (eventType === "message_stop") return;
      }
    }
  } finally {
    reader.releaseLock();
  }
}
