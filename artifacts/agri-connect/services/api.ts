const BASE_URL = (() => {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain) return `https://${domain}`;
  return process.env.EXPO_PUBLIC_API_URL ?? "";
})();

export interface ExpertDTO {
  id: string;
  name: string;
  specialty: string;
  location: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserDTO {
  id: string;
  name: string;
  role: "client" | "expert";
  phone: string;
  specialty?: string;
  location?: string;
}

export interface ConversationDTO {
  id: string;
  clientId: string;
  clientName: string;
  expertId?: string;
  expertName?: string;
  expertSpecialty?: string;
  title: string;
  issue: string;
  status: "open" | "in_progress" | "resolved";
  thumbnailUri?: string;
  lastMessage?: string;
  lastMessageTime?: number;
  lastMessageType?: string;
  unreadCount: number;
  createdAt: number;
  rating?: number | null;
  responseTimeMs?: number | null;
  typingUserId?: string | null;
  typingAt?: number | null;
}

export interface MessageDTO {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: "client" | "expert";
  type: "text" | "image" | "audio" | "video";
  content: string;
  imageUri?: string;
  audioUri?: string;
  audioDuration?: number;
  videoUri?: string;
  isRead: boolean;
  timestamp: number;
}

async function request<T>(path: string, options?: RequestInit & { adminKey?: string; timeoutMs?: number }): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.adminKey ? { "X-Admin-Key": options.adminKey } : {}),
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options?.timeoutMs ?? 10000);
  try {
    const res = await fetch(`${BASE_URL}${path}`, { ...options, headers, signal: controller.signal });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error((body as any).error ?? `HTTP ${res.status}`);
    }
    return res.json() as Promise<T>;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  auth: {
    register: (data: {
      name: string; phone: string; password: string; role: string;
      specialty?: string; location?: string;
    }): Promise<UserDTO> =>
      request("https://Phytoclinic.sbatag605.repl.co/api/auth/register", { method: "POST", body: JSON.stringify(data) }),

    login: (data: { phone: string; password: string }): Promise<UserDTO> =>
      request("https://Phytoclinic.sbatag605.repl.co/api/auth/login", { method: "POST", body: JSON.stringify(data) }),
  },

  experts: {
    list: (): Promise<ExpertDTO[]> => request("https://Phytoclinic.sbatag605.repl.co/api/experts"),
    create: (
      data: { name: string; specialty: string; location: string; phone?: string; password?: string },
      adminKey: string
    ): Promise<ExpertDTO> =>
      request("https://Phytoclinic.sbatag605.repl.co/api/experts", { method: "POST", body: JSON.stringify(data), adminKey }),
    update: (id: string, data: Partial<ExpertDTO>, adminKey: string): Promise<ExpertDTO> =>
      request(`/api/experts/${id}`, { method: "PUT", body: JSON.stringify(data), adminKey }),
    delete: (id: string, adminKey: string): Promise<{ success: boolean }> =>
      request(`/api/experts/${id}`, { method: "DELETE", adminKey }),
  },

  conversations: {
    list: (userId: string, role: string): Promise<ConversationDTO[]> =>
      request(`/api/conversations?userId=${encodeURIComponent(userId)}&role=${role}`),
    create: (data: Omit<ConversationDTO, "unreadCount" | "lastMessage" | "lastMessageTime" | "lastMessageType">): Promise<ConversationDTO> =>
      request("https://Phytoclinic.sbatag605.repl.co/api/conversations", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: Partial<ConversationDTO>): Promise<ConversationDTO> =>
      request(`/api/conversations/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    markRead: (id: string): Promise<{ success: boolean }> =>
      request(`/api/conversations/${id}/read`, { method: "PUT" }),
    messages: (conversationId: string): Promise<MessageDTO[]> =>
      request(`/api/conversations/${conversationId}/messages`),
    rate: (id: string, rating: number): Promise<{ ok: boolean }> =>
      request(`/api/conversations/${id}/rating`, { method: "PUT", body: JSON.stringify({ rating }) }),
    setTyping: (id: string, userId: string): Promise<{ ok: boolean }> =>
      request(`/api/conversations/${id}/typing`, { method: "PUT", body: JSON.stringify({ userId }) }),
    delete: (id: string): Promise<{ success: boolean }> =>
      request(`/api/conversations/${id}`, { method: "DELETE" }),
  },

  users: {
    status: (userId: string): Promise<{ lastSeen: number | null; isOnline: boolean }> =>
      request(`/api/users/${userId}/status`),
  },

  messages: {
    send: (data: Omit<MessageDTO, "isRead">): Promise<MessageDTO> =>
      request("https://Phytoclinic.sbatag605.repl.co/api/messages", { method: "POST", body: JSON.stringify(data) }),
  },

  notifications: {
    savePushToken: (userId: string, token: string): Promise<{ success: boolean }> =>
      request("https://Phytoclinic.sbatag605.repl.co/api/auth/push-token", { method: "PUT", body: JSON.stringify({ userId, token }) }),
  },

  heartbeat: (userId: string): Promise<{ ok: boolean }> =>
    request("https://Phytoclinic.sbatag605.repl.co/api/auth/heartbeat", { method: "PUT", body: JSON.stringify({ userId }) }),

  admin: {
    users: {
      list: (adminKey: string): Promise<(UserDTO & { createdAt: number | null })[]> =>
        request("https://Phytoclinic.sbatag605.repl.co/api/admin/users", { adminKey }),
      delete: (id: string, adminKey: string): Promise<{ success: boolean }> =>
        request(`/api/admin/users/${id}`, { method: "DELETE", adminKey }),
    },
    conversations: {
      list: (adminKey: string, status?: "pending"): Promise<ConversationDTO[]> =>
        request(`/api/admin/conversations${status ? `?status=${status}` : ""}`, { adminKey }),
      assign: (
        convId: string,
        data: { expertId: string; expertName: string; expertSpecialty: string },
        adminKey: string
      ): Promise<ConversationDTO> =>
        request(`/api/admin/conversations/${convId}/assign`, {
          method: "PUT",
          body: JSON.stringify(data),
          adminKey,
        }),
    },
    updatePhytoIndex: (adminKey: string): Promise<{ success: boolean; count?: number; updatedAt?: string; error?: string }> =>
      request("https://Phytoclinic.sbatag605.repl.co/api/admin/update-phyto", { method: "POST", adminKey }),
  },
  preliminaryDiagnosis: (data: { description: string; culture: string; region: string; lang: string }): Promise<{
    title: string; category: string; urgency: "high" | "medium" | "low";
    suggestions: string[]; expertSpecialty: string;
  }> => request("https://Phytoclinic.sbatag605.repl.co/api/preliminary-diagnosis", { method: "POST", body: JSON.stringify(data) }),

  diagnoseImage: (data: {
    imageBase64: string;
    mimeType: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
    culture?: string;
    region?: string;
    description?: string;
    lang?: "ar" | "fr";
  }): Promise<{
    diseases: Array<{
      name: string;
      confidence: number;
      description: string;
      recommendations: string[];
    }>;
    summary: string;
    urgency: "high" | "medium" | "low";
    disclaimer: string;
  }> => request("https://Phytoclinic.sbatag605.repl.co/api/diagnose-image", {
    method: "POST",
    body: JSON.stringify(data),
    timeoutMs: 30000,
  }),

  transcribe: (data: { audioBase64: string; mimeType: string; lang?: string }): Promise<{ text: string }> =>
    request("https://Phytoclinic.sbatag605.repl.co/api/transcribe", { method: "POST", body: JSON.stringify(data), timeoutMs: 30000 }),

  aiReply: (data: {
    issue?: string;
    messages: Array<{ role: "client" | "expert"; content: string; type: string }>;
    expertSpecialty?: string;
    lang?: "ar" | "fr";
  }): Promise<{ reply: string }> =>
    request("https://Phytoclinic.sbatag605.repl.co/api/ai-reply", { method: "POST", body: JSON.stringify(data), timeoutMs: 20000 }),
};
