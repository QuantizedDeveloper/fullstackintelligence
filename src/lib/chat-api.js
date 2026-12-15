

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


function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function querySEO(user, dateRange = {}) {
  const status = await apiRequest(
    user,
    "/api/v1/seo/google/status",
    { cache: "no-store" }
  );

  if (!status.connected) {
    return {
      connected: false,
      reason: "Google Search Console is not connected.",
    };
  }

  if (!status.site_url) {
    return {
      connected: true,
      site_selected: false,
      reason: "No Search Console website has been selected.",
    };
  }

  const end = new Date();
  end.setDate(end.getDate() - 1);

  const start = new Date(end);
  start.setDate(start.getDate() - 27);

  const start_date =
    dateRange.start_date || formatLocalDate(start);

  const end_date =
    dateRange.end_date || formatLocalDate(end);

  const params = new URLSearchParams({
    site_url: status.site_url,
    start_date,
    end_date,
  });

  const analytics = await apiRequest(
    user,
    `/api/v1/seo/google/analytics?${params.toString()}`,
    { cache: "no-store" }
  );

  return {
    connected: true,
    site_selected: true,
    site_url: status.site_url,
    start_date,
    end_date,
    analytics,
  };
}
