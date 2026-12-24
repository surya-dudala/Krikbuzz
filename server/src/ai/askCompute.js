import { computeScorecard } from "../matches/scorecard.js";
import { TEAMS } from "../sim/teams.js";

export const ALLOWED_INTENTS = [
  "score",
  "top_scorer",
  "player_runs",
  "top_wicket_taker",
  "bowler_figures",
  "run_rate",
  "required_rate",
  "target",
  "last_over",
  "fours_sixes",
  "recent_wickets",
  "unsupported"
];

const ALL_PLAYERS = [...TEAMS["Coastal Royals"], ...TEAMS["Deccan Strikers"]];

export const UNSUPPORTED_REPLY =
  "I can only answer factual questions about the current match: score, top scorer, player runs, top wicket-taker, bowler figures, run rate, required rate, target, last over, fours/sixes, and recent wickets.";

function findPlayerInText(text) {
  const lower = text.toLowerCase();
  // Exact full-name match first.
  for (const player of ALL_PLAYERS) {
    if (lower.includes(player.toLowerCase())) return player;
  }
  // Then unique last-name or first-name match.
  const words = lower.replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3);
  for (const word of words) {
    const matches = ALL_PLAYERS.filter((p) =>
      p.toLowerCase().split(" ").some((part) => part === word)
    );
    if (matches.length === 1) return matches[0];
  }
  return undefined;
}

// Deterministic keyword router used when both LLM providers are unavailable or return invalid JSON.
export function routeQuestionByKeyword(question) {
  const q = question.toLowerCase();

  // Out-of-scope: predictions, opinions, trivia, weather.
  if (
    /\b(who will win|will win|predict|prediction|chance|better|best ever|goat|opinion|should|weather|rain|pitch|toss|tomorrow|yesterday)\b/.test(q)
  ) {
    return { intent: "unsupported" };
  }

  const innings = /\b(1st|first|innings 1)\b/.test(q)
    ? 1
    : /\b(2nd|second|innings 2)\b/.test(q)
      ? 2
      : undefined;
  const player = findPlayerInText(q);

  if (/\b(required rate|rrr|required run rate|need|chase)\b/.test(q)) {
    return { intent: "required_rate", innings };
  }
  if (/\btarget\b/.test(q)) {
    return { intent: "target" };
  }
  if (/\b(last over|previous over|recent over)s?\b/.test(q)) {
    return { intent: "last_over", innings };
  }
  if (/\b(recent wicket|last wicket|wickets fall|fall of wicket|fow)\w*/.test(q)) {
    return { intent: "recent_wickets", innings };
  }
  if (/\b(four|six|boundar|4s|6s|sixes|fours)\w*/.test(q)) {
    return { intent: "fours_sixes", innings };
  }
  if (/\b(top wicket|most wicket|leading wicket|best bowler|purple cap)\w*/.test(q)) {
    return { intent: "top_wicket_taker", innings };
  }
  if (/\b(top scor|most run|highest run|leading run|orange cap|highest scor)\w*/.test(q)) {
    return { intent: "top_scorer", innings };
  }
  if (/\b(run rate|crr|scoring rate)\b/.test(q)) {
    return { intent: "run_rate", innings };
  }
  if (player && /\b(bowl|figure|wicket|economy|econ|conced|overs)\b/.test(q)) {
    return { intent: "bowler_figures", player, innings };
  }
  if (player) {
    return { intent: "player_runs", player, innings };
  }
  if (/\b(score|status|how many runs|summary|match update)\b/.test(q)) {
    return { intent: "score", innings };
  }

  return { intent: "unsupported" };
}

function matchPlayer(list, queryName) {
  if (!queryName) return null;
  const target = queryName.toLowerCase().trim();
  return (
    list.find((p) => p.name.toLowerCase() === target) ||
    list.find((p) => p.name.toLowerCase().includes(target)) ||
    null
  );
}

// Pure function: computes every single number from stored balls via computeScorecard
// and formats the answer using deterministic templates.
export function computeAskAnswer(intentObj, balls) {
  if (!intentObj || intentObj.intent === "unsupported") {
    return UNSUPPORTED_REPLY;
  }

  if (!balls || balls.length === 0) {
    return "No deliveries have been bowled in the current cycle yet.";
  }

  const sc = computeScorecard(balls);
  const innNum = intentObj.innings ?? sc.currentInnings;
  const inn = sc.innings[innNum];

  switch (intentObj.intent) {
    case "score": {
      if (inn.legalBalls === 0 && inn.runs === 0) {
        return `Innings ${innNum} has not started yet.`;
      }
      const base = `${inn.battingTeam} are ${inn.runs}/${inn.wickets} in ${inn.overs} overs (CRR ${inn.runRate.toFixed(2)}).`;
      if (innNum === 2 && sc.target !== null && sc.requiredRuns > 0) {
        return `${base} Target is ${sc.target}; they need ${sc.requiredRuns} runs off ${sc.remainingBalls} balls.`;
      }
      if (sc.result) {
        return `${base} ${sc.result}.`;
      }
      return base;
    }

    case "top_scorer": {
      if (inn.batters.length === 0) return `No batting data in innings ${innNum} yet.`;
      const top = [...inn.batters].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0];
      return `Top scorer for ${inn.battingTeam} in innings ${innNum} is ${top.name} with ${top.runs} runs off ${top.balls} balls (${top.fours} fours, ${top.sixes} sixes).`;
    }

    case "player_runs": {
      const pool = [
        ...sc.innings[innNum].batters,
        ...sc.innings[innNum === 1 ? 2 : 1].batters
      ];
      const batter = matchPlayer(pool, intentObj.player);
      if (!batter) {
        return intentObj.player
          ? `${intentObj.player} has not batted in the current cycle yet.`
          : "Please mention a player name to check their runs.";
      }
      return `${batter.name} has scored ${batter.runs} runs off ${batter.balls} balls (${batter.fours} fours, ${batter.sixes} sixes, SR ${batter.strikeRate.toFixed(1)}, ${batter.dismissal}).`;
    }

    case "top_wicket_taker": {
      if (inn.bowlers.length === 0) return `No bowling data in innings ${innNum} yet.`;
      const top = [...inn.bowlers].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0];
      return `Top wicket-taker in innings ${innNum} is ${top.name} with ${top.wickets}/${top.runs} in ${top.overs} overs (economy ${top.economy.toFixed(2)}).`;
    }

    case "bowler_figures": {
      const pool = [
        ...sc.innings[innNum].bowlers,
        ...sc.innings[innNum === 1 ? 2 : 1].bowlers
      ];
      const bowler = matchPlayer(pool, intentObj.player);
      if (!bowler) {
        return intentObj.player
          ? `${intentObj.player} has not bowled in the current cycle yet.`
          : "Please mention a bowler name to check their figures.";
      }
      return `${bowler.name} has bowling figures of ${bowler.wickets}/${bowler.runs} in ${bowler.overs} overs (economy ${bowler.economy.toFixed(2)}, ${bowler.wides} wides, ${bowler.noballs} no-balls).`;
    }

    case "run_rate":
      return `Current run rate for ${inn.battingTeam} in innings ${innNum} is ${inn.runRate.toFixed(2)} (${inn.runs} runs in ${inn.overs} overs).`;

    case "required_rate":
      if (sc.currentInnings !== 2 || sc.target === null) {
        return "Required run rate applies in the second innings once a target is set.";
      }
      if (sc.requiredRuns === 0) {
        return `Target of ${sc.target} has been reached. ${sc.result || ""}`.trim();
      }
      return `Required run rate is ${sc.requiredRate.toFixed(2)} (${sc.requiredRuns} runs needed from ${sc.remainingBalls} balls).`;

    case "target":
      if (sc.target === null) return "No target has been set yet.";
      if (sc.currentInnings === 1) {
        return `Innings 1 is in progress (${sc.innings[1].runs}/${sc.innings[1].wickets}). Projected target is not final yet.`;
      }
      return `Target for ${sc.innings[2].battingTeam} is ${sc.target} runs.`;

    case "last_over": {
      const innBalls = balls.filter((b) => b.innings === innNum);
      if (innBalls.length === 0) return `No overs bowled in innings ${innNum} yet.`;
      const lastOverNum = innBalls[innBalls.length - 1].over;
      const overBalls = innBalls.filter((b) => b.over === lastOverNum);
      const runs = overBalls.reduce((sum, b) => sum + b.totalRuns, 0);
      const wkts = overBalls.filter((b) => b.isWicket).length;
      const summary = overBalls
        .map((b) => (b.isWicket ? "W" : b.extraType === "wide" ? "WD" : b.extraType === "noball" ? "NB" : String(b.totalRuns)))
        .join(" ");
      return `Over ${lastOverNum} (${overBalls[0].bowler}): ${runs} runs, ${wkts} wicket${wkts === 1 ? "" : "s"} [${summary}].`;
    }

    case "fours_sixes": {
      const fours = inn.batters.reduce((sum, b) => sum + b.fours, 0);
      const sixes = inn.batters.reduce((sum, b) => sum + b.sixes, 0);
      return `${inn.battingTeam} have hit ${fours} four${fours === 1 ? "" : "s"} and ${sixes} six${sixes === 1 ? "" : "es"} in innings ${innNum}.`;
    }

    case "recent_wickets": {
      if (inn.fallOfWickets.length === 0) {
        return `No wickets have fallen in innings ${innNum} yet.`;
      }
      const recent = inn.fallOfWickets
        .slice(-3)
        .map((f) => `${f.batter} at ${f.runs}/${f.wicket} (${f.overs})`)
        .join(", ");
      return `Recent wickets in innings ${innNum}: ${recent}.`;
    }

    default:
      return UNSUPPORTED_REPLY;
  }
}
