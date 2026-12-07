// The ball: friction, bouncing off the pitch walls, rolling into the net, and
// the kicks — a dribble nudge, a pass to a team-mate, a shot at the goal.
// A goal counts only when the ball crosses a goal line inside the mouth.

import {
  BALL_FRICTION, BALL_RADIUS, BALL_STOP_SPEED, DRIBBLE_PUSH, GOAL_DEPTH,
  GOAL_MOUTH, PASS_POWER, PITCH, PLAYER_RADIUS, SHOT_POWER,
} from './config.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    lastTouch: null, // the team key that last kicked it
    trail: [], // recent positions, for the motion streak when it flies
  };
}

export function resetBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
  ball.trail.length = 0;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

function inMouth(y) {
  const cy = PITCH.y + PITCH.h / 2;
  return Math.abs(y - cy) < GOAL_MOUTH / 2 - BALL_RADIUS;
}

export function updateBall(ball, dt, onGoal, onBounce) {
  const damp = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 10) ball.trail.shift();

  const left = PITCH.x;
  const right = PITCH.x + PITCH.w;
  const top = PITCH.y;
  const bottom = PITCH.y + PITCH.h;

  // Top and bottom walls always bounce.
  if (ball.y < top + BALL_RADIUS) {
    ball.y = top + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy);
    onBounce();
  } else if (ball.y > bottom - BALL_RADIUS) {
    ball.y = bottom - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy);
    onBounce();
  }

  // Left and right: inside the mouth the ball may cross into the net.
  // The Foxes attack the right-hand goal, the Herons the left, so a ball
  // crossing the LEFT line scores for the Herons, the RIGHT line for the Foxes.
  if (ball.x < left + BALL_RADIUS) {
    if (inMouth(ball.y) && ball.vx < 0) {
      if (ball.x < left - GOAL_DEPTH) onGoal('herons');
    } else {
      ball.x = left + BALL_RADIUS;
      ball.vx = Math.abs(ball.vx);
      onBounce();
    }
  } else if (ball.x > right - BALL_RADIUS) {
    if (inMouth(ball.y) && ball.vx > 0) {
      if (ball.x > right + GOAL_DEPTH) onGoal('foxes');
    } else {
      ball.x = right - BALL_RADIUS;
      ball.vx = -Math.abs(ball.vx);
      onBounce();
    }
  }

  if (ballSpeed(ball) < BALL_STOP_SPEED) {
    ball.vx = 0;
    ball.vy = 0;
  }
}

export function kickBall(ball, fromX, fromY, targetX, targetY, power, teamKey) {
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.lastTouch = teamKey;
}

// A player in possession dribbles: the ball is nudged along in front of them.
export function dribbleBall(ball, player, moveX, moveY, dt) {
  const tx = player.x + moveX * (PLAYER_RADIUS + BALL_RADIUS + 2);
  const ty = player.y + moveY * (PLAYER_RADIUS + BALL_RADIUS + 2);
  ball.vx += (tx - ball.x) * DRIBBLE_PUSH * dt * 0.12;
  ball.vy += (ty - ball.y) * DRIBBLE_PUSH * dt * 0.12;
}

export function ballTouchingPlayer(ball, player) {
  return Math.hypot(ball.x - player.x, ball.y - player.y) < PLAYER_RADIUS + BALL_RADIUS + 6;
}

export function shootAtGoal(ball, player) {
  const team = player.team;
  const gx = team.attacksRight ? PITCH.x + PITCH.w : PITCH.x;
  const cy = PITCH.y + PITCH.h / 2;
  // Aim at a corner of the mouth, with a little error so not every shot scores.
  const aimY = cy + (Math.random() < 0.5 ? -1 : 1) * (GOAL_MOUTH / 2 - 24) * (0.5 + Math.random() * 0.5);
  kickBall(ball, player.x, player.y, gx, aimY, SHOT_POWER, player.team.key);
}

export function passToMate(ball, player, mates) {
  // Pass to the team-mate best placed ahead of the ball, toward the goal.
  const team = player.team;
  const forward = team.attacksRight ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === player) continue;
    const dx = m.x - player.x;
    const dy = m.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 30 || d > 520) continue;
    const ahead = (dx * forward) / d; // 1 = straight toward the goal
    const score = ahead * 2 - d / 400;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (!best) return false;
  kickBall(ball, player.x, player.y, best.x, best.y, PASS_POWER, player.team.key);
  return true;
}
