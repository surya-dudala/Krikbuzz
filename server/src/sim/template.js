// Deterministic fallback commentary (always <= 160 chars, uses only ball data).
export function formatTemplateCommentary(ball) {
  const bowlerLast = ball.bowler.split(" ").slice(-1)[0];
  const batter = ball.batsman;
  let line;

  if (ball.isWicket) {
    line = `WICKET! ${ball.dismissedBatsman || batter} is ${ball.wicketType || "out"} off ${bowlerLast}.`;
  } else if (ball.extraType === "wide") {
    line = ball.totalRuns > 1
      ? `Wide ball from ${bowlerLast}, ${ball.totalRuns} extra runs added.`
      : `Wide ball from ${bowlerLast}, 1 run added.`;
  } else if (ball.extraType === "noball") {
    line = `No ball from ${bowlerLast}! ${batter} takes ${ball.runsBat}, ${ball.totalRuns} total.`;
  } else if (ball.extraType === "bye") {
    line = `${ball.totalRuns} bye${ball.totalRuns === 1 ? "" : "s"} off ${bowlerLast}, batters cross.`;
  } else if (ball.extraType === "legbye") {
    line = `${ball.totalRuns} leg bye${ball.totalRuns === 1 ? "" : "s"} off ${bowlerLast}.`;
  } else if (ball.runsBat === 6) {
    line = `SIX! ${batter} launches ${bowlerLast} over the ropes for 6.`;
  } else if (ball.runsBat === 4) {
    line = `FOUR! ${batter} drives ${bowlerLast} to the boundary for 4.`;
  } else if (ball.runsBat === 0) {
    line = `Dot ball. ${bowlerLast} keeps ${batter} quiet for 0.`;
  } else {
    line = `${batter} scores ${ball.runsBat} run${ball.runsBat === 1 ? "" : "s"} off ${bowlerLast}.`;
  }

  return line.slice(0, 160);
}
