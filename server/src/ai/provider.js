import { logger } from "../logger.js";

const DEFAULT_FAILURE_THRESHOLD = 3;
const DEFAULT_COOLDOWN_MS = 30_000;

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
        throw new Error(`Gemini API HTTP ${res.status}`);
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof rawText !== "string") {
        throw new Error("Gemini returned no text content");
      }
      // Strip optional markdown code fences if a model wraps JSON in ```json ... ```.
      const cleaned = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");
      return JSON.parse(cleaned);
    }
  };

  return withResilience(baseProvider);
}
