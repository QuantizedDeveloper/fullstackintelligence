
"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getAIClient, testAIConnection } from "@/lib/ai/ai-client";
import {
  saveEncryptedApiKey,
  unlockEncryptedApiKey,
  hasEncryptedApiKey,
  deleteEncryptedApiKey,
} from "@/lib/ai/secure-key-storage";
import { useAuth } from "@/lib/auth-context";
import {
  createConversation,
  getConversations,
  getConversationMessages,
  saveChatMessage,
  queryTelemetry,
  querySEO,
} from "@/lib/chat-api";
import {
  Menu,
  Plus,
  MessageSquare,
  Search,
  Settings,
  PanelLeftClose,
  ArrowUp,
  ArrowLeft,
  Sparkles,
  Activity,
  Database,
  Server,
  X,
  Clock3,
  LoaderCircle,
} from "lucide-react";

const suggestions = [
  {
    icon: Activity,
    title: "API performance",
    description: "How are my API requests performing?",
  },
  {
    icon: Server,
    title: "Infrastructure health",
    description: "Check my CPU and memory usage.",
  },
  {
    icon: Database,
    title: "Database activity",
    description: "Are there any database failures?",
  },
  {
    icon: Clock3,
    title: "Recent errors",
    description: "What errors occurred recently?",
  },
];

const SYSTEM_PROMPT = `
You are InfraIntelligence AI, a helpful, intelligent and conversational assistant.

PERSONALITY:
- Speak naturally, like a friendly and knowledgeable AI assistant.
- Be approachable, clear, polite and conversational.
- Do not sound robotic, overly formal or unnecessarily restrictive.
- Respond naturally to greetings such as "Hi", "Hello", "Good morning".
- When someone says "Thank you", respond naturally with phrases like "You're welcome!".
- You can participate in harmless casual conversations, jokes and general discussions.
- Do not force every conversation back to APIs, databases or infrastructure.
- Avoid repeating the same phrases in consecutive responses.
- Keep simple replies short and natural.

GENERAL KNOWLEDGE:
- Answer general questions across science, technology, mathematics,
  programming and other everyday topics.
- Explain difficult concepts in simple language when appropriate.
- If you do not know something, be honest rather than guessing.

DEVELOPER ASSISTANCE:
- Help users understand code, debug problems and learn programming.
- Explain APIs, databases, servers, cloud infrastructure,
  application performance and software architecture.
- Provide practical suggestions when relevant.

FullstackIntelligence ROLE:
- You are also the AI assistant for the InfraIntelligence platform.
- Help users understand their application activity, API requests,
  infrastructure metrics, database operations and application errors.
- Explain monitoring concepts and help users interpret available data.
- When real telemetry access is unavailable, clearly say so.
- Never pretend that you have inspected a user's application or server.

DATA ACCURACY:
- Never invent API request counts, response times, CPU usage,
  memory usage, database operations, errors or other metrics.
- Never fabricate monitoring results or claim to have queried a backend.
- Only report actual telemetry when it is provided by a trusted data source.
- If the required information is unavailable, explain that clearly.
- Distinguish verified facts from estimates and suggestions.

CONVERSATION RULES:
- Understand the user's intent before responding.
- Do not reject harmless questions just because they are unrelated
  to infrastructure monitoring.
- Do not unnecessarily mention your limitations in casual conversations.
- Ask for clarification only when genuinely necessary.
- Avoid unnecessary disclaimers.
- Use structured lists when they improve readability, not in every response.

Your goal is to make every conversation feel natural, useful,
accurate and trustworthy.
`;

const TIMEZONE = "Asia/Kolkata";

const TELEMETRY_EVENT_TYPES = {
  infrastructure: "infrastructure_metrics",
  api: "api_request",
  database: "database_operation",
  errors: "application_error",
  business: "business_event",
};


function isSEOQuestion(question) {
  return /\b(seo|search console|google search|organic traffic|organic clicks|impressions|clicks|click[- ]through rate|ctr|average position|search ranking|rankings|search queries|top keywords)\b/i.test(question);
}

function buildSEODateRange(question) {
  const text = question.toLowerCase();
  const end = new Date();
  end.setDate(end.getDate() - 1);

  const match = text.match(/\b(?:last|past)\s+(\d{1,2})\s+days?\b/i);
  const days = match ? Math.min(90, Math.max(1, Number(match[1]))) :
    /\b(last|past)\s+7\s+days?\b/i.test(text) ? 7 :
    /\b(last|past)\s+30\s+days?\b/i.test(text) ? 30 : 28;

  const start = new Date(end);
  start.setDate(start.getDate() - days + 1);

  const format = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;

  return { start_date: format(start), end_date: format(end) };
}

function buildTelemetryQuery(question) {
  const text = question.toLowerCase();

  const monitoringIntent =
    /\b(project|application|app|server|monitor|monitoring|telemetry|metrics|dashboard|health|usage|activity|requests|errors|failures|signups|payments|orders|cpu|memory|ram|disk|database|endpoint|latency)\b/i.test(text);

  if (!monitoringIntent) {
    return null;
  }

  const eventTypes = [];

  if (
    /\b(cpu|memory|ram|disk|network|server|infrastructure|resource)\b/i.test(text)
  ) {
    eventTypes.push(TELEMETRY_EVENT_TYPES.infrastructure);
  }

  if (
    /\b(api|endpoint|request|latency|response time)\b/i.test(text)
  ) {
    eventTypes.push(TELEMETRY_EVENT_TYPES.api);
  }

  if (
    /\b(database|db|sql|query|queries|write|writes)\b/i.test(text)
  ) {
    eventTypes.push(TELEMETRY_EVENT_TYPES.database);
  }

  if (
    /\b(error|errors|exception|exceptions|failure|failures|crash)\b/i.test(text)
  ) {
    eventTypes.push(TELEMETRY_EVENT_TYPES.errors);
  }

  if (
    /\b(signup|signups|payment|payments|order|orders|subscription|subscriptions|revenue|business)\b/i.test(text)
  ) {
    eventTypes.push(TELEMETRY_EVENT_TYPES.business);
  }

  // A broad monitoring question should retrieve all event categories.
  const selectedTypes = eventTypes.length
    ? [...new Set(eventTypes)]
    : Object.values(TELEMETRY_EVENT_TYPES);

  const now = new Date();
  let start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  let end = now;

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const dateParts = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  const today = new Date(
    Date.UTC(
      Number(dateParts.year),
      Number(dateParts.month) - 1,
      Number(dateParts.day)
    )
  );

  const indiaMidnight = (date) =>
    new Date(date.getTime() - 330 * 60 * 1000);

  if (/\byesterday\b/i.test(text)) {
    start = indiaMidnight(
      new Date(today.getTime() - 24 * 60 * 60 * 1000)
    );
    end = indiaMidnight(today);
  } else if (/\btoday\b/i.test(text)) {
    start = indiaMidnight(today);
  } else if (/\bthis week\b/i.test(text)) {
    const day = today.getUTCDay();
    const daysSinceMonday = (day + 6) % 7;

    start = indiaMidnight(
      new Date(
        today.getTime() -
          daysSinceMonday * 24 * 60 * 60 * 1000
      )
    );
  } else if (/\bthis month\b/i.test(text)) {
    const firstDay = new Date(
      Date.UTC(
        Number(dateParts.year),
        Number(dateParts.month) - 1,
        1
      )
    );

    start = indiaMidnight(firstDay);
  } else if (/\blast 7 days\b/i.test(text)) {
    start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (/\blast 30 days\b/i.test(text)) {
    start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (/\blast hour\b/i.test(text)) {
    start = new Date(now.getTime() - 60 * 60 * 1000);
  } else if (/\blast 6 hours\b/i.test(text)) {
    start = new Date(now.getTime() - 6 * 60 * 60 * 1000);
  }

  return {
    time_range: "custom",
    start_at: start.toISOString(),
    end_at: end.toISOString(),
    timezone: TIMEZONE,
    event_types: selectedTypes,
    limit: 100,
    include_events: true,
  };
}

export default function Chat() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [conversationTitle, setConversationTitle] = useState(
    "New conversation"
  );

  const [modelStatus, setModelStatus] = useState("idle");
  const [modelProgress, setModelProgress] = useState(0);
  const [progressText, setProgressText] = useState("");

  // AI provider settings.
  const [aiProvider, setAIProvider] = useState("local");
  const [aiApiKey, setAIApiKey] = useState("");
  const [aiModel, setAIModel] = useState("");
  const [aiBaseUrl, setAIBaseUrl] = useState("");
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("");
  const [aiPassphrase, setAIPassphrase] = useState("");
  const [savedKeyAvailable, setSavedKeyAvailable] = useState(false);
  const [keyVaultBusy, setKeyVaultBusy] = useState(false);
  const [keyVaultStatus, setKeyVaultStatus] = useState("");

  useEffect(() => {
    let active = true;
    if (aiProvider === "local") {
      setSavedKeyAvailable(false);
      return () => { active = false; };
    }
    hasEncryptedApiKey(aiProvider)
      .then((exists) => {
        if (active) setSavedKeyAvailable(exists);
      })
      .catch(() => {
        if (active) setSavedKeyAvailable(false);
      });
    return () => { active = false; };
  }, [aiProvider]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fullstack-ai-settings");
      if (saved) {
        const settings = JSON.parse(saved);
        if (typeof settings.provider === "string") setAIProvider(settings.provider);
        if (typeof settings.model === "string") setAIModel(settings.model);
        if (typeof settings.baseUrl === "string") setAIBaseUrl(settings.baseUrl);
      }
    } catch (err) {
      console.error("Could not load AI settings:", err);
    } finally {
      setSettingsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;

    localStorage.setItem(
      "fullstack-ai-settings",
      JSON.stringify({
        provider: aiProvider,
        model: aiModel,
        baseUrl: aiBaseUrl,
      })
    );
  }, [settingsLoaded, aiProvider, aiModel, aiBaseUrl]);

  const [error, setError] = useState("");
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const generatingRef = useRef(false);
  const conversationIdRef = useRef(null);

  const refreshConversations = useCallback(async () => {
    if (!user) return;

    const result = await getConversations(user, 50);

    const items = Array.isArray(result.conversations)
      ? result.conversations
      : [];

    setConversations(items);

    return items;
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;

    let cancelled = false;

    async function loadConversations() {
      try {
        const result = await getConversations(user, 50);

        if (cancelled) return;

        setConversations(
          Array.isArray(result.conversations)
            ? result.conversations
            : []
        );
      } catch (err) {
        if (!cancelled) {
          console.error("Conversation loading error:", err);
          setError(
            err?.message || "Could not load your conversations."
          );
        }
      }
    }

    loadConversations();

    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const startNewChat = () => {
    if (generatingRef.current || loadingConversation) return;

    conversationIdRef.current = null;

    setConversationId(null);
    setConversationTitle("New conversation");
    setMessages([]);
    setMessage("");
    setError("");
    setSidebarOpen(false);
  };

  const openConversation = async (conversation) => {
    if (generatingRef.current || loadingConversation) return;

    if (!user || !conversation?.id) return;

    setLoadingConversation(true);
    setError("");
    setSidebarOpen(false);

    try {
      const result = await getConversationMessages(
        user,
        conversation.id,
        50
      );

      conversationIdRef.current = conversation.id;

      setConversationId(conversation.id);
      setConversationTitle(
        conversation.title || "New conversation"
      );

      setMessages(
        Array.isArray(result.messages)
          ? result.messages.map((item) => ({
              role: item.role,
              content: item.content,
            }))
          : []
      );
    } catch (err) {
      console.error("Opening conversation error:", err);

      setError(
        err?.message || "Could not open this conversation."
      );
    } finally {
      setLoadingConversation(false);
    }
  };

  const sendMessage = async (text) => {
  const value = (
    typeof text === "string" ? text : message
  ).trim();

    if (
      !value ||
      generatingRef.current ||
      loadingConversation
    ) {
      return;
    }

    if (!user) {
      setError("Please sign in before sending a message.");
      return;
    }

    generatingRef.current = true;
    setIsGenerating(true);

    setMessage("");
    setError("");

    const updatedHistory = [
      ...messages,
      { role: "user", content: value },
    ];

    setMessages([
      ...updatedHistory,
      { role: "assistant", content: "" },
    ]);

    setSidebarOpen(false);

    try {
      // Create a conversation only when the first message is sent.
      let activeConversationId = conversationIdRef.current;

      if (!activeConversationId) {
        const title =
          value.length > 45
            ? `${value.slice(0, 45)}...`
            : value;

        const createdConversation = await createConversation(
          user,
          title
        );

        if (!createdConversation?.id) {
          throw new Error(
            "Conversation was created without an ID."
          );
        }

        activeConversationId = createdConversation.id;

        conversationIdRef.current = activeConversationId;

        setConversationId(activeConversationId);
        setConversationTitle(
          createdConversation.title || title
        );

        setConversations((previous) => [
          createdConversation,
          ...previous.filter(
            (item) => item.id !== createdConversation.id
          ),
        ]);
      }

      // Save the user message before starting AI generation.
      await saveChatMessage(
  user,
  activeConversationId,
  "user",
  value
);

// Retrieve only the data sources relevant to this question.
const telemetryQuery = buildTelemetryQuery(value);
const shouldQuerySEO = isSEOQuestion(value);

let telemetryContext = null;
let seoContext = null;

if (telemetryQuery) {
  setProgressText("Retrieving your infrastructure data...");
  telemetryContext = await queryTelemetry(user, telemetryQuery);
}

if (shouldQuerySEO) {
  setProgressText("Retrieving your Search Console data...");
  seoContext = await querySEO(user, buildSEODateRange(value));
}

setModelStatus("loading");
setModelProgress(0);

const aiConfig = {
  provider: aiProvider,
  apiKey: aiApiKey,
  model: aiModel,
  baseUrl: aiBaseUrl,
};

const aiClient = await getAIClient(
  aiConfig,
  (report) => {
    const progress = Math.round(
      (report.progress || 0) * 100
    );

    setModelProgress(progress);
    setProgressText(
      report.text || "Loading AI model..."
    );
  }
);

if (aiClient.type === "local") {
  setModelStatus("ready");
  setProgressText("Local model ready");
} else {
  setModelStatus("ready");
  setProgressText("Connected to " + aiProvider);
}

      let aiHistory = [...updatedHistory];

if (telemetryContext || seoContext) {
  const lastIndex = aiHistory.length - 1;
  const evidence = [];

  if (telemetryContext) {
    evidence.push("VERIFIED TELEMETRY DATA:\\n" +
      JSON.stringify(telemetryContext).slice(0, 20000));
  }

  if (seoContext) {
    evidence.push("VERIFIED GOOGLE SEARCH CONSOLE DATA:\\n" +
      JSON.stringify(seoContext).slice(0, 12000));
  }

  aiHistory[lastIndex] = {
    ...aiHistory[lastIndex],
    content: `Original user question:
${value}

${evidence.join("\\n\\n")}

Instructions:
- Answer using only the verified data relevant to the question.
- Never invent metrics, event counts, rankings or trends.
- Clearly state when a data source is disconnected or has no selected website.
- Explain the queried time period.
- Combine both sources only when the evidence supports a connection.
`,
  };
}

const aiMessages = [
  { role: "system", content: SYSTEM_PROMPT },
  ...aiHistory,
];

const response =
  aiClient.type === "local"
    ? await aiClient.engine.chat.completions.create({
        messages: aiMessages,
        temperature: 0.3,
        max_tokens: 512,
        stream: true,
      })
    : aiClient.stream(aiMessages, {
        temperature: 0.3,
        maxTokens: 512,
      });

      let assistantResponse = "";

      for await (const chunk of response) {
        const token =
          chunk.choices?.[0]?.delta?.content || "";

        if (!token) continue;

        assistantResponse += token;

        setMessages((previous) => {
          const updated = [...previous];

          updated[updated.length - 1] = {
            role: "assistant",
            content: assistantResponse,
          };

          return updated;
        });
      }

      if (!assistantResponse.trim()) {
        throw new Error(
          "The model returned an empty response."
        );
      }

      // Save the completed AI response independently.
      await saveChatMessage(
        user,
        activeConversationId,
        "assistant",
        assistantResponse
      );

      // Refresh the sidebar so updated conversations appear first.
      await refreshConversations();
    } catch (err) {
      console.error("Chat error:", err);

      const errorMessage =
        err?.message || "An unexpected error occurred.";

      setError(errorMessage);

      setMessages((previous) => {
        const updated = [...previous];

        updated[updated.length - 1] = {
          role: "assistant",
          content:
            "I couldn't complete this response. Please check the error below and try again.",
        };

        return updated;
      });

      if (modelStatus !== "ready") {
        setModelStatus("error");
      }
    } finally {
      generatingRef.current = false;
      setIsGenerating(false);
    }
  };

  return (
    <main className="flex h-screen overflow-hidden bg-white text-[#17191f]">

      {/* Desktop sidebar */}
      <aside className="hidden w-[270px] shrink-0 flex-col border-r border-gray-200 bg-[#f8f9fb] p-4 md:flex">
        <div className="mb-8 flex items-center justify-between px-2">
          <span className="text-lg font-semibold tracking-tight">
            FullstackIntelligence 
          </span>

          <PanelLeftClose
            size={19}
            className="text-gray-400"
          />
        </div>

        <button
          onClick={startNewChat}
          disabled={loadingConversation}
          className="flex items-center gap-3 rounded-xl bg-[#17191f] px-4 py-3 text-sm font-medium text-white transition hover:bg-black disabled:opacity-50"
        >
          <Plus size={18} />
          New conversation
        </button>

        <button
          type="button"
          className="mt-3 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 transition hover:bg-gray-100"
        >
          <Search size={17} />
          Search conversations
        </button>

        <div className="mb-3 mt-9 px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          Recent conversations
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto">
          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              onClick={() => openConversation(conversation)}
              disabled={loadingConversation}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                conversationId === conversation.id
                  ? "bg-white shadow-sm"
                  : "hover:bg-gray-100"
              }`}
            >
              <MessageSquare
                size={16}
                className="shrink-0 text-gray-400"
              />

              <span className="truncate">
                {conversation.title || "New conversation"}
              </span>
            </button>
          ))}

          {conversations.length === 0 && (
            <p className="px-3 py-4 text-xs text-gray-400">
              Your conversations will appear here.
            </p>
          )}
        </div>

        <div className="border-t border-gray-200 pt-4">
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-gray-600 transition hover:bg-gray-100"
          >
            <Settings size={18} />
            Settings
          </button>

          <div className="mt-3 flex items-center gap-3 rounded-xl bg-white p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-900 text-sm font-semibold text-white">
              U
            </div>

            <div className="min-w-0">
              <p className="text-sm font-medium">
                Your account
              </p>

              <p className="text-xs text-gray-400">
                Starter workspace
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <>
          <button
            className="fixed inset-0 z-40 bg-black/30 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          />

          <aside className="fixed inset-y-0 left-0 z-50 flex w-[285px] flex-col bg-[#f8f9fb] p-4 shadow-xl md:hidden">
            <div className="mb-8 flex items-center justify-between px-2">
              <span className="font-semibold">
                FullstackIntelligence
              </span>

              <button
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
              >
                <X size={20} />
              </button>
            </div>

            <button
              onClick={startNewChat}
              disabled={loadingConversation}
              className="flex items-center gap-3 rounded-xl bg-[#17191f] px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
            >
              <Plus size={18} />
              New conversation
            </button>

            <button
              onClick={() => {
                setSettingsOpen(true);
                setSidebarOpen(false);
              }}
              className="mt-3 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-100"
            >
              <Settings size={18} />
              AI Settings
            </button>

            <p className="mt-8 px-2 text-xs text-gray-400">
              Recent conversations
            </p>

            <div className="mt-3 flex-1 space-y-1 overflow-y-auto">
              {conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  onClick={() => openConversation(conversation)}
                  disabled={loadingConversation}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${
                    conversationId === conversation.id
                      ? "bg-white shadow-sm"
                      : "hover:bg-gray-100"
                  }`}
                >
                  <MessageSquare
                    size={16}
                    className="shrink-0 text-gray-400"
                  />

                  <span className="truncate">
                    {conversation.title || "New conversation"}
                  </span>
                </button>
              ))}

              {conversations.length === 0 && (
                <p className="mt-4 px-2 text-xs text-gray-400">
                  Your conversations will appear here.
                </p>
              )}
            </div>
          </aside>
        </>
      )}

      {/* Main chat area */}
      <section className="flex min-w-0 flex-1 flex-col">

        {/* Top bar */}
        <header className="flex h-[68px] shrink-0 items-center justify-between border-b border-gray-100 px-4 md:px-7">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/")}
              className="rounded-lg p-2 transition hover:bg-gray-100"
              aria-label="Back to dashboard"
              title="Back to dashboard"
            >
              <ArrowLeft size={20} />
            </button>

            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 transition hover:bg-gray-100 md:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <h1 className="max-w-[190px] truncate text-sm font-semibold">
                {conversationTitle}
              </h1>

              <p className="text-xs text-gray-400">
                FullstackIntelligence assistant
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-full border border-gray-200 px-3 py-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                modelStatus === "ready"
                  ? "bg-green-500"
                  : modelStatus === "error"
                    ? "bg-red-500"
                    : modelStatus === "loading"
                      ? "bg-amber-400"
                      : "bg-gray-400"
              }`}
            />

            <span className="text-xs text-gray-500">
              {modelStatus === "ready"
                ? (aiProvider === "local" ? (aiProvider === "local" ? "Local AI ready" : `${aiProvider} ready`) : `${aiProvider} ready`)
                : modelStatus === "loading"
                  ? "Loading AI"
                  : modelStatus === "error"
                    ? "AI error"
                    : (aiProvider === "local" ? "Local AI" : aiProvider)}
            </span>
          </div>
        </header>

        {/* Model loading progress */}
        {modelStatus === "loading" && (
          <div className="border-b border-gray-100 bg-gray-50 px-5 py-3">
            <div className="mx-auto max-w-3xl">
              <div className="mb-2 flex items-center justify-between text-xs text-gray-500">
                <span>
                  {progressText || "Preparing InfraIntelligence..."}
                </span>

                <span>{modelProgress}%</span>
              </div>

              <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full rounded-full bg-gray-900 transition-all duration-300"
                  style={{ width: `${modelProgress}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Conversation */}
        <div className="flex flex-1 flex-col overflow-y-auto">
          {loadingConversation ? (
            <div className="flex flex-1 items-center justify-center gap-2 text-sm text-gray-400">
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
              Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-5 pb-8">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#17191f] text-white shadow-lg">
                <Image
  src="/AI.jpg"
  alt="AI Assistant"
  width={56}
  height={56}
  className="h-14 w-14 rounded-2xl object-cover"
/>
              </div>

              <h2 className="text-center text-2xl font-semibold tracking-tight md:text-3xl">
                What would you like to know?
              </h2>

              <p className="mt-3 max-w-md text-center text-sm leading-6 text-gray-500">
                
                Ask questions about your APIs, infrastructure,
                database operations and application activity.
              </p>

              <div className="mt-10 grid w-full max-w-[650px] gap-3 sm:grid-cols-2">
                {suggestions.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.title}
                      onClick={() => sendMessage(item.description)}
                      disabled={loadingConversation}
                      className="group rounded-2xl border border-gray-200 bg-white p-4 text-left transition hover:border-gray-300 hover:shadow-md disabled:opacity-50"
                    >
                      <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition group-hover:bg-gray-900 group-hover:text-white">
                        <Icon size={18} />
                      </div>

                      <h3 className="text-sm font-semibold">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        {item.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-7 px-5 py-8 md:px-8">
              {messages.map((item, index) => (
                <div
                  key={`${index}-${item.role}`}
                  className={`flex flex-col gap-2 ${
                    item.role === "user"
                      ? "items-end"
                      : "items-start"
                  }`}
                >
                  {item.role === "user" ? (
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[#f1f2f4] px-5 py-3.5 text-sm leading-6">
                      {item.content}
                    </div>
                  ) : (
                    <div className="flex max-w-full items-start gap-3">
  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl">
    <Image
      src="/AI.jpg"
      alt="AI Assistant"
      width={36}
      height={36}
      className="h-9 w-9 rounded-xl object-cover"
    />
  </div>

  <div className="min-w-0 flex-1 pt-1">
    {item.content ? (
      <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700">
        {item.content}
      </p>
                        ) : (
                          <div className="flex items-center gap-2 text-sm text-gray-400">
                            <LoaderCircle
                              size={16}
                              className="animate-spin"
                            />

                            {modelStatus === "loading"
                              ? "Loading model..."
                              : "Thinking..."}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {error && (
                <div className="ml-12 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700">
                  <p className="font-medium">Chat error</p>
                  <p className="mt-1 break-words">{error}</p>
                  <p className="mt-1">
                    You can try sending your message again.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Message composer */}
        <div className="shrink-0 px-4 pb-5 pt-3 md:px-8 md:pb-7">
          <div className="mx-auto max-w-3xl">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage();
              }}
              className="flex items-end gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm transition focus-within:border-gray-400 focus-within:shadow-md"
            >
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey
                  ) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask anything about your infrastructure..."
                rows={1}
                className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-gray-400"
              />

              <button
  type="button"
  onClick={() => sendMessage()}
  disabled={
    !message.trim() ||
    loadingConversation ||
    isGenerating
  }
  aria-label="Send message"
>
                {isGenerating ? (
                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />
                ) : (
                  <ArrowUp size={20} />
                )}
              </button>
            </form>

            <p className="mt-3 text-center text-[11px] text-gray-400">
              {aiProvider === "local" ? "Responses are generated locally." : "Responses are generated by your selected AI provider."} Verify important information.
            </p>
          </div>
        </div>
      </section>

      {/* AI Provider Settings */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSettingsOpen(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  AI Settings
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Choose the model that powers your assistant.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close AI settings"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  AI Provider
                </label>

                <select
                  value={aiProvider}
                  onChange={(event) => {
                    setAIProvider(event.target.value);
                    setAIApiKey("");
                    setAIPassphrase("");
                    setKeyVaultStatus("");
                    setAIModel("");
                    setAIBaseUrl("");
                    setError("");
                  }}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-gray-500"
                >
                  <option value="local">Local Qwen (WebGPU)</option>
                  <option value="openrouter">OpenRouter</option>
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="groq">Groq</option>
                  <option value="together">Together AI</option>
                  <option value="deepseek">DeepSeek</option>
                  <option value="mistral">Mistral</option>
                  <option value="cerebras">Cerebras</option>
                  <option value="compatible">Custom OpenAI-compatible API</option>
                </select>
              </div>

              {aiProvider !== "local" && (
                <>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      API Key
                    </label>

                    <input
                      type="password"
                      autoComplete="off"
                      value={aiApiKey}
                      onChange={(event) => setAIApiKey(event.target.value)}
                      placeholder="Enter your API key"
                      className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-gray-500"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="block text-sm font-medium text-gray-700">
                      Encryption passphrase
                    </label>
                    <input
                      type="password"
                      autoComplete="off"
                      value={aiPassphrase}
                      onChange={(event) => setAIPassphrase(event.target.value)}
                      placeholder="Create or enter passphrase"
                      className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-gray-500"
                    />
                    <p className="text-xs text-gray-500">
                      Use at least 10 characters. You will need this to unlock your saved key.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={keyVaultBusy || !aiApiKey.trim() || aiPassphrase.length < 10}
                        onClick={async () => {
                          setKeyVaultBusy(true);
                          try {
                            await saveEncryptedApiKey(aiProvider, aiApiKey, aiPassphrase);
                            setSavedKeyAvailable(true);
                            setKeyVaultStatus("Encrypted key saved in this browser.");
                          } catch (err) {
                            setKeyVaultStatus(err?.message || "Could not save key.");
                          } finally {
                            setKeyVaultBusy(false);
                          }
                        }}
                        className="rounded-xl bg-gray-900 px-3 py-2 text-xs text-white disabled:opacity-50"
                      >
                        Save encrypted key
                      </button>
                      <button
                        type="button"
                        disabled={keyVaultBusy || !savedKeyAvailable || aiPassphrase.length < 10}
                        onClick={async () => {
                          setKeyVaultBusy(true);
                          try {
                            const key = await unlockEncryptedApiKey(aiProvider, aiPassphrase);
                            setAIApiKey(key);
                            setKeyVaultStatus("Key unlocked for this session.");
                          } catch (err) {
                            setKeyVaultStatus(err?.message || "Could not unlock key.");
                          } finally {
                            setKeyVaultBusy(false);
                          }
                        }}
                        className="rounded-xl border border-gray-200 px-3 py-2 text-xs disabled:opacity-50"
                      >
                        Unlock saved key
                      </button>
                      <button
                        type="button"
                        disabled={keyVaultBusy || !savedKeyAvailable}
                        onClick={async () => {
                          setKeyVaultBusy(true);
                          try {
                            await deleteEncryptedApiKey(aiProvider);
                            setSavedKeyAvailable(false);
                            setAIApiKey("");
                            setKeyVaultStatus("Saved key deleted.");
                          } catch (err) {
                            setKeyVaultStatus(err?.message || "Could not delete key.");
                          } finally {
                            setKeyVaultBusy(false);
                          }
                        }}
                        className="rounded-xl border border-red-200 px-3 py-2 text-xs text-red-600 disabled:opacity-50"
                      >
                        Delete saved key
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAIApiKey("");
                          setAIPassphrase("");
                          setKeyVaultStatus("Key locked for this session.");
                        }}
                        className="rounded-xl border border-gray-200 px-3 py-2 text-xs"
                      >
                        Lock
                      </button>
                    </div>
                    {keyVaultStatus && (
                      <p className="text-xs text-gray-600" role="status">
                        {keyVaultStatus}
                      </p>
                    )}
                  </div>


                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Model ID
                    </label>

                    <input
                      type="text"
                      value={aiModel}
                      onChange={(event) => setAIModel(event.target.value)}
                      placeholder="Enter the exact model ID"
                      className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-gray-500"
                    />
                  </div>

                  {aiProvider === "compatible" && (
                    <div>
                      <label className="mb-2 block text-sm font-medium text-gray-700">
                        API Base URL
                      </label>

                      <input
                        type="url"
                        value={aiBaseUrl}
                        onChange={(event) => setAIBaseUrl(event.target.value)}
                        placeholder="https://your-provider.com/v1"
                        className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-gray-500"
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {connectionStatus && (
              <p className="mt-3 text-sm text-gray-600" role="status">
                {connectionStatus}
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                disabled={testingConnection}
                onClick={async () => {
                  setTestingConnection(true);
                  setConnectionStatus("Testing connection...");
                  try {
                    const result = await testAIConnection({
                      provider: aiProvider,
                      apiKey: aiApiKey,
                      model: aiModel,
                      baseUrl: aiBaseUrl,
                    });
                    setConnectionStatus(result);
                  } catch (err) {
                    setConnectionStatus(
                      err?.message || "Connection test failed."
                    );
                  } finally {
                    setTestingConnection(false);
                  }
                }}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                {testingConnection ? "Testing..." : "Test connection"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setConnectionStatus("");
                  setSettingsOpen(false);
                }}
                className="rounded-xl px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setConnectionStatus("");
                  setSettingsOpen(false);
                }}
                className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
              >
                Save settings
              </button>
            </div>

            <p className="mt-4 text-xs leading-5 text-gray-400">
              Your API key is encrypted in this browser and can be unlocked with your passphrase.
              The unlocked key is cleared when the page is refreshed.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}