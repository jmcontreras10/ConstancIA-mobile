import { z } from 'zod';

/** Where the server is. Without it, the app works only on the phone. */
const baseUrl = () => process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');

export const hasServer = () => Boolean(baseUrl());

const errorSchema = z.object({ error: z.object({ code: z.string() }) });

/**
 * Why a request failed. `code` is one of the contract, or `offline` when there was no answer.
 * The screens choose their text by it.
 */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status?: number,
  ) {
    super(code);
  }
}

type Options<T> = {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  token?: string;
  headers?: Record<string, string>;
  /** Checks the answer. Left out when there is nothing to read. */
  schema?: z.ZodType<T>;
  timeoutMs?: number;
};

/** The only code that talks to the server. Null means there was no content or nothing new. */
export async function request<T = null>(
  path: string,
  { method = 'GET', body, token, headers, schema, timeoutMs = 15000 }: Options<T> = {},
): Promise<T | null> {
  const url = baseUrl();
  if (!url) throw new ApiError('offline');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  let content: unknown;
  try {
    response = await fetch(`${url}/v1${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    content = text ? parse(text) : null;
  } catch {
    throw new ApiError('offline');
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 304) return null;
  if (!response.ok) {
    const known = errorSchema.safeParse(content);
    throw new ApiError(known.success ? known.data.error.code : 'server_error', response.status);
  }
  if (!schema || response.status === 204) return null;

  const valid = schema.safeParse(content);
  if (!valid.success) throw new ApiError('server_error', response.status);
  return valid.data;
}

/** Something between the phone and the server can answer with a page instead of JSON. */
function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
