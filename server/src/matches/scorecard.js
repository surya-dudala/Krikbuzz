export function formatOvers(legalBalls) {
  const completedOvers = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${completedOvers}.${balls}`;
}

export function calculateRunRate(runs, legalBalls) {
  if (legalBalls <= 0) return 0;
  return Number(((runs * 6) / legalBalls).toFixed(2));
}

function ensureBatter(map, name) {
  if (!map.has(name)) {
    map.set(name, {
      name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      dismissal: "not out"
    });
  }
  return map.get(name);
}

function ensureBowler(map, name) {
  if (!map.has(name)) {
    map.set(name, {
      name,
      legalBalls: 0,
      runs: 0,
      wickets: 0,
      wides: 0,
      noballs: 0
    });
  }
  return map.get(name);
}

function computeInnings(balls, inningsNum) {
  const innBalls = balls.filter((b) => b.innings === inningsNum);
  const battersMap = new Map();
  const bowlersMap = new Map();
  const extras = { wide: 0, noball: 0, bye: 0, legbye: 0, total: 0 };
  const fallOfWickets = [];

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let battingTeam = innBalls[0]?.battingTeam ?? "";
  let bowlingTeam = innBalls[0]?.bowlingTeam ?? "";
  let striker = "";
  let nonStriker = "";
  let currentBowler = "";

  for (const ball of innBalls) {
    battingTeam = ball.battingTeam;
    bowlingTeam = ball.bowlingTeam;
    striker = ball.batsman;
    nonStriker = ball.nonStriker;
    currentBowler = ball.bowler;

    const batter = ensureBatter(battersMap, ball.batsman);
    ensureBatter(battersMap, ball.nonStriker);
    const bowler = ensureBowler(bowlersMap, ball.bowler);

    runs += ball.totalRuns;
    batter.runs += ball.runsBat;
    if (ball.runsBat === 4) batter.fours += 1;
    if (ball.runsBat === 6) batter.sixes += 1;

    // Wides do not count as a ball faced; no-balls, byes, leg byes, and legal balls do.
    if (ball.extraType !== "wide") {
      batter.balls += 1;
    }

    if (ball.extraType) {
      extras[ball.extraType] += ball.runsExtra;
      extras.total += ball.runsExtra;
    }

    // Byes and leg byes are team extras and not charged to the bowler.
    if (ball.extraType === "wide") {
      bowler.runs += ball.totalRuns;
      bowler.wides += 1;
    } else if (ball.extraType === "noball") {
      bowler.runs += ball.totalRuns;
      bowler.noballs += 1;
    } else if (ball.extraType === "bye" || ball.extraType === "legbye") {
      // Bowler concedes 0 runs on byes / leg byes.
    } else {
      bowler.runs += ball.runsBat;
    }

    if (ball.isLegal) {
      legalBalls += 1;
      bowler.legalBalls += 1;
    }

    if (ball.isWicket) {
      wickets += 1;
      const outName = ball.dismissedBatsman || ball.batsman;
      const outBatter = ensureBatter(battersMap, outName);
      outBatter.isOut = true;
      outBatter.dismissal = `${ball.wicketType || "out"} b ${ball.bowler}`;
      if (ball.wicketType !== "run out") {
        bowler.wickets += 1;
      }
      fallOfWickets.push({
        wicket: wickets,
        runs,
        overs: formatOvers(legalBalls),
        batter: outName
      });
    }
  }

  const batters = [...battersMap.values()].map((b) => ({
    ...b,
    strikeRate: b.balls > 0 ? Number(((b.runs * 100) / b.balls).toFixed(1)) : 0
  }));

  const bowlers = [...bowlersMap.values()].map((bw) => ({
    ...bw,
    overs: formatOvers(bw.legalBalls),
    economy: calculateRunRate(bw.runs, bw.legalBalls)
  }));

  return {
    innings: inningsNum,
    battingTeam,
    bowlingTeam,
    runs,
    wickets,
    legalBalls,
    overs: formatOvers(legalBalls),
    runRate: calculateRunRate(runs, legalBalls),
    extras,
    batters,
    bowlers,
    fallOfWickets,
    currentStriker: striker,
    currentNonStriker: nonStriker,
    currentBowler
  };
}

// Pure function: derives the full match scorecard solely from stored balls (single cycle).
export function computeScorecard(balls) {
  const ordered = [...balls].sort((a, b) => a.seq - b.seq);
  const inn1 = computeInnings(ordered, 1);
  const inn2 = computeInnings(ordered, 2);

  const hasInn2 = ordered.some((b) => b.innings === 2);
  const currentInnings = hasInn2 ? 2 : 1;
  const target = inn1.legalBalls > 0 || inn1.runs > 0 ? inn1.runs + 1 : null;

  let requiredRuns = null;
  let remainingBalls = null;
  let requiredRate = null;
  let result = null;

  if (currentInnings === 2 && target !== null) {
    requiredRuns = Math.max(0, target - inn2.runs);
    remainingBalls = Math.max(0, 120 - inn2.legalBalls);
    requiredRate =
      requiredRuns === 0 ? 0 : remainingBalls > 0 ? calculateRunRate(requiredRuns, remainingBalls) : 0;

    if (inn2.runs >= target) {
      const wicketsLeft = 10 - inn2.wickets;
      result = `${inn2.battingTeam} won by ${wicketsLeft} wicket${wicketsLeft === 1 ? "" : "s"}`;
    } else if (inn2.wickets >= 10 || inn2.legalBalls >= 120) {
      if (inn2.runs === inn1.runs) {
        result = "Match tied";
      } else {
        const margin = inn1.runs - inn2.runs;
        result = `${inn1.battingTeam} won by ${margin} run${margin === 1 ? "" : "s"}`;
      }
    }
  }

  return {
    currentInnings,
    target,
    requiredRuns,
    remainingBalls,
    requiredRate,
    result,
    innings: {
      1: inn1,
      2: inn2
    }
  };
}
