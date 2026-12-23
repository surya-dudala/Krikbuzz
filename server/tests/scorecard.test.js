import { describe, expect, it } from "vitest";
import {
  calculateRunRate,
  computeScorecard,
  formatOvers
} from "../src/matches/scorecard.js";
import { SCRIPT_COUNT, getAllScripts, getScript } from "../src/sim/scripts.js";

function makeBall(overrides = {}) {
  return {
    type: "ball",
    matchId: "demo",
    seq: 1,
    cycle: 1,
    innings: 1,
    over: 1,
    ballInOver: 1,
    deliveryIndex: 0,
    isLegal: true,
    batsman: "Aarav Nair",
    nonStriker: "Rohan Kulkarni",
    bowler: "Varun Choudhary",
    battingTeam: "Coastal Royals",
    bowlingTeam: "Deccan Strikers",
    runsBat: 0,
    runsExtra: 0,
    extraType: null,
    totalRuns: 0,
    isWicket: false,
    wicketType: null,
    dismissedBatsman: null,
    commentary: "Dot ball.",
    commentarySource: "template",
    ...overrides
  };
}

describe("computeScorecard & formatting helpers", () => {
  it("handles empty balls safely", () => {
    const sc = computeScorecard([]);
    expect(sc.currentInnings).toBe(1);
    expect(sc.target).toBeNull();
    expect(sc.result).toBeNull();
    expect(sc.innings[1].overs).toBe("0.0");
    expect(sc.innings[1].runRate).toBe(0);
    expect(sc.innings[1].runs).toBe(0);
    expect(sc.innings[1].wickets).toBe(0);
  });

  it("formats overs and run rate correctly", () => {
    expect(formatOvers(0)).toBe("0.0");
    expect(formatOvers(5)).toBe("0.5");
    expect(formatOvers(6)).toBe("1.0");
    expect(formatOvers(13)).toBe("2.1");
    expect(calculateRunRate(0, 0)).toBe(0);
    expect(calculateRunRate(12, 6)).toBe(12);
    expect(calculateRunRate(10, 8)).toBe(7.5);
  });

  it("handles wides and no-balls as illegal deliveries", () => {
    const balls = [
      makeBall({ seq: 1, isLegal: false, extraType: "wide", runsExtra: 1, totalRuns: 1 }),
      makeBall({ seq: 2, isLegal: false, extraType: "noball", runsBat: 4, runsExtra: 1, totalRuns: 5 }),
      makeBall({ seq: 3, isLegal: true, runsBat: 6, totalRuns: 6 })
    ];

    const inn1 = computeScorecard(balls).innings[1];
    expect(inn1.runs).toBe(12);
    expect(inn1.legalBalls).toBe(1);
    expect(inn1.overs).toBe("0.1");
    expect(inn1.extras).toEqual({ wide: 1, noball: 1, bye: 0, legbye: 0, total: 2 });
    expect(inn1.runRate).toBe(72);

    // Batter does not face wide, does face no-ball and legal ball.
    const batter = inn1.batters.find((b) => b.name === "Aarav Nair");
    expect(batter.runs).toBe(10);
    expect(batter.balls).toBe(2);
    expect(batter.fours).toBe(1);
    expect(batter.sixes).toBe(1);
    expect(batter.strikeRate).toBe(500);

    // Bowler is charged all 12 runs, 1 legal ball, 1 wide, 1 noball.
    const bowler = inn1.bowlers[0];
    expect(bowler.runs).toBe(12);
    expect(bowler.legalBalls).toBe(1);
    expect(bowler.wides).toBe(1);
    expect(bowler.noballs).toBe(1);
  });

  it("does not charge byes or leg byes to the bowler", () => {
    const balls = [
      makeBall({ seq: 1, isLegal: true, extraType: "bye", runsExtra: 2, totalRuns: 2 }),
      makeBall({ seq: 2, isLegal: true, extraType: "legbye", runsExtra: 1, totalRuns: 1 }),
      makeBall({ seq: 3, isLegal: true, runsBat: 2, totalRuns: 2 })
    ];

    const inn1 = computeScorecard(balls).innings[1];
    expect(inn1.runs).toBe(5);
    expect(inn1.legalBalls).toBe(3);
    expect(inn1.overs).toBe("0.3");
    expect(inn1.extras).toEqual({ wide: 0, noball: 0, bye: 2, legbye: 1, total: 3 });

    const bowler = inn1.bowlers[0];
    expect(bowler.runs).toBe(2);
    expect(bowler.legalBalls).toBe(3);
    expect(bowler.economy).toBe(4);
  });

  it("tracks wickets, fall of wickets, and excludes run outs from bowler wickets", () => {
    const balls = [
      makeBall({
        seq: 1,
        runsBat: 4,
        totalRuns: 4
      }),
      makeBall({
        seq: 2,
        isWicket: true,
        wicketType: "caught",
        dismissedBatsman: "Aarav Nair"
      }),
      makeBall({
        seq: 3,
        batsman: "Devansh Menon",
        isWicket: true,
        wicketType: "run out",
        dismissedBatsman: "Devansh Menon"
      })
    ];

    const inn1 = computeScorecard(balls).innings[1];
    expect(inn1.wickets).toBe(2);
    expect(inn1.bowlers[0].wickets).toBe(1);
    expect(inn1.fallOfWickets).toEqual([
      { wicket: 1, runs: 4, overs: "0.2", batter: "Aarav Nair" },
      { wicket: 2, runs: 4, overs: "0.3", batter: "Devansh Menon" }
    ]);
    expect(inn1.batters.find((b) => b.name === "Aarav Nair").isOut).toBe(true);
    expect(inn1.batters.find((b) => b.name === "Devansh Menon").isOut).toBe(true);
  });

  it("computes target, required rate, and chase win result in innings 2", () => {
    const balls = [
      makeBall({ seq: 1, innings: 1, runsBat: 6, totalRuns: 6 }),
      makeBall({ seq: 2, innings: 1, runsBat: 4, totalRuns: 4 }),
      makeBall({
        seq: 3,
        innings: 2,
        battingTeam: "Deccan Strikers",
        bowlingTeam: "Coastal Royals",
        batsman: "Karthik Reddy",
        nonStriker: "Pranav Naidu",
        bowler: "Siddharth Iyer",
        runsBat: 6,
        totalRuns: 6
      })
    ];

    const mid = computeScorecard(balls);
    expect(mid.currentInnings).toBe(2);
    expect(mid.target).toBe(11);
    expect(mid.requiredRuns).toBe(5);
    expect(mid.remainingBalls).toBe(119);
    expect(mid.result).toBeNull();

    balls.push(
      makeBall({
        seq: 4,
        innings: 2,
        battingTeam: "Deccan Strikers",
        bowlingTeam: "Coastal Royals",
        batsman: "Karthik Reddy",
        nonStriker: "Pranav Naidu",
        bowler: "Siddharth Iyer",
        runsBat: 6,
        totalRuns: 6
      })
    );

    const won = computeScorecard(balls);
    expect(won.requiredRuns).toBe(0);
    expect(won.result).toBe("Deccan Strikers won by 10 wickets");
  });

  it("generates 6 deterministic valid T20 scripts", () => {
    const scripts = getAllScripts();
    expect(scripts).toHaveLength(SCRIPT_COUNT);
    expect(SCRIPT_COUNT).toBe(6);

    // Deterministic lookup returns identical deliveries.
    expect(getScript(0).innings[1][0]).toEqual(getScript(6).innings[1][0]);

    for (const script of scripts) {
      const inn1 = script.innings[1];
      const inn2 = script.innings[2];
      const sc = computeScorecard([
        ...inn1.map((b, i) => ({ ...b, seq: i + 1 })),
        ...inn2.map((b, i) => ({ ...b, seq: inn1.length + i + 1 }))
      ]);

      expect(sc.innings[1].legalBalls).toBeLessThanOrEqual(120);
      expect(sc.innings[1].wickets).toBeLessThanOrEqual(10);
      expect(sc.innings[2].legalBalls).toBeLessThanOrEqual(120);
      expect(sc.innings[2].wickets).toBeLessThanOrEqual(10);
      expect(sc.result).not.toBeNull();
    }
  });
});
