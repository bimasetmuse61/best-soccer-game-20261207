// The match: its phases (title, kick-off, playing, goal celebration, full
// time), the clock, the score, and who has the ball. Everything the game loop
// needs to know about "where are we in the match" lives here.

import {
  GOAL_PAUSE_SECONDS, KICKOFF_PAUSE_SECONDS, MATCH_SECONDS, PITCH, TEAMS,
} from './config.js';
import { makeBall, resetBall } from './ball.js';
import { makeTeams, placeForKickoff } from './players.js';
import { makeRng } from './rng.js';

export function makeMatch() {
  const rng = makeRng(20261207);
  const match = {
    phase: 'title', // title | kickoff | playing | goal | fulltime
    phaseTime: 0,
    clock: MATCH_SECONDS,
    score: { foxes: 0, herons: 0 },
    teams: makeTeams(),
    ball: makeBall(),
    rng,
    controlled: null, // the Fox the player steers right now
    lastScorer: null,
    goalMessage: '',
    crowdExcitement: 0, // 0..1, spikes on a goal and fades
    stats: { shots: { foxes: 0, herons: 0 }, passes: { foxes: 0, herons: 0 } },
  };
  placeForKickoff(match.teams, 'herons', rng);
  resetBall(match.ball, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
  match.controlled = match.teams.foxes.find((p) => p.role === 'forward');
  return match;
}

export function startMatch(match) {
  match.score = { foxes: 0, herons: 0 };
  match.clock = MATCH_SECONDS;
  match.stats = { shots: { foxes: 0, herons: 0 }, passes: { foxes: 0, herons: 0 } };
  match.lastScorer = null;
  match.crowdExcitement = 0;
  // The Foxes — the player's team — take the opening kick-off.
  kickoff(match, 'foxes');
  match.phase = 'kickoff';
  match.phaseTime = 0;
}

export function kickoff(match, concedingTeamKey) {
  placeForKickoff(match.teams, concedingTeamKey, match.rng);
  resetBall(match.ball, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
  match.controlled = match.teams.foxes.find((p) => p.role === 'forward');
  match.phase = 'kickoff';
  match.phaseTime = 0;
}

export function registerGoal(match, scorerKey) {
  match.score[scorerKey] += 1;
  match.lastScorer = scorerKey;
  const team = TEAMS[scorerKey];
  match.goalMessage = `GOAL! ${team.name} score!`;
  match.crowdExcitement = 1;
  match.phase = 'goal';
  match.phaseTime = 0;
  resetBall(match.ball, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
}

export function updateMatchClock(match, dt) {
  match.phaseTime += dt;
  if (match.crowdExcitement > 0) {
    match.crowdExcitement = Math.max(0, match.crowdExcitement - dt * 0.25);
  }
  if (match.phase === 'kickoff' && match.phaseTime >= KICKOFF_PAUSE_SECONDS) {
    match.phase = 'playing';
    match.phaseTime = 0;
  } else if (match.phase === 'goal' && match.phaseTime >= GOAL_PAUSE_SECONDS) {
    // The team that conceded restarts from the centre spot.
    const conceding = match.lastScorer === 'foxes' ? 'herons' : 'foxes';
    kickoff(match, conceding);
  } else if (match.phase === 'playing') {
    match.clock -= dt;
    if (match.clock <= 0) {
      match.clock = 0;
      match.phase = 'fulltime';
      match.phaseTime = 0;
      match.crowdExcitement = 0.6;
    }
  }
}

export function matchWinner(match) {
  if (match.score.foxes > match.score.herons) return 'foxes';
  if (match.score.herons > match.score.foxes) return 'herons';
  return null; // a draw
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}
