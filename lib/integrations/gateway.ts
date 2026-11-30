import "server-only";

const GATEWAY_ORIGIN = "https://api.sprites.dev/v1/gateway/";

type Provider = {
  baseUrlEnv: string;
  keyEnv: string;
  header: (key: string) => Record<string, string>;
};

const providers = {
  llm: {
    baseUrlEnv: "LLM_BASE_URL",
    keyEnv: "OPENAI_API_KEY",
    header: (key) => ({ Authorization: `Bearer ${key}` }),
  },
  gnani: {
    baseUrlEnv: "GNANI_BASE_URL",
    keyEnv: "GNANI_API_KEY",
    header: (key) => ({ "X-API-Key-ID": key }),
  },
  sarvam: {
    baseUrlEnv: "SARVAM_BASE_URL",
    keyEnv: "SARVAM_API_KEY",
    header: (key) => ({ "api-subscription-key": key }),
  },
} satisfies Record<string, Provider>;

export type ProviderName = keyof typeof providers;

export function isConnectorUrl(baseUrl: string) {
  return baseUrl.startsWith(GATEWAY_ORIGIN);
}

export function providerConfigured(name: ProviderName) {
  const provider = providers[name];
  const baseUrl = process.env[provider.baseUrlEnv];
  if (!baseUrl) return false;
  return isConnectorUrl(baseUrl) || Boolean(process.env[provider.keyEnv]);
}

export function viaConnector(name: ProviderName) {
  return isConnectorUrl(process.env[providers[name].baseUrlEnv] ?? "");
}

/**
 * Inside a Sprite the base URL is a Sprites Connector gateway, which injects the
 * credential itself; the key must never be sent from (or stored in) the Sprite.
 */
export async function providerFetch(
  name: ProviderName,
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
) {
  const provider = providers[name];
  const baseUrl = process.env[provider.baseUrlEnv];
  if (!baseUrl) throw new Error(`${provider.baseUrlEnv} is not configured`);

  const headers = new Headers(init.headers);
  if (!isConnectorUrl(baseUrl)) {
    const key = process.env[provider.keyEnv];
    if (!key) throw new Error(`${provider.keyEnv} is not configured`);
    for (const [k, v] of Object.entries(provider.header(key))) headers.set(k, v);
  }

  const timeout = AbortSignal.timeout(init.timeoutMs ?? 30_000);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetch(`${baseUrl.replace(/\/$/, "")}${path}`, { ...init, headers, signal });
}
