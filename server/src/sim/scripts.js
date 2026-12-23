import { TEAM_A, TEAM_B, TEAMS, getBowlerForOver } from "./teams.js";
import { formatTemplateCommentary } from "./template.js";

export const SCRIPT_COUNT = 6;
const MAX_OVERS = 20;
const MAX_WICKETS = 10;
const WICKET_TYPES = ["caught", "bowled", "lbw", "caught", "run out"];

// Small seeded PRNG (mulberry32) so scripts are reproducible across restarts.
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickDelivery(rng) {
  const r = rng();
  if (r < 0.28) return { isLegal: true, runsBat: 0, runsExtra: 0, extraType: null, isWicket: false };
  if (r < 0.56) return { isLegal: true, runsBat: 1, runsExtra: 0, extraType: null, isWicket: false };
  if (r < 0.68) return { isLegal: true, runsBat: 2, runsExtra: 0, extraType: null, isWicket: false };
  if (r < 0.70) return { isLegal: true, runsBat: 3, runsExtra: 0, extraType: null, isWicket: false };
  if (r < 0.80) return { isLegal: true, runsBat: 4, runsExtra: 0, extraType: null, isWicket: false };
  if (r < 0.85) return { isLegal: true, runsBat: 6, runsExtra: 0, extraType: null, isWicket: false };
  if (r < 0.89) return { isLegal: false, runsBat: 0, runsExtra: 1, extraType: "wide", isWicket: false };
  if (r < 0.92) {
    const batOnNoBall = rng() < 0.4 ? 1 : rng() < 0.7 ? 4 : 0;
    return { isLegal: false, runsBat: batOnNoBall, runsExtra: 1, extraType: "noball", isWicket: false };
  }
  if (r < 0.94) return { isLegal: true, runsBat: 0, runsExtra: 1, extraType: "bye", isWicket: false };
  if (r < 0.96) return { isLegal: true, runsBat: 0, runsExtra: 1, extraType: "legbye", isWicket: false };
  return {
    isLegal: true,
    runsBat: 0,
    runsExtra: 0,
    extraType: null,
    isWicket: true,
    wicketType: WICKET_TYPES[Math.floor(rng() * WICKET_TYPES.length)]
  };
}

function generateInnings({ rng, battingTeam, bowlingTeam, innings, target }) {
  const squad = TEAMS[battingTeam];
  const deliveries = [];

  let striker = squad[0];
  let nonStriker = squad[1];
  let nextBatterIdx = 2;

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let overLegalBalls = 0;
  let ballInOver = 0;
  let deliveryIndex = 0;

  while (legalBalls < MAX_OVERS * 6 && wickets < MAX_WICKETS) {
    if (target !== null && runs >= target) break;

    const overNum = Math.floor(legalBalls / 6) + 1;
    const bowler = getBowlerForOver(bowlingTeam, overNum);
    ballInOver += 1;

    const event = pickDelivery(rng);
    const totalRuns = event.runsBat + event.runsExtra;
    const dismissedBatsman = event.isWicket ? striker : null;

    const ball = {
      innings,
      over: overNum,
      ballInOver,
      deliveryIndex,
      isLegal: event.isLegal,
      batsman: striker,
      nonStriker,
      bowler,
      battingTeam,
      bowlingTeam,
      runsBat: event.runsBat,
      runsExtra: event.runsExtra,
      extraType: event.extraType,
      totalRuns,
      isWicket: event.isWicket,
      wicketType: event.wicketType || null,
      dismissedBatsman
    };
    ball.commentary = formatTemplateCommentary(ball);
    ball.commentarySource = "template";

    deliveries.push(ball);
    deliveryIndex += 1;
    runs += totalRuns;

    if (event.isWicket) {
      wickets += 1;
      if (nextBatterIdx < squad.length) {
        striker = squad[nextBatterIdx];
        nextBatterIdx += 1;
      }
    } else {
      // Rotate strike on odd runs scored off the bat, byes, or leg byes.
      const swapRuns =
        event.extraType === "bye" || event.extraType === "legbye"
          ? event.runsExtra
          : event.runsBat;
      if (swapRuns % 2 === 1) {
        [striker, nonStriker] = [nonStriker, striker];
      }
    }

    if (event.isLegal) {
      legalBalls += 1;
      overLegalBalls += 1;
      if (overLegalBalls === 6) {
        // End-of-over strike swap.
        [striker, nonStriker] = [nonStriker, striker];
        overLegalBalls = 0;
        ballInOver = 0;
      }
    }
  }

  return { deliveries, totalRuns: runs, wickets, legalBalls };
}

function buildScript(scriptIndex) {
  const rng = createRng(20261224 + scriptIndex * 7919);
  const teamAFirst = scriptIndex % 2 === 0;
  const firstBatting = teamAFirst ? TEAM_A : TEAM_B;
  const firstBowling = teamAFirst ? TEAM_B : TEAM_A;

  const inn1 = generateInnings({
    rng,
    battingTeam: firstBatting,
    bowlingTeam: firstBowling,
    innings: 1,
    target: null
  });
  const target = inn1.totalRuns + 1;

  const inn2 = generateInnings({
    rng,
    battingTeam: firstBowling,
    bowlingTeam: firstBatting,
    innings: 2,
    target
  });

  return {
    scriptIndex,
    teamA: TEAM_A,
    teamB: TEAM_B,
    target,
    innings: {
      1: inn1.deliveries,
      2: inn2.deliveries
    }
  };
}

const SCRIPTS = Array.from({ length: SCRIPT_COUNT }, (_, i) => buildScript(i));

export function getScript(scriptIndex) {
  const idx = ((scriptIndex % SCRIPT_COUNT) + SCRIPT_COUNT) % SCRIPT_COUNT;
  return SCRIPTS[idx];
}

export function getAllScripts() {
  return SCRIPTS;
}
