import { getAIEngine } from "./model";
import { streamOpenAICompatible } from "./providers/openai-compatible";
import { streamAnthropic } from "./providers/anthropic";
import { streamGemini } from "./providers/gemini";

export const AI_PROVIDERS = {
  local: {
    name: "Local Qwen",
    type: "local",
  },
  openai: {
    name: "OpenAI",
    type: "openai",
    baseUrl: "https://api.openai.com/v1",
  },
  openrouter: {
    name: "OpenRouter",
    type: "openai",
    baseUrl: "https://openrouter.ai/api/v1",
  },
  groq: {
    name: "Groq",
    type: "openai",
    baseUrl: "https://api.groq.com/openai/v1",
  },
  together: {
    name: "Together AI",
    type: "openai",
    baseUrl: "https://api.together.ai/v1",
  },
  deepseek: {
    name: "DeepSeek",
    type: "openai",
    baseUrl: "https://api.deepseek.com",
  },
  mistral: {
    name: "Mistral",
    type: "openai",
    baseUrl: "https://api.mistral.ai/v1",
  },
  cerebras: {
    name: "Cerebras",
    type: "openai",
    baseUrl: "https://api.cerebras.ai/v1",
  },
  anthropic: {
    name: "Anthropic",
    type: "anthropic",
  },
  gemini: {
    name: "Google Gemini",
    type: "gemini",
  },
  compatible: {
    name: "Custom OpenAI-compatible API",
    type: "openai",
    baseUrl: "",
  },
};

export async function getAIClient(config, onProgress) {
  if (!config || config.provider === "local") {
    const engine = await getAIEngine(onProgress);
    return { type: "local", engine };
  }

  const preset = AI_PROVIDERS[config.provider];

  if (!preset) {
    throw new Error("Unsupported AI provider.");
  }

  if (!config.apiKey || !config.model) {
    throw new Error(
      "Please configure your AI provider, API key and model."
    );
  }

  const baseUrl = config.baseUrl || preset.baseUrl;

  if (preset.type === "openai" && !baseUrl) {
    throw new Error("Please enter your provider's API base URL.");
  }

  const providerConfig = {
    ...config,
    baseUrl,
  };

  const adapters = {
    openai: streamOpenAICompatible,
    anthropic: streamAnthropic,
    gemini: streamGemini,
  };

  const stream = adapters[preset.type];

  return {
    type: "remote",
    provider: config.provider,
    stream: (messages, options = {}) =>
      stream(providerConfig, messages, options),
  };
}


export async function testAIConnection(config) {
  if (!config || config.provider === "local") {
    if (typeof navigator === "undefined" || !navigator.gpu) {
      throw new Error("WebGPU is not supported by this browser or device.");
    }
    return "WebGPU is available. The local model loads when you start a chat.";
  }

  const client = await getAIClient(config);
  const controller = new AbortController();
  let receivedResponse = false;

  try {
    const stream = client.stream(
      [{ role: "user", content: "Reply with exactly OK." }],
      {
        temperature: 0,
        maxTokens: 8,
        signal: controller.signal,
      }
    );

    for await (const chunk of stream) {
      const token = chunk.choices?.[0]?.delta?.content || "";
      if (token) {
        receivedResponse = true;
        break;
      }
    }
  } finally {
    controller.abort();
  }

  if (!receivedResponse) {
    throw new Error("The provider connected but returned no response.");
  }

  return "Connection successful. The provider returned a response.";
}
