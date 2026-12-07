// Players: who they are, where they stand, how they move, and how the two
// teams think. The Ember Foxes are yours: you steer the Fox nearest the ball.
// The Harbour Herons are driven by small, readable rules — chase, hold shape,
// pass when crowded, shoot when close — plus a keeper who guards his line.

import { ballSpeed } from './ball.js';
import {
  AI_SPEED, FORMATION, GOAL_MOUTH, KEEPER_SPEED, PITCH,
  PLAYER_RADIUS, SPRINT_MIN_STAMINA, SPRINT_SPEED, STAMINA_DRAIN_PER_SECOND,
  STAMINA_MAX, STAMINA_REGEN_PER_SECOND, TEAMS, WALK_SPEED,
} from './config.js';
import { makeRng, range } from './rng.js';

export function makePlayer(team, slot, index) {
  return {
    team,
    index,
    role: slot.role,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    stamina: STAMINA_MAX,
    hasBall: false,
    kickCooldown: 0,
    // AI bookkeeping, reset at every kick-off.
    aiTimer: 0,
    aiTarget: null,
    aiShootAt: 0,
  };
}

export function makeTeams() {
  return {
    foxes: FORMATION.map((slot, i) => makePlayer(TEAMS.foxes, slot, i)),
    herons: FORMATION.map((slot, i) => makePlayer(TEAMS.herons, slot, i)),
  };
}

function homeSpot(player, team) {
  const slot = FORMATION[player.index];
  const fx = team.attacksRight ? slot.x : 1 - slot.x;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + slot.y * PITCH.h };
}

export function placeForKickoff(teams, concedingTeamKey, rng) {
  // Both teams take their formation spots; the conceding side's forward
  // stands over the ball at the centre spot for the restart.
  for (const [key, list] of Object.entries(teams)) {
    const team = TEAMS[key];
    for (const p of list) {
      const spot = homeSpot(p, team);
      p.x = spot.x + range(rng, -8, 8);
      p.y = spot.y + range(rng, -8, 8);
      p.vx = 0;
      p.vy = 0;
      p.stamina = STAMINA_MAX;
      p.hasBall = false;
      p.kickCooldown = 0;
      p.aiTimer = 0;
      p.aiTarget = null;
    }
  }
  const forward = teams[concedingTeamKey].find((p) => p.role === 'forward');
  forward.x = PITCH.x + PITCH.w / 2 + (TEAMS[concedingTeamKey].attacksRight ? -26 : 26);
  forward.y = PITCH.y + PITCH.h / 2;
}

export function nearestTo(list, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of list) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.x + PLAYER_RADIUS, Math.min(PITCH.x + PITCH.w - PLAYER_RADIUS, p.x));
  p.y = Math.max(PITCH.y + PLAYER_RADIUS, Math.min(PITCH.y + PITCH.h - PLAYER_RADIUS, p.y));
}

function stepPlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= 0.86;
  p.vy *= 0.86;
  clampToPitch(p);
  if (p.kickCooldown > 0) p.kickCooldown -= dt;
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
  stepPlayer(p, dt);
}

// --- the human side ---------------------------------------------------------

export function updateControlledPlayer(player, input, dt) {
  const move = input.moveVector();
  const wantSprint = input.sprinting && player.stamina > SPRINT_MIN_STAMINA && (move.x !== 0 || move.y !== 0);
  if (wantSprint) player.stamina = Math.max(0, player.stamina - STAMINA_DRAIN_PER_SECOND * dt);
  else player.stamina = Math.min(STAMINA_MAX, player.stamina + STAMINA_REGEN_PER_SECOND * dt);
  const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
  player.vx = move.x * speed;
  player.vy = move.y * speed;
  stepPlayer(player, dt);
}

export function driftPlayer(player, dt) {
  // A Fox you are not steering jogs back toward his formation spot.
  const team = TEAMS[player.team.key];
  const spot = homeSpot(player, team);
  moveToward(player, spot.x, spot.y, WALK_SPEED * 0.55, dt);
}

// --- the AI side ------------------------------------------------------------

function goalCentre(team) {
  // The goal the team attacks: right-hand goal for the Foxes, left for Herons.
  const gx = team.attacksRight ? PITCH.x + PITCH.w : PITCH.x;
  return { x: gx, y: PITCH.y + PITCH.h / 2 };
}

function ownGoalCentre(team) {
  const gx = team.attacksRight ? PITCH.x : PITCH.x + PITCH.w;
  return { x: gx, y: PITCH.y + PITCH.h / 2 };
}

export function updateAiPlayer(p, ctx, dt) {
  const { ball, teams, rng } = ctx;
  const team = TEAMS[p.team.key];
  const opponents = p.team.key === 'foxes' ? teams.herons : teams.foxes;
  p.aiTimer -= dt;

  if (p.role === 'keeper') {
    const own = ownGoalCentre(team);
    const guardX = own.x + (team.attacksRight ? 34 : -34);
    const guardY = Math.max(
      PITCH.y + PITCH.h / 2 - GOAL_MOUTH / 2 + 20,
      Math.min(PITCH.y + PITCH.h / 2 + GOAL_MOUTH / 2 - 20, ball.y),
    );
    // A keeper rushes a loose ball that rolls into his box.
    const ballNear = Math.abs(ball.x - own.x) < 190 && Math.abs(ball.y - (PITCH.y + PITCH.h / 2)) < 130;
    if (ballNear && ballSpeed(ball) < 260) moveToward(p, ball.x, ball.y, KEEPER_SPEED, dt);
    else moveToward(p, guardX, guardY, KEEPER_SPEED, dt);
    return;
  }

  const distToBall = Math.hypot(p.x - ball.x, p.y - ball.y);
  const nearestMate = nearestTo(teams[p.team.key], ball.x, ball.y);
  const iAmNearest = nearestMate === p;
  const secondNearest = [...teams[p.team.key]].sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))[1];

  if (p.hasBall) {
    // With the ball: dribble toward the goal, shoot when close, pass when crowded.
    const target = goalCentre(team);
    const distToGoal = Math.hypot(target.x - p.x, target.y - p.y);
    const nearestFoe = nearestTo(opponents, p.x, p.y);
    const foeClose = Math.hypot(nearestFoe.x - p.x, nearestFoe.y - p.y) < 70;
    if (distToGoal < 300 && p.aiTimer <= 0) {
      ctx.shoot(p);
      p.aiTimer = range(rng, 0.5, 1.2);
    } else if (foeClose && p.aiTimer <= 0) {
      ctx.pass(p);
      p.aiTimer = range(rng, 0.8, 1.6);
    } else {
      moveToward(p, target.x, target.y, AI_SPEED, dt);
    }
    return;
  }

  if (iAmNearest || p === secondNearest) {
    // Press the ball carrier.
    moveToward(p, ball.x, ball.y, AI_SPEED, dt);
    return;
  }

  // Hold shape: drift toward the formation spot, shifted toward the ball.
  const spot = homeSpot(p, team);
  const shiftX = (ball.x - (PITCH.x + PITCH.w / 2)) * 0.28;
  const shiftY = (ball.y - (PITCH.y + PITCH.h / 2)) * 0.22;
  moveToward(p, spot.x + shiftX, spot.y + shiftY, AI_SPEED * 0.7, dt);
}

export function separatePlayers(all) {
  // Cheap circle separation so players never stand inside each other.
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

export function makeAiContext(ball, teams, shoot, pass) {
  return { ball, teams, rng: makeRng((Math.random() * 1e9) | 0), shoot, pass };
}
