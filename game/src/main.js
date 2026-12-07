// The game loop: one fixed-step update per frame, then a draw. It wires the
// match state machine to the input, the ball, the players and the sound bank:
// who has the ball, who you steer, when a kick counts as a shot or a pass,
// and what happens on a goal or on full time.

import { SoundBank } from './audio.js';
import { ballTouchingPlayer, dribbleBall, passToMate, shootAtGoal, updateBall } from './ball.js';
import { CANVAS_H, CANVAS_W } from './config.js';
import { Input } from './input.js';
import { driftPlayer, makeAiContext, nearestTo, separatePlayers, updateAiPlayer, updateControlledPlayer } from './players.js';
import { makeMatch, registerGoal, startMatch, updateMatchClock } from './match.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const sounds = new SoundBank();
const input = new Input(canvas);
const match = makeMatch();
const ai = makeAiContext(match.ball, match.teams, shootAs, passAs);

// A staged screenshot (?shot=start|play|goal|end) freezes the match at that
// moment; without one, the game opens on the title screen.
const shot = new URLSearchParams(window.location.search).get('shot');
const staged = shot ? applyShot(match, shot) : false;

let shootCharge = 0; // how long Space has been held, for a harder shot
let lastTime = performance.now();
let elapsed = 0;

function allPlayers() {
  return [...match.teams.foxes, ...match.teams.herons];
}

function ballCarrier() {
  for (const p of allPlayers()) {
    if (p.hasBall) return p;
  }
  return null;
}

function claimBall(player) {
  const carrier = ballCarrier();
  if (carrier) carrier.hasBall = false;
  player.hasBall = true;
  match.ball.lastTouch = player.team.key;
  match.ball.vx *= 0.4;
  match.ball.vy *= 0.4;
}

function shootAs(player) {
  if (!player.hasBall || player.kickCooldown > 0) return;
  player.hasBall = false;
  player.kickCooldown = 0.4;
  match.stats.shots[player.team.key] += 1;
  shootAtGoal(match.ball, player);
  sounds.kick(1);
}

function passAs(player, targetX, targetY) {
  if (!player.hasBall || player.kickCooldown > 0) return;
  if (targetX !== undefined) {
    // Aimed pass (mouse click): toward the pointer, at pass power.
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const d = Math.hypot(dx, dy) || 1;
    player.hasBall = false;
    player.kickCooldown = 0.35;
    match.ball.vx = (dx / d) * 470;
    match.ball.vy = (dy / d) * 470;
    match.ball.lastTouch = player.team.key;
    match.stats.passes[player.team.key] += 1;
    sounds.pass();
    return;
  }
  const ok = passToMate(match.ball, player, match.teams[player.team.key]);
  if (ok) {
    player.hasBall = false;
    player.kickCooldown = 0.35;
    match.stats.passes[player.team.key] += 1;
    sounds.pass();
  }
}

function update(dt) {
  updateMatchClock(match, dt);
  const phase = match.phase;

  if (phase === 'title') {
    if (input.wasPressed(' ') || input.wasPressed('enter') || input.mouse.clicked) {
      sounds.ensure();
      sounds.whistle(1);
      startMatch(match);
    }
    return;
  }

  if (phase === 'fulltime') {
    if (input.wasPressed('r') || input.mouse.clicked) {
      sounds.ensure();
      startMatch(match);
    }
    return;
  }

  if (phase === 'goal') {
    // Players jog back toward their spots while the crowd celebrates.
    for (const p of allPlayers()) driftPlayer(p, dt);
    return;
  }

  if (phase !== 'playing' && phase !== 'kickoff') return;

  // Possession: the nearest player to a slow, loose ball takes it.
  const carrier = ballCarrier();
  if (!carrier && Math.hypot(match.ball.vx, match.ball.vy) < 320) {
    const near = nearestTo(allPlayers(), match.ball.x, match.ball.y);
    if (near && ballTouchingPlayer(match.ball, near)) claimBall(near);
  }

  // The human steers the Fox nearest the ball (switching automatically).
  const foxes = match.teams.foxes;
  const active = carrier && carrier.team.key === 'foxes'
    ? carrier
    : nearestTo(foxes, match.ball.x, match.ball.y);
  match.controlled = active;
  const move = input.moveVector();
  updateControlledPlayer(active, input, dt);

  // The ball carrier dribbles; a held Space charges a shot.
  if (active.hasBall) {
    dribbleBall(match.ball, active, move.x, move.y, dt);
    if (input.shootHeld) shootCharge = Math.min(1, shootCharge + dt * 1.6);
    else if (shootCharge > 0) {
      shootAs(active);
      shootCharge = 0;
    }
    if (input.wasPressed('x')) passAs(active);
    if (input.mouse.clicked) passAs(active, input.mouse.x, input.mouse.y);
  } else {
    shootCharge = 0;
  }

  // Every other Fox holds shape; every Heron thinks for itself.
  for (const p of foxes) {
    if (p !== active) driftPlayer(p, dt);
  }
  for (const p of match.teams.herons) updateAiPlayer(p, ai, dt);

  // Ball physics, goals, and the players sorting themselves out.
  updateBall(
    match.ball,
    dt,
    (scorerKey) => {
      sounds.goalCheer();
      registerGoal(match, scorerKey);
    },
    () => sounds.bounce(),
  );
  separatePlayers(allPlayers());

  if (input.wasPressed('m')) sounds.toggleMute();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;
  if (!staged) update(dt);
  render(ctx, match, elapsed);
  input.endFrame();
  requestAnimationFrame(frame);
}

// A debug handle for automated play-testing (read-only from the console).
window.__game = { match, input, sounds };

requestAnimationFrame(frame);
