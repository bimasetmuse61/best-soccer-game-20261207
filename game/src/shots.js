// Staged scenes for screenshots: the game itself, driven to a fixed, readable
// moment by the ?shot= query (?shot=start|play|goal|end). These are real renders
// of the game's own code — the same state machine, the same drawing — with the
// players, ball, score and clock placed by hand so each shot shows the match
// at its best. A normal visit without ?shot= starts on the title screen.

import { GOAL_MOUTH, PITCH, TEAMS } from './config.js';
import { makeRng, range } from './rng.js';

function scatter(teams, rng, except) {
  for (const list of Object.values(teams)) {
    for (const p of list) {
      if (p === except) continue;
      p.x += range(rng, -70, 70);
      p.y += range(rng, -55, 55);
      p.x = Math.max(PITCH.x + 20, Math.min(PITCH.x + PITCH.w - 20, p.x));
      p.y = Math.max(PITCH.y + 20, Math.min(PITCH.y + PITCH.h - 20, p.y));
    }
  }
}

export function applyShot(match, shot) {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  const rng = makeRng(4242);

  if (shot === 'start') {
    match.phase = 'title';
    match.phaseTime = 0;
    match.clock = 120;
    match.score = { foxes: 0, herons: 0 };
    return true;
  }

  if (shot === 'play') {
    // Mid-match: 1–0 to the Foxes, 48 seconds gone, the ball at a Fox forward's
    // feet near the Herons' box with defenders closing in.
    match.phase = 'playing';
    match.phaseTime = 0;
    match.clock = 72;
    match.score = { foxes: 1, herons: 0 };
    match.stats.shots = { foxes: 4, herons: 2 };
    match.stats.passes = { foxes: 9, herons: 7 };
    scatter(match.teams, rng);
    const fox = match.teams.foxes.find((p) => p.role === 'forward');
    const heron = match.teams.herons.find((p) => p.role === 'defender');
    fox.x = PITCH.x + PITCH.w * 0.78;
    fox.y = cy - 40;
    heron.x = fox.x + 60;
    heron.y = fox.y + 50;
    match.ball.x = fox.x + 24;
    match.ball.y = fox.y + 10;
    match.ball.vx = 120;
    match.ball.vy = 30;
    match.controlled = fox;
    return true;
  }

  if (shot === 'goal') {
    // The moment just after a Foxes goal: 2–1, the scorer wheeling away, the
    // crowd jumping, the GOAL banner up.
    match.phase = 'goal';
    match.phaseTime = 0.6;
    match.clock = 34;
    match.score = { foxes: 2, herons: 1 };
    match.stats.shots = { foxes: 7, herons: 5 };
    match.stats.passes = { foxes: 14, herons: 11 };
    match.lastScorer = 'foxes';
    match.goalMessage = `GOAL! ${TEAMS.foxes.name} score!`;
    match.crowdExcitement = 1;
    scatter(match.teams, rng);
    const fox = match.teams.foxes.find((p) => p.role === 'forward');
    fox.x = PITCH.x + PITCH.w * 0.82;
    fox.y = cy - GOAL_MOUTH / 2 + 30;
    match.ball.x = PITCH.x + PITCH.w + 12;
    match.ball.y = cy + 10;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.controlled = fox;
    return true;
  }

  if (shot === 'end') {
    // Full time: the Foxes win 3–2, the result screen over the pitch.
    match.phase = 'fulltime';
    match.phaseTime = 0;
    match.clock = 0;
    match.score = { foxes: 3, herons: 2 };
    match.stats.shots = { foxes: 11, herons: 8 };
    match.stats.passes = { foxes: 22, herons: 19 };
    match.crowdExcitement = 0.6;
    scatter(match.teams, rng);
    match.ball.x = cx;
    match.ball.y = cy;
    return true;
  }

  return false;
}
