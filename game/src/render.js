// Everything the eye sees: the stands and their crowd, the striped pitch with
// its markings, the two goals and nets, the players in their kits, the ball
// with its motion streak, and the scoreboard, clock and banners on top.
// Nothing here touches game state — it only draws what match.js describes.

import {
  BALL_RADIUS, CANVAS_H, CANVAS_W, CROWD_COLOURS, GOAL_DEPTH, GOAL_MOUTH,
  PITCH, PLAYER_RADIUS, TEAMS,
} from './config.js';
import { formatClock, matchWinner } from './match.js';
import { makeRng } from './rng.js';

const crowdRng = makeRng(77);
const CROWD = [];
for (let i = 0; i < 520; i++) {
  CROWD.push({
    side: i % 4,
    t: crowdRng(),
    u: crowdRng(),
    colour: CROWD_COLOURS[Math.floor(crowdRng() * CROWD_COLOURS.length)],
    bob: crowdRng() * Math.PI * 2,
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, time, excitement) {
  // Four stands ring the pitch; each spectator is one dot that bobs, and
  // jumps higher when the crowd is excited after a goal.
  const jump = excitement * 7;
  for (const fan of CROWD) {
    const bob = Math.sin(time * 3 + fan.bob) * 1.5 + Math.abs(Math.sin(time * 6 + fan.bob)) * jump;
    let x;
    let y;
    if (fan.side === 0) {
      x = PITCH.x + fan.t * PITCH.w;
      y = PITCH.y - 34 - fan.u * 46 - bob;
    } else if (fan.side === 1) {
      x = PITCH.x + fan.t * PITCH.w;
      y = PITCH.y + PITCH.h + 34 + fan.u * 46 - bob;
    } else if (fan.side === 2) {
      x = PITCH.x - 34 - fan.u * 40 - bob * 0.4;
      y = PITCH.y + fan.t * PITCH.h;
    } else {
      x = PITCH.x + PITCH.w + 34 + fan.u * 40 - bob * 0.4;
      y = PITCH.y + fan.t * PITCH.h;
    }
    ctx.fillStyle = fan.colour;
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  // Mown stripes.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3da33d' : '#359235';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 12, PITCH.y, PITCH.w / 12 + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(x0, PITCH.y + PITCH.h / 2 - 130, 150 * dir, 260);
    ctx.strokeRect(x0, PITCH.y + PITCH.h / 2 - 74, 62 * dir, 148);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(x0 + 108 * dir, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(x0, side === 0 ? PITCH.y : PITCH.y + PITCH.h, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGoal(ctx, side) {
  // side 0 = left goal (Foxes defend it), side 1 = right goal (Herons defend it).
  const cy = PITCH.y + PITCH.h / 2;
  const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const dir = side === 0 ? -1 : 1;
  const top = cy - GOAL_MOUTH / 2;
  // Net, drawn as a faint mesh box sticking out past the line.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x0, top, GOAL_DEPTH * dir, GOAL_MOUTH);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x0 + (GOAL_DEPTH * dir * i) / 4, top);
    ctx.lineTo(x0 + (GOAL_DEPTH * dir * i) / 4, top + GOAL_MOUTH);
    ctx.stroke();
  }
  for (let i = 0; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(x0, top + (GOAL_MOUTH * i) / 6);
    ctx.lineTo(x0 + GOAL_DEPTH * dir, top + (GOAL_MOUTH * i) / 6);
    ctx.stroke();
  }
  // Posts and crossbar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x0, top + GOAL_MOUTH);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x0 + GOAL_DEPTH * dir, top);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x0, top + GOAL_MOUTH);
  ctx.lineTo(x0 + GOAL_DEPTH * dir, top + GOAL_MOUTH);
  ctx.stroke();
}

function drawPlayer(ctx, p, isControlled, time) {
  const team = TEAMS[p.team.key];
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring, pulsing gently.
  if (isControlled) {
    ctx.strokeStyle = `rgba(255,210,63,${0.65 + 0.3 * Math.sin(time * 5)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body: shirt circle, shorts band, head.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shorts;
  ctx.fillRect(p.x - PLAYER_RADIUS, p.y + 2, PLAYER_RADIUS * 2, 7);
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Hair cap in the trim colour, and the shirt number.
  ctx.fillStyle = team.trim;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 6, 6.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.index + 1), p.x, p.y + 5);
  // Stamina bar under a tired player.
  if (p.stamina < 45) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(p.x - 14, p.y + PLAYER_RADIUS + 4, 28, 4);
    ctx.fillStyle = p.stamina < 20 ? '#ff5252' : '#ffd23f';
    ctx.fillRect(p.x - 14, p.y + PLAYER_RADIUS + 4, 28 * (p.stamina / 100), 4);
  }
}

function drawBall(ctx, ball) {
  // Motion streak: older trail dots fade out behind a fast ball.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 250) {
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      ctx.fillStyle = `rgba(255,255,255,${0.12 + (i / ball.trail.length) * 0.25})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, BALL_RADIUS * (0.4 + (i / ball.trail.length) * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + BALL_RADIUS - 1, BALL_RADIUS, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Classic pentagon patches, simplified to three dots that spin with the roll.
  const spin = (ball.x + ball.y) / 28;
  ctx.fillStyle = '#222222';
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 4.5, ball.y + Math.sin(a) * 4.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  const cx = CANVAS_W / 2;
  ctx.fillStyle = 'rgba(10,20,35,0.92)';
  roundRect(ctx, cx - 330, 14, 660, 62, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.foxes.shirt;
  ctx.fillText('FOX', cx - 118, 34);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Ember Foxes', cx - 118, 58);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.herons.shirt;
  ctx.fillText('HER', cx + 118, 34);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Harbour Herons', cx + 118, 58);
  // Score, big in the middle.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${match.score.foxes}  -  ${match.score.herons}`, cx, 36);
  // Clock under the score.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(formatClock(match.clock), cx, 62);
  // Phase tag on the right of the board.
  const phaseLabel = { title: 'KICK-OFF', kickoff: 'KICK-OFF', playing: 'LIVE', goal: 'GOAL!', fulltime: 'FULL TIME' }[match.phase];
  ctx.textAlign = 'left';
  ctx.fillStyle = match.phase === 'playing' ? '#7CFC00' : '#ffd23f';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(phaseLabel, cx + 200, 34);
  ctx.fillStyle = '#b8c4d0';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Shots ${match.stats.shots.foxes}-${match.stats.shots.herons}`, cx + 200, 56);
}

function drawBanner(ctx, lines, accent) {
  const cx = CANVAS_W / 2;
  const cy = CANVAS_H / 2 - 40;
  ctx.fillStyle = 'rgba(8,16,28,0.88)';
  roundRect(ctx, cx - 340, cy - 74, 680, 148, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(lines[0], cx, cy - 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText(lines[1], cx, cy + 28);
}

function drawTitleScreen(ctx, match, time) {
  ctx.fillStyle = 'rgba(6,12,22,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('EMBER FOXES', CANVAS_W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('vs  HARBOUR HERONS', CANVAS_W / 2, 262);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#d7e3ee';
  ctx.fillText('A two-minute match. First to the most goals wins.', CANVAS_W / 2, 316);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('WASD / Arrows — move     SPACE — shoot     X — pass     SHIFT — sprint', CANVAS_W / 2, 372);
  ctx.font = '19px sans-serif';
  ctx.fillStyle = '#d7e3ee';
  ctx.fillText('Mouse: click to pass toward the pointer.  M — mute.  R — restart.', CANVAS_W / 2, 402);
  // Start button, gently pulsing.
  const pulse = 0.75 + 0.25 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(232,73,29,${pulse})`;
  roundRect(ctx, CANVAS_W / 2 - 150, 452, 300, 62, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('▶  START MATCH', CANVAS_W / 2, 484);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#9fb2c3';
  ctx.fillText('You are the Ember Foxes (red). Steer the ringed player.', CANVAS_W / 2, 556);
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(6,12,22,0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const winner = matchWinner(match);
  const headline = winner === 'foxes' ? 'FOXES WIN!' : winner === 'herons' ? 'HERONS WIN!' : "IT'S A DRAW!";
  const accent = winner === 'foxes' ? '#e8491d' : winner === 'herons' ? '#4fc3f7' : '#ffd23f';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText(headline, CANVAS_W / 2, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(
    `Ember Foxes ${match.score.foxes} — ${match.score.herons} Harbour Herons`,
    CANVAS_W / 2,
    316,
  );
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#d7e3ee';
  ctx.fillText(
    `Shots ${match.stats.shots.foxes}–${match.stats.shots.herons}   •   Passes ${match.stats.passes.foxes}–${match.stats.passes.herons}`,
    CANVAS_W / 2,
    372,
  );
  ctx.fillStyle = '#e8491d';
  roundRect(ctx, CANVAS_W / 2 - 150, 420, 300, 62, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('↻  PLAY AGAIN  (R)', CANVAS_W / 2, 452);
}

function drawHintBar(ctx, match) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '15px sans-serif';
  const hint = match.phase === 'kickoff'
    ? 'Kick-off! Steer the ringed Fox — first touch is yours.'
    : 'SPACE shoot  •  X pass  •  SHIFT sprint  •  click to pass toward the pointer';
  ctx.fillText(hint, CANVAS_W / 2, CANVAS_H - 22);
}

export function render(ctx, match, time) {
  // Backdrop: dark green surroundings, then stands, pitch, game, HUD.
  ctx.fillStyle = '#12351a';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawCrowd(ctx, time, match.crowdExcitement);
  drawPitch(ctx);
  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
  const all = [...match.teams.herons, ...match.teams.foxes];
  // Draw the ball under the players, then players sorted by y for depth.
  drawBall(ctx, match.ball);
  const sorted = [...all].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === match.controlled && match.phase !== 'title', time);
  drawScoreboard(ctx, match);
  if (match.phase === 'goal') {
    drawBanner(ctx, [match.goalMessage, 'The crowd is on its feet!'], '#ffd23f');
  } else if (match.phase === 'title') {
    drawTitleScreen(ctx, match, time);
  } else if (match.phase === 'fulltime') {
    drawFullTime(ctx, match);
  } else {
    drawHintBar(ctx, match);
  }
}
