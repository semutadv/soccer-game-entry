// Golden Boot Club — shared tuning constants for the 5-a-side turbo match.
// Every number here is original to this game; tweak one value and the whole
// feel of the match shifts, so keep changes small and playtest after each.

export const PITCH = {
  // Logical canvas size. The canvas scales to the window; the game logic
  // always works in these units so screenshots and play stay identical.
  width: 1280,
  height: 720,
  // The playable grass rectangle, inside the advertising boards.
  marginX: 64,
  marginTop: 96,
  marginBottom: 48,
  // Goal mouth size, in logical pixels.
  goalWidth: 150,
  goalDepth: 26,
};

export const MATCH = {
  // A turbo match: 90 seconds of real play, shown as a 90-minute clock.
  durationSeconds: 90,
  // Seconds the game freezes on the GOAL! banner before kick-off resumes.
  goalCelebrationSeconds: 2.2,
  // Seconds the full-time whistle screen stays before the replay button.
  fullTimeHoldSeconds: 0.6,
};

export const BALL = {
  radius: 9,
  // Friction per second: the ball keeps 1 - friction of its speed each second.
  friction: 0.55,
  maxSpeed: 780,
  // How hard a shot leaves the foot, and how hard a pass does.
  shotPower: 740,
  passPower: 430,
  // A dribble touch keeps the ball glued just ahead of the carrier.
  dribbleDistance: 26,
};

export const PLAYER = {
  radius: 15,
  // Top speed of a sprinting outfield player, logical px per second.
  runSpeed: 235,
  // Keepers are a little slower but start closer to their goal.
  keeperSpeed: 195,
  // Acceleration: how fast a player reaches top speed.
  accel: 1500,
  // How close the ball must be to count as controlled.
  controlRadius: 24,
  // A tackle steals the ball when the defender gets this close to the carrier.
  tackleRadius: 22,
  // Cooldown between two shots from the same player, in seconds.
  shootCooldown: 0.45,
  passCooldown: 0.3,
};

export const TEAMS = {
  home: {
    name: 'Golden Boot',
    short: 'GBC',
    // Warm ember red shirts, gold trim, white shorts.
    shirt: '#e23b2e',
    shirtDark: '#a81f16',
    trim: '#ffc93c',
    shorts: '#f5f1e6',
    socks: '#e23b2e',
    skinTones: ['#f2c89b', '#c98d5f', '#8d5a3b', '#6e4426'],
    // Home attacks the right-hand goal.
    attacksRight: true,
  },
  away: {
    name: 'Azure Rovers',
    short: 'AZR',
    // Deep sky blue shirts, white trim, navy shorts.
    shirt: '#1f6fd6',
    shirtDark: '#144a94',
    trim: '#ffffff',
    shorts: '#14264a',
    socks: '#1f6fd6',
    skinTones: ['#f2c89b', '#c98d5f', '#8d5a3b', '#6e4426'],
    attacksRight: false,
  },
};

// The hoardings around the pitch: invented sponsors, bright and cheerful.
export const AD_BOARDS = [
  { text: 'GOLDEN BOOT COLA', bg: '#e23b2e', fg: '#ffffff' },
  { text: 'TURBO CLEATS', bg: '#ffc93c', fg: '#14264a' },
  { text: 'PIXEL SPORTS', bg: '#1f6fd6', fg: '#ffffff' },
  { text: 'SUNNY SIDE FC', bg: '#22a06b', fg: '#ffffff' },
  { text: 'MEGA BALL CO.', bg: '#7c3aed', fg: '#ffffff' },
  { text: 'FRESH LIME SODA', bg: '#84cc16', fg: '#14264a' },
  { text: 'NORTH STAND CAFE', bg: '#f97316', fg: '#ffffff' },
  { text: 'QUICK PASS TAXI', bg: '#0ea5e9', fg: '#ffffff' },
];

// Roles for a 5-a-side side: one keeper, two defenders, two attackers.
export const FORMATION = [
  { role: 'keeper', x: 0.06, y: 0.5 },
  { role: 'defender', x: 0.28, y: 0.28 },
  { role: 'defender', x: 0.28, y: 0.72 },
  { role: 'attacker', x: 0.48, y: 0.32 },
  { role: 'attacker', x: 0.48, y: 0.68 },
];
