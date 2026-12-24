import { logger } from "../logger.js";

const DEFAULT_FAILURE_THRESHOLD = 3;
const DEFAULT_COOLDOWN_MS = 30_000;

function stripCodeFences(rawText) {
  return rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
}

function makeHttpError(providerName, status) {
  const err = new Error(`${providerName} API HTTP ${status}`);
  err.status = status;
  if (status === 429) err.code = "RATE_LIMITED";
  return err;
}

// Wraps any LlmProvider with a strict timeout and simple circuit breaker.
export function withResilience(
  baseProvider,
  {
    failureThreshold = DEFAULT_FAILURE_THRESHOLD,
    cooldownMs = DEFAULT_COOLDOWN_MS,
    now = () => Date.now()
  } = {}
) {
  let consecutiveFailures = 0;
  let openUntil = 0;

  return {
    name: baseProvider.name,
    isCircuitOpen() {
      return now() < openUntil;
    },
    async generateJson({ systemPrompt, userText, timeoutMs = 2000, responseSchema }) {
      if (now() < openUntil) {
        const err = new Error(`LLM circuit open for ${baseProvider.name}`);
        err.code = "CIRCUIT_OPEN";
        throw err;
      }

      const controller = new AbortController();
      let timeoutId = null;
      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
          controller.abort();
          const err = new Error(`LLM request timed out after ${timeoutMs}ms`);
          err.code = "TIMEOUT";
          reject(err);
        }, timeoutMs);
      });

      try {
        const result = await Promise.race([
          baseProvider.generateJson({
            systemPrompt,
            userText,
            responseSchema,
            signal: controller.signal
          }),
          timeoutPromise
        ]);
        consecutiveFailures = 0;
        openUntil = 0;
        return result;
      } catch (err) {
        consecutiveFailures += 1;
        if (consecutiveFailures >= failureThreshold) {
          openUntil = now() + cooldownMs;
          logger.warn("LLM circuit breaker opened", {
            provider: baseProvider.name,
            failures: consecutiveFailures,
            cooldownMs
          });
        }
        throw err;
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    }
  };
}

export function createGeminiProvider({ apiKey, model = "gemini-3.5-flash-lite" } = {}) {
  if (!apiKey || !apiKey.trim()) return null;

  const trimmedKey = apiKey.trim();
  const baseProvider = {
    name: "gemini",
    async generateJson({ systemPrompt, userText, responseSchema, signal }) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const generationConfig = {
        responseMimeType: "application/json",
        temperature: 0,
        ...(responseSchema ? { responseSchema } : {})
      };
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": trimmedKey
        },
        signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userText }] }],
          generationConfig
        })
      });

      if (!res.ok) {
        throw makeHttpError("Gemini", res.status);
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof rawText !== "string") {
        throw new Error("Gemini returned no text content");
      }
      return JSON.parse(stripCodeFences(rawText));
    }
  };

  return withResilience(baseProvider);
}

export function createGroqProvider({ apiKey, model = "openai/gpt-oss-20b" } = {}) {
  if (!apiKey || !apiKey.trim()) return null;

  const trimmedKey = apiKey.trim();
  const baseProvider = {
    name: "groq",
    async generateJson({ systemPrompt, userText, signal }) {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${trimmedKey}`
        },
        signal,
        body: JSON.stringify({
          model,
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userText }
          ]
        })
      });

      if (!res.ok) {
        throw makeHttpError("Groq", res.status);
      }

      const data = await res.json();
      const rawText = data?.choices?.[0]?.message?.content;
      if (typeof rawText !== "string") {
        throw new Error("Groq returned no text content");
      }
      return JSON.parse(stripCodeFences(rawText));
    }
  };

  return withResilience(baseProvider);
}

// Tries providers in order (e.g. Gemini -> Groq) inside one shared timeout budget.
export function createFallbackProvider(providers) {
  const active = providers.filter(Boolean);
  if (active.length === 0) return null;
  if (active.length === 1) return active[0];

  return {
    name: active.map((p) => p.name).join("->"),
    isCircuitOpen() {
      return active.every((p) => (typeof p.isCircuitOpen === "function" ? p.isCircuitOpen() : false));
    },
    async generateJson({ systemPrompt, userText, timeoutMs = 2000, responseSchema }) {
      const deadline = Date.now() + timeoutMs;
      let lastError = null;

      for (let i = 0; i < active.length; i += 1) {
        const provider = active[i];
        const remaining = deadline - Date.now();
        if (remaining <= 0) break;

        // Reserve time for fallback providers when trying the primary.
        const isLast = i === active.length - 1;
        const attemptTimeout = isLast
          ? remaining
          : Math.max(200, Math.min(remaining, Math.floor(timeoutMs * 0.6)));

        try {
          return await provider.generateJson({
            systemPrompt,
            userText,
            responseSchema,
            timeoutMs: attemptTimeout
          });
        } catch (err) {
          lastError = err;
          logger.warn("LLM provider attempt failed; trying fallback", {
            provider: provider.name,
            remainingMs: Math.max(0, deadline - Date.now()),
            error: err instanceof Error ? err.message : String(err)
          });
        }
      }

      throw lastError || new Error("All LLM providers failed");
    }
  };
}
