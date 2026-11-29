import { randomUUID } from "node:crypto";

const baseUrl = "https://api.infrai.cc";
const apiKey = process.env.INFRAI_API_KEY;

type Envelope<T> = {
  ok: boolean;
  data?: T;
  error?: { code?: string; message?: string; hint?: string };
  metadata?: Record<string, unknown>;
};

export class InfraiEmailError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function request<T>(path: string, method: "POST" | "GET", body?: unknown, query?: string): Promise<T> {
  if (!apiKey) throw new Error("INFRAI_API_KEY is required");
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`${baseUrl}${path}${query ?? ""}`, {
      method,
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    const envelope = (await response.json()) as Envelope<T>;
    if (envelope.ok) return envelope.data as T;
    if (response.status === 429 && attempt < 2) {
      const retryAfter = Number(response.headers.get("retry-after") ?? "1");
      await new Promise((resolve) => setTimeout(resolve, Math.max(1, retryAfter) * 1000 * (attempt + 1)));
      continue;
    }
    throw new InfraiEmailError(envelope.error?.code ?? "REQUEST_REJECTED", envelope.error?.message ?? envelope.error?.hint ?? "Email request rejected", response.status);
  }
  throw new Error("Email request could not be completed");
}

export const infrai = {
  email: {
    send: (payload: { to: string; subject: string; html: string }, key: string) => request<{ message_id: string }>("/v1/email/send", "POST", { ...payload, idempotency_key: key }, undefined),
    event: {
      list: (messageId: string) => request<unknown[]>("/v1/email/event/list", "GET", undefined, `?message_id=${encodeURIComponent(messageId)}`)
    }
  }
};

export function requestKey(): string {
  return randomUUID();
}
