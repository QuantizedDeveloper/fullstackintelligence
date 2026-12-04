

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

async function apiRequest(user, endpoint, options = {}) {
  if (!user) {
    throw new Error("You must be logged in.");
  }

  if (!API_BASE_URL) {
    throw new Error("API base URL is not configured.");
  }

  const idToken = await user.getIdToken();

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
        ...options.headers,
      },
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.detail || data.message || "API request failed."
    );
  }

  return data;
}

async function chatRequest(user, endpoint, options = {}) {
  return apiRequest(
    user,
    `/api/v1/chat${endpoint}`,
    options
  );
}

export async function queryTelemetry(user, query) {
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    throw new Error("Invalid telemetry query.");
  }

  return apiRequest(
    user,
    "/api/v1/telemetry/query",
    {
      method: "POST",
      body: JSON.stringify(query),
    }
  );
}

export async function createConversation(user, title = "New conversation") {
  const result = await chatRequest(user, "/conversations", {
    method: "POST",
    body: JSON.stringify({ title }),
  });

  return result.conversation;
}

export async function getConversations(user, limit = 50, cursor = null) {
  const params = new URLSearchParams({ limit: String(limit) });

  if (cursor) {
    params.set("cursor", cursor);
  }

  return chatRequest(user, `/conversations?${params.toString()}`);
}

export async function getConversationMessages(
  user,
  conversationId,
  limit = 50,
  cursor = null
) {
  const params = new URLSearchParams({ limit: String(limit) });

  if (cursor) {
    params.set("cursor", cursor);
  }

  return chatRequest(
    user,
    `/conversations/${encodeURIComponent(conversationId)}/messages?${params.toString()}`
  );
}

export async function saveChatMessage(
  user,
  conversationId,
  role,
  content
) {
  if (!["user", "assistant"].includes(role)) {
    throw new Error("Invalid message role.");
  }

  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Message cannot be empty.");
  }

  const result = await chatRequest(
    user,
    `/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify({
        role,
        content: content.trim(),
      }),
    }
  );

  return result.data.message;
}

export async function renameConversation(
  user,
  conversationId,
  title
) {
  return chatRequest(
    user,
    `/conversations/${encodeURIComponent(conversationId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ title }),
    }
  );
}

export async function deleteConversation(user, conversationId) {
  return chatRequest(
    user,
    `/conversations/${encodeURIComponent(conversationId)}`,
    {
      method: "DELETE",
    }
  );
}