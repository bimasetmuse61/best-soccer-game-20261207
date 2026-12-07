// Ember Foxes vs Harbour Herons: every tuning number for the match lives here,
// so the rest of the game reads plain words (PITCH, TEAMS, MATCH_SECONDS)
// instead of magic numbers scattered through the physics and the drawing.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// The pitch rectangle, in canvas pixels. Goals sit on its left and right edges.
export const PITCH = { x: 96, y: 128, w: 1088, h: 576 };
export const GOAL_MOUTH = 170; // goal opening, in pixels, centred on the pitch
export const GOAL_DEPTH = 26; // how far the net sticks out past the goal line

export const MATCH_SECONDS = 120; // a two-minute match
export const GOAL_PAUSE_SECONDS = 3.0; // celebration before the next kick-off
export const KICKOFF_PAUSE_SECONDS = 1.2;

export const PLAYER_RADIUS = 15;
export const BALL_RADIUS = 9;

// Speeds are pixels per second.
export const WALK_SPEED = 235;
export const SPRINT_SPEED = 315;
export const AI_SPEED = 225;
export const KEEPER_SPEED = 265;

export const STAMINA_MAX = 100;
export const STAMINA_DRAIN_PER_SECOND = 34; // while sprinting
export const STAMINA_REGEN_PER_SECOND = 16; // while not sprinting
export const SPRINT_MIN_STAMINA = 12; // below this, sprinting stops working

export const SHOT_POWER = 780;
export const PASS_POWER = 470;
export const DRIBBLE_PUSH = 300; // how hard a controlled ball is nudged along
export const BALL_FRICTION = 1.35; // exponential damping, per second
export const BALL_STOP_SPEED = 6;

export const TEAMS = {
  foxes: {
    key: 'foxes',
    name: 'Ember Foxes',
    short: 'FOX',
    shirt: '#e8491d',
    shorts: '#ffffff',
    socks: '#e8491d',
    trim: '#ffd23f',
    attacksRight: true,
  },
  herons: {
    key: 'herons',
    name: 'Harbour Herons',
    short: 'HER',
    shirt: '#1668b4',
    shorts: '#0d2b45',
    socks: '#7ec8ff',
    trim: '#ffffff',
    attacksRight: false,
  },
};

// Formation spots, as fractions of the pitch (0..1 across, 0..1 down),
// for the side attacking right. The other side mirrors them.
export const FORMATION = [
  { role: 'keeper', x: 0.05, y: 0.5 },
  { role: 'defender', x: 0.24, y: 0.22 },
  { role: 'defender', x: 0.24, y: 0.78 },
  { role: 'midfield', x: 0.45, y: 0.32 },
  { role: 'midfield', x: 0.45, y: 0.68 },
  { role: 'forward', x: 0.66, y: 0.5 },
];

// Crowd colours for the stands that ring the pitch.
export const CROWD_COLOURS = ['#ff5d8f', '#ffd23f', '#4fc3f7', '#a5d6a7', '#ce93d8', '#ffcc80', '#f8f8f8'];
