import { z } from "zod";
import { logger } from "../logger.js";
import { getScript } from "../sim/scripts.js";

export const COMMENTARY_BATCH_SIZE = 25;
export const COMMENTARY_MAX_CHARS = 160;
const BASE_BACKOFF_MS = 30_000;
const MAX_BACKOFF_MS = 10 * 60_000;

const batchSchema = z.object({
  lines: z.array(
    z.object({
      deliveryIndex: z.number().int().min(0),
      text: z.string()
    })
  )
});

const BATCH_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    lines: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          deliveryIndex: { type: "INTEGER" },
          text: { type: "STRING" }
        },
        required: ["deliveryIndex", "text"]
      }
    }
  },
  required: ["lines"]
};

const COMMENTARY_SYSTEM_PROMPT = [
  "You are a concise T20 cricket ball-by-ball commentator.",
  "Write exactly one vivid, natural commentary line for each delivery in the input JSON array.",
  "Each line MUST be 160 characters or fewer.",
  "Use ONLY numbers that explicitly appear in that delivery's JSON object. Do NOT invent scores, partnerships, speeds, distances, or records.",
  'Respond ONLY with strict JSON: {"lines":[{"deliveryIndex":number,"text":string}]}.'
].join(" ");

function buildAllowedNumbers(ball) {
  const allowed = new Set([
    String(ball.runsBat),
    String(ball.runsExtra),
    String(ball.totalRuns),
    String(ball.over),
    String(Math.max(0, ball.over - 1)),
    String(ball.ballInOver),
    String(ball.innings),
    `${Math.max(0, ball.over - 1)}.${ball.ballInOver}`
  ]);
  return allowed;
}

// Validates length <= 160 and that every number in `text` exists in `ball`'s data.
export function validateCommentaryLine(text, ball) {
  if (typeof text !== "string") return { ok: false, reason: "not_string" };
  const cleaned = text.trim().replace(/\s+/g, " ");
  if (!cleaned) return { ok: false, reason: "empty" };
  if (cleaned.length > COMMENTARY_MAX_CHARS) return { ok: false, reason: "too_long" };

  const allowed = buildAllowedNumbers(ball);
  const foundNumbers = cleaned.match(/\d+(?:\.\d+)?/g) || [];
  for (const num of foundNumbers) {
    if (!allowed.has(num)) {
      return { ok: false, reason: `invented_number:${num}` };
    }
  }

  return { ok: true, text: cleaned };
}

function cacheKey(scriptIndex, innings, deliveryIndex) {
  return `${scriptIndex}:${innings}:${deliveryIndex}`;
}

export function createCommentaryWorker({
  pool,
  llmProvider = null,
  onCommentary = null,
  batchSize = COMMENTARY_BATCH_SIZE,
  timeoutMs = 15_000,
  now = () => Date.now()
}) {
  const memoryCache = new Map();
  const loadedInnings = new Set();
  let inFlight = false;
  let backoffUntil = 0;
  let backoffMs = BASE_BACKOFF_MS;

  function getCachedLine(scriptIndex, innings, deliveryIndex) {
    return memoryCache.get(cacheKey(scriptIndex, innings, deliveryIndex)) || null;
  }

  async function loadInningsCache(scriptIndex, innings) {
    const key = `${scriptIndex}:${innings}`;
    if (loadedInnings.has(key)) return;
    const [rows] = await pool.execute(
      `SELECT delivery_index, text
       FROM commentary_cache
       WHERE script_index = ? AND innings = ?`,
      [scriptIndex, innings]
    );
    for (const row of rows) {
      memoryCache.set(cacheKey(scriptIndex, innings, Number(row.delivery_index)), row.text);
    }
    loadedInnings.add(key);
  }

  async function generateBatch({ matchId = "demo", scriptIndex, innings, startIndex, cycle }) {
    if (!llmProvider) return 0;
    if (now() < backoffUntil) return 0;

    await loadInningsCache(scriptIndex, innings);

    const script = getScript(scriptIndex);
    const deliveries = script.innings[innings];
    if (!deliveries || startIndex >= deliveries.length) return 0;

    const end = Math.min(deliveries.length, startIndex + batchSize);
    const missing = [];
    for (let i = startIndex; i < end; i += 1) {
      if (!memoryCache.has(cacheKey(scriptIndex, innings, i))) {
        missing.push(deliveries[i]);
      }
    }
    if (missing.length === 0) return 0;

    const payload = missing.map((b) => ({
      deliveryIndex: b.deliveryIndex,
      over: b.over,
      ballInOver: b.ballInOver,
      batsman: b.batsman,
      bowler: b.bowler,
      runsBat: b.runsBat,
      runsExtra: b.runsExtra,
      extraType: b.extraType,
      totalRuns: b.totalRuns,
      isWicket: b.isWicket,
      wicketType: b.wicketType,
      dismissedBatsman: b.dismissedBatsman
    }));

    try {
      const raw = await llmProvider.generateJson({
        systemPrompt: COMMENTARY_SYSTEM_PROMPT,
        userText: JSON.stringify({ deliveries: payload }),
        responseSchema: BATCH_RESPONSE_SCHEMA,
        timeoutMs
      });

      const parsed = batchSchema.safeParse(raw);
      if (!parsed.success) {
        logger.warn("Batch commentary returned invalid JSON shape");
        return 0;
      }

      // Reset backoff after a successful call.
      backoffMs = BASE_BACKOFF_MS;
      backoffUntil = 0;

      const byIndex = new Map(missing.map((b) => [b.deliveryIndex, b]));
      let savedCount = 0;

      for (const item of parsed.data.lines) {
        const ball = byIndex.get(item.deliveryIndex);
        if (!ball) continue;

        const checked = validateCommentaryLine(item.text, ball);
        if (!checked.ok) {
          logger.warn("Rejected AI commentary line", {
            deliveryIndex: item.deliveryIndex,
            reason: checked.reason
          });
          continue;
        }

        await pool.execute(
          `INSERT IGNORE INTO commentary_cache (script_index, innings, delivery_index, text)
           VALUES (?, ?, ?, ?)`,
          [scriptIndex, innings, item.deliveryIndex, checked.text]
        );
        memoryCache.set(cacheKey(scriptIndex, innings, item.deliveryIndex), checked.text);
        savedCount += 1;

        // If this ball was already bowled with a template, upgrade it live over WS.
        if (cycle !== undefined) {
          const [ballRows] = await pool.execute(
            `SELECT seq, commentary_source
             FROM balls
             WHERE match_id = ? AND cycle = ? AND innings = ? AND delivery_index = ?
             LIMIT 1`,
            [matchId, cycle, innings, item.deliveryIndex]
          );
          if (ballRows[0] && ballRows[0].commentary_source !== "ai") {
            const seq = Number(ballRows[0].seq);
            await pool.execute(
              `UPDATE balls
               SET commentary = ?, commentary_source = 'ai'
               WHERE match_id = ? AND seq = ?`,
              [checked.text, matchId, seq]
            );
            if (onCommentary) {
              onCommentary(matchId, {
                type: "commentary",
                matchId,
                seq,
                text: checked.text
              });
            }
          }
        }
      }

      return savedCount;
    } catch (err) {
      const status = err?.status;
      if (status === 429 || err?.code === "RATE_LIMITED") {
        backoffUntil = now() + backoffMs;
        logger.warn("Commentary worker rate-limited; backing off", {
          backoffMs,
          provider: llmProvider.name
        });
        backoffMs = Math.min(MAX_BACKOFF_MS, backoffMs * 2);
      } else {
        logger.warn("Batch commentary generation failed", {
          error: err instanceof Error ? err.message : String(err)
        });
      }
      return 0;
    }
  }

  // Non-blocking background trigger called after ticks; never awaited on the broadcast path.
  function ensureUpcoming(match) {
    if (!llmProvider || !match || inFlight || now() < backoffUntil) return;
    inFlight = true;
    generateBatch({
      matchId: match.id,
      scriptIndex: match.scriptIndex,
      innings: match.innings,
      startIndex: match.deliveryIndex,
      cycle: match.cycle
    }).finally(() => {
      inFlight = false;
    });
  }

  return {
    getCachedLine,
    loadInningsCache,
    generateBatch,
    ensureUpcoming,
    getBackoffUntil: () => backoffUntil
  };
}
