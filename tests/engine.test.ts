/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

interface MathQuestion {
  a: number;
  b: number;
  op: '×' | '÷' | '+' | '-';
  answer: number;
  expr: string;
  equationFull: string;
  signature: string;
  choices: [number, number, number];
  correctLane: 0 | 1 | 2;
  isBoss?: boolean;
}

interface RunState {
  mode: string;
  difficulty: string;
  pace: string;
  score: number;
  bonusScore: number;
  coinsEarned: number;
  streak: number;
  maxStreak: number;
  lives: number;
  maxLives: number;
  shieldActive: boolean;
  doubleCoinsActive: boolean;
  doubleJumpActive: boolean;
  startMagnetActive: boolean;
  startSlowmoActive: boolean;
  answeredCount: number;
  correctCount: number;
  obstaclesDodged: number;
  mistakes: Array<{ expr: string; correctAnswer: number; pickedAnswer: number }>;
  isGameOver: boolean;
}

interface BadgeDef {
  id: string;
  title: string;
  desc: string;
  stat: 'totalCorrect' | 'bestStreak' | 'obstaclesDodged';
  target: number;
  icon: string;
}

interface ShopOutfit {
  id: string;
  kind?: string;
  name: string;
  desc: string;
  price: number;
  tunic: string;
  hat: string;
  scarf: string;
  accent: string;
}

interface ShopAccessory {
  id: string;
  name: string;
  desc: string;
  price: number;
  color: string;
}

interface ShopCompanion {
  id: string;
  name: string;
  desc: string;
  price: number;
  color: string;
}

interface ShopTrail {
  id: string;
  name: string;
  desc: string;
  price: number;
  colors: string[];
  shape: string;
}

type PowerupId =
  | 'shield'
  | 'double_coins'
  | 'extra_heart'
  | 'coin_magnet'
  | 'sand_hourglass'
  | 'sky_glider';

interface ShopPowerup {
  id: PowerupId;
  name: string;
  desc: string;
  price: number;
  icon: string;
}

interface DailyQuestItem {
  id: string;
  type: string;
  mode: string;
  title: string;
  desc: string;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

interface ProfileStats {
  totalCorrect: number;
  bestStreak: number;
  bestScore: number;
  obstaclesDodged: number;
  runsCompleted: number;
  coins: number;
  ownedOutfits: Record<string, boolean>;
  equippedOutfit: string;
  ownedAccessories: Record<string, boolean>;
  equippedAccessory: string;
  ownedCompanions: Record<string, boolean>;
  equippedCompanion: string;
  ownedTrails: Record<string, boolean>;
  equippedTrail: string;
  powerups: Record<PowerupId, number>;
  armedPowerups: Record<PowerupId, boolean>;
  unlockedBadges: Record<string, number>;
  dailyStreak: { count: number; lastClaimDate: string };
  dailyQuests: { date: string; items: DailyQuestItem[] };
  dailyWheel: { lastSpinDate: string; lastSliceId: string; lastRewardLabel: string };
  monthlyStamps: { monthKey: string; dates: Record<string, boolean> };
  dailyChallenge: { date: string; bestScore: number; attempts: number; firstBonusClaimed: boolean };
}

interface ObstacleDef {
  lane: number;
  type: 'low_hurdle' | 'tall_pillar';
  z: number;
  resolved: boolean;
  hit: boolean;
}

interface BiomeDef {
  id: string;
  name: string;
}

interface CoinDef {
  lane: number;
  laneFloat?: number;
  z: number;
  y: number;
  collected: boolean;
}

interface BoostDef {
  type: 'magnet' | 'slowmo' | 'score_x2';
  lane: number;
  z: number;
  y: number;
  collected: boolean;
}

interface JumpPadDef {
  lane: number;
  z: number;
  triggered: boolean;
}

interface RollingBoulderDef {
  startLane: number;
  targetLane: number;
  laneFloat: number;
  startZ: number;
  z: number;
  rot: number;
  resolved: boolean;
  hit: boolean;
}

interface EngineAPI {
  BIOMES: BiomeDef[];
  WEATHERS: Record<string, { type: string; name: string }>;
  BADGES: BadgeDef[];
  SHOP_OUTFITS: ShopOutfit[];
  SHOP_ACCESSORIES: ShopAccessory[];
  SHOP_COMPANIONS: ShopCompanion[];
  SHOP_TRAILS: ShopTrail[];
  SHOP_POWERUPS: ShopPowerup[];
  DAILY_STREAK_REWARDS: Array<{ day: number; coins: number; label: string; isChest: boolean }>;
  LUCKY_WHEEL_SLICES: Array<{
    id: string;
    label: string;
    shortLabel: string;
    kind: 'coins' | 'powerup';
    powerupId?: 'shield' | 'double_coins' | 'extra_heart';
    value: number;
    weight: number;
  }>;
  MYSTERY_BOX_PRICE: number;
  generateQuestion: (
    mode: string,
    difficulty: string,
    prevSignature?: string,
    prevCorrectLane?: number,
    rng?: () => number,
    opts?: { isBoss?: boolean }
  ) => MathQuestion;
  getStreakMultiplier: (streak: number) => number;
  getBiomeForCorrectCount: (correctCount: number) => { index: number; biome: BiomeDef };
  getWeatherForBiome: (
    biomeId: string,
    elapsedSeconds: number
  ) => { type: string; name: string; intensity: number; gustFactor: number };
  createInitialRunState: (
    config: { mode?: string; difficulty?: string; pace?: string },
    runMods?: {
      shieldActive?: boolean;
      doubleCoinsActive?: boolean;
      extraHeartActive?: boolean;
      startMagnetActive?: boolean;
      startSlowmoActive?: boolean;
      doubleJumpActive?: boolean;
    }
  ) => RunState;
  resolveGateAnswer: (
    runState: RunState,
    question: MathQuestion,
    chosenLane: number,
    opts?: { scoreBoostActive?: boolean; coinMultiplier?: number }
  ) => {
    nextState: RunState;
    isCorrect: boolean;
    isBoss?: boolean;
    heartRestored?: boolean;
    pointsEarned: number;
    coinsGained: number;
    shieldUsed: boolean;
    multiplier: number;
    pickedValue: number;
  };
  computeAccuracy: (correctCount: number, answeredCount: number) => number;
  getGateApproachDuration: (pace: string, correctCount: number) => number;
  createDefaultProfileStats: () => ProfileStats;
  cloneProfile: (stats: Partial<ProfileStats> | ProfileStats) => ProfileStats;
  purchaseShopItem: (
    profileStats: ProfileStats,
    itemId: string
  ) => {
    ok: boolean;
    reason?: string;
    kind?: 'outfit' | 'accessory' | 'companion' | 'trail' | 'powerup';
    nextProfile: ProfileStats;
    item: ShopOutfit | ShopAccessory | ShopCompanion | ShopTrail | ShopPowerup | null;
  };
  equipGearSlot: (
    profileStats: ProfileStats,
    slot: 'outfit' | 'accessory' | 'companion' | 'trail',
    itemId: string
  ) => { ok: boolean; nextProfile: ProfileStats };
  equipOutfit: (
    profileStats: ProfileStats,
    outfitId: string
  ) => { ok: boolean; nextProfile: ProfileStats };
  togglePowerupArm: (profileStats: ProfileStats, powerupId: string) => ProfileStats;
  consumeArmedPowerupsForRun: (profileStats: ProfileStats) => {
    nextProfile: ProfileStats;
    runMods: {
      shieldActive: boolean;
      doubleCoinsActive: boolean;
      extraHeartActive: boolean;
      startMagnetActive: boolean;
      startSlowmoActive: boolean;
      doubleJumpActive: boolean;
    };
  };
  getOutfitDef: (outfitId: string) => ShopOutfit;
  getAccessoryDef: (accId: string) => ShopAccessory;
  getCompanionDef: (compId: string) => ShopCompanion;
  getTrailDef: (trailId: string) => ShopTrail;
  evaluateBadgeUnlocks: (
    profileStats: ProfileStats,
    nowMs?: number
  ) => { nextProfile: ProfileStats; newlyUnlocked: BadgeDef[] };
  getBadgeProgress: (
    badge: BadgeDef,
    profileStats: ProfileStats
  ) => { current: number; target: number; pct: number; unlocked: boolean };
  createObstaclesForSegment: (correctCount: number, rng?: () => number) => ObstacleDef[];
  createSegmentPickups: (
    obstacles: ObstacleDef[],
    correctCount: number,
    rng?: () => number
  ) => { coins: CoinDef[]; aerialCoins: CoinDef[]; boosts: BoostDef[]; jumpPads: JumpPadDef[] };
  resolveObstacleCollision: (
    runState: RunState,
    obstacle: ObstacleDef,
    playerLaneFloat: number,
    playerJumpY: number
  ) => {
    status: 'none' | 'dodged' | 'hit' | 'shield_blocked';
    jumped?: boolean;
    bonus: number;
    nextState: RunState;
  };
  createRollingBoulderForSegment: (
    obstacles: ObstacleDef[],
    correctCount: number,
    rng?: () => number
  ) => RollingBoulderDef[];
  resolveBoulderCollision: (
    runState: RunState,
    boulder: RollingBoulderDef,
    playerLaneFloat: number
  ) => {
    status: 'none' | 'dodged' | 'hit' | 'shield_blocked';
    bonus: number;
    nextState: RunState;
  };
  createSeededRng: (seedInt: number) => () => number;
  stampMonthlyDate: (profileStats: ProfileStats, dateKey?: string) => ProfileStats;
  getMonthCalendarGrid: (dateKey?: string) => {
    monthKey: string;
    monthName: string;
    year: number;
    daysInMonth: number;
    firstWeekday: number;
    cells: Array<{ day: number; dateKey: string } | null>;
  };
  getMonthlyStampSummary: (
    profileStats: ProfileStats,
    todayKey?: string
  ) => {
    monthKey: string;
    stampedDates: Record<string, boolean>;
    totalStamps: number;
    stampedToday: boolean;
    milestones: number[];
  };
  getDailyStreakStatus: (
    profileStats: ProfileStats,
    todayKey?: string
  ) => {
    canClaim: boolean;
    claimedToday: boolean;
    currentCount: number;
    nextDay: number;
    reward: { day: number; coins: number; label: string; isChest: boolean };
    streakBroken: boolean;
  };
  claimDailyStreak: (
    profileStats: ProfileStats,
    todayKey?: string,
    rng?: () => number
  ) => {
    ok: boolean;
    reason?: string;
    day?: number;
    coinsAwarded?: number;
    isChest?: boolean;
    chestPowerupId?: 'shield' | 'double_coins' | 'extra_heart' | null;
    nextProfile: ProfileStats;
  };
  ensureDailyQuestsForDate: (profileStats: ProfileStats, todayKey?: string) => ProfileStats;
  applyDailyQuestEvent: (
    profileStats: ProfileStats,
    todayKey: string,
    event: {
      correctDelta?: number;
      mode?: string;
      streakNow?: number;
      bossClearedDelta?: number;
      dailyChallengeGatesDelta?: number;
      obstaclesDelta?: number;
      trackCoinsDelta?: number;
      runCompletedDelta?: number;
    }
  ) => { nextProfile: ProfileStats; newlyCompleted: DailyQuestItem[] };
  claimDailyQuestReward: (
    profileStats: ProfileStats,
    todayKey: string,
    questId: string
  ) => {
    ok: boolean;
    reason?: string;
    coinsAwarded?: number;
    quest?: DailyQuestItem;
    allClaimed?: boolean;
    nextProfile: ProfileStats;
  };
  getDailyWheelStatus: (
    profileStats: ProfileStats,
    todayKey?: string
  ) => {
    unlocked: boolean;
    spunToday: boolean;
    canSpin: boolean;
    claimedQuestsCount: number;
    completedQuestsCount: number;
    totalQuestsCount: number;
    lastRewardLabel: string;
  };
  spinDailyWheel: (
    profileStats: ProfileStats,
    todayKey?: string,
    rng?: () => number
  ) => {
    ok: boolean;
    reason?: string;
    sliceIndex?: number;
    slice?: { id: string; label: string; kind: 'coins' | 'powerup'; powerupId?: string; value: number };
    nextProfile: ProfileStats;
  };
  openShopMysteryBox: (
    profileStats: ProfileStats,
    rng?: () => number
  ) => {
    ok: boolean;
    reason?: string;
    kind?: string;
    title?: string;
    coinsAdded?: number;
    powerupsAdded?: Record<string, number>;
    outfitUnlocked?: ShopOutfit | null;
    nextProfile: ProfileStats;
  };
  getDailyChallengeConfig: (todayKey?: string) => {
    date: string;
    seed: number;
    title: string;
    mode: string;
    difficulty: string;
    pace: string;
    coinMultiplier: number;
    completionGateTarget: number;
    completionBonusCoins: number;
  };
  recordDailyChallengeResult: (
    profileStats: ProfileStats,
    todayKey: string,
    totalScore: number,
    gatesCleared: number
  ) => {
    nextProfile: ProfileStats;
    isNewDailyBest: boolean;
    completionBonusAwarded: number;
    dailyBestScore: number;
    attempts: number;
    firstBonusClaimed: boolean;
  };
  getPendingDailyCount: (profileStats: ProfileStats, todayKey?: string) => number;
  createTrackCurveForSegment: (
    segmentIndex: number,
    prevCurveDir?: number,
    rng?: () => number
  ) => { segmentIndex: number; dir: number; strength: number; targetCurvature: number };
  evaluateTrackCurveOffset: (curvature: number, wz: number) => number;
  evaluateTrackCurveSlope: (curvature: number, wz: number) => number;
}

function loadEngineFromIndexHtml(): EngineAPI {
  const htmlPath = path.resolve(process.cwd(), 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const startMarker = '// === PURE_ENGINE_START ===';
  const endMarker = '// === PURE_ENGINE_END ===';
  const startIdx = html.indexOf(startMarker);
  const endIdx = html.indexOf(endMarker);
  assert.ok(startIdx !== -1 && endIdx !== -1 && endIdx > startIdx, 'Engine markers must exist in index.html');
  const code = html.slice(startIdx, endIdx + endMarker.length);
  const sandbox: { globalThis?: Record<string, unknown>; __MATH_RUNNER_ENGINE__?: EngineAPI } = {};
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox);
  assert.ok(sandbox.__MATH_RUNNER_ENGINE__, 'Engine API should attach to globalThis');
  return sandbox.__MATH_RUNNER_ENGINE__;
}

const Engine = loadEngineFromIndexHtml();

test('multiplication questions obey 20 / 100 / 200 range bounds and produce 3 unique choices', () => {
  for (let i = 0; i < 100; i++) {
    const qEasy = Engine.generateQuestion('mul', 'easy');
    assert.equal(qEasy.op, '×');
    assert.equal(qEasy.answer, qEasy.a * qEasy.b);
    assert.ok(qEasy.answer >= 1 && qEasy.answer <= 20, `Easy mul answer out of 20 range: ${qEasy.equationFull}`);
    assert.match(qEasy.expr, /^\d+ × \d+ = \?$/);
    assert.equal(qEasy.choices.length, 3);
    assert.equal(new Set(qEasy.choices).size, 3);
    assert.equal(qEasy.choices[qEasy.correctLane], qEasy.answer);
    assert.ok(Array.from(qEasy.choices).every((c) => Number.isInteger(c) && c >= 0 && c <= 20));
  }

  for (let i = 0; i < 120; i++) {
    const qMed = Engine.generateQuestion('mul', 'medium');
    assert.equal(qMed.op, '×');
    assert.equal(qMed.answer, qMed.a * qMed.b);
    assert.ok(qMed.a >= 2 && qMed.a <= 10 && qMed.b >= 2 && qMed.b <= 10);
    assert.ok(qMed.answer >= 4 && qMed.answer <= 100);
    assert.match(qMed.expr, /^\d+ × \d+ = \?$/);
    assert.ok(Array.from(qMed.choices).every((c) => Number.isInteger(c) && c >= 0 && c <= 100));

    const qHard = Engine.generateQuestion('mul', 'hard');
    assert.equal(qHard.op, '×');
    assert.equal(qHard.answer, qHard.a * qHard.b);
    assert.ok(qHard.answer >= 22 && qHard.answer <= 200, `Hard mul answer out of 200 range: ${qHard.equationFull}`);
    assert.match(qHard.expr, /^\d+ × \d+ = \?$/);
    assert.match(qHard.equationFull, /^\d+ × \d+ = \d+$/);
    assert.ok(Array.from(qHard.choices).every((c) => Number.isInteger(c) && c >= 0 && c <= 200));
  }
});

test('addition and subtraction questions obey 20 / 100 / 1000 ranges and never go negative', () => {
  const maxByDiff: Record<string, number> = { easy: 20, medium: 100, hard: 1000 };
  for (const diff of ['easy', 'medium', 'hard']) {
    const limit = maxByDiff[diff];
    for (let i = 0; i < 100; i++) {
      const q = Engine.generateQuestion('addsub', diff);
      assert.ok(q.op === '+' || q.op === '-');
      assert.ok(q.answer >= 0, `Negative answer for ${q.expr}`);
      if (q.op === '+') assert.equal(q.a + q.b, q.answer);
      if (q.op === '-') assert.equal(q.a - q.b, q.answer);
      assert.ok(q.a <= limit && q.b <= limit && q.answer <= limit, `Out of ${limit} range: ${q.equationFull}`);
      assert.match(q.expr, /^\d+ [+-] \d+ = \?$/);
      assert.equal(new Set(q.choices).size, 3);
      assert.equal(q.choices[q.correctLane], q.answer);
      assert.ok(Array.from(q.choices).every((c) => c >= 0 && c <= limit));
    }
  }
});

test('mixed mode covers multiplication, division, addition, and subtraction and respects hard caps', () => {
  const ops = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const q = Engine.generateQuestion('mixed', 'hard');
    ops.add(q.op);
    if (q.op === '×') {
      assert.ok(q.answer <= 200, `Hard mixed mul exceeded 200: ${q.equationFull}`);
    } else if (q.op === '÷') {
      assert.ok(q.a <= 200 && q.answer <= 200, `Hard mixed div exceeded 200: ${q.equationFull}`);
    } else {
      assert.ok(q.a <= 1000 && q.b <= 1000 && q.answer <= 1000);
    }
  }
  assert.ok(ops.has('×'));
  assert.ok(ops.has('÷'));
  assert.ok(ops.has('+'));
  assert.ok(ops.has('-'));
});

test('division mode generates exact whole-number quotients across easy, medium, and hard bounds', () => {
  for (let i = 0; i < 100; i++) {
    const qEasy = Engine.generateQuestion('div', 'easy');
    assert.equal(qEasy.op, '÷');
    assert.equal(qEasy.a, qEasy.b * qEasy.answer);
    assert.ok(qEasy.a <= 20 && qEasy.answer >= 2);
    assert.match(qEasy.expr, /^\d+ ÷ \d+ = \?$/);
    assert.equal(new Set(qEasy.choices).size, 3);
    assert.equal(qEasy.choices[qEasy.correctLane], qEasy.answer);

    const qMed = Engine.generateQuestion('div', 'medium');
    assert.equal(qMed.op, '÷');
    assert.equal(qMed.a, qMed.b * qMed.answer);
    assert.ok(qMed.a <= 100 && qMed.b <= 10 && qMed.answer <= 10);

    const qHard = Engine.generateQuestion('div', 'hard');
    assert.equal(qHard.op, '÷');
    assert.equal(qHard.a, qHard.b * qHard.answer);
    assert.ok(qHard.a <= 200 && qHard.answer >= 2);
  }
});

test('impossible difficulty creates missing-number (?) equations strictly within 0..100', () => {
  for (const mode of ['mul', 'div', 'addsub', 'mixed']) {
    for (let i = 0; i < 60; i++) {
      const q = Engine.generateQuestion(mode, 'impossible');
      assert.ok(q.expr.includes('?'), `Expected unknown '?' in ${q.expr}`);
      assert.ok(q.answer >= 0 && q.answer <= 100, `Impossible answer out of 100: ${q.equationFull}`);
      assert.ok(Array.from(q.choices).every((c) => Number.isInteger(c) && c >= 0 && c <= 100));
      assert.equal(new Set(q.choices).size, 3);
      assert.equal(q.choices[q.correctLane], q.answer);
      const nums = q.equationFull.match(/\d+/g)!.map(Number);
      assert.ok(nums.every((n) => n >= 0 && n <= 100), `Number > 100 in impossible eq: ${q.equationFull}`);
    }
  }
});

test('scoring, coin rewards, streak multipliers, mistakes, and 3-heart game over work accurately', () => {
  let state = Engine.createInitialRunState({ mode: 'mul', difficulty: 'medium', pace: 'normal' });
  assert.equal(state.lives, 3);
  assert.equal(state.score, 0);
  assert.equal(state.coinsEarned, 0);
  assert.equal(state.obstaclesDodged, 0);

  // 3 consecutive correct answers -> streak 3 reaches x2 multiplier
  // Medium basePoints=15, baseCoins=15 -> coins: 15, 15, (15 + 5) = 50 total
  for (let i = 0; i < 3; i++) {
    const q = Engine.generateQuestion('mul', 'medium');
    const res = Engine.resolveGateAnswer(state, q, q.correctLane);
    assert.equal(res.isCorrect, true);
    assert.ok(res.coinsGained > 0);
    state = res.nextState;
  }
  assert.equal(state.streak, 3);
  assert.equal(state.maxStreak, 3);
  assert.equal(state.score, 15 + 15 + 30);
  assert.equal(state.coinsEarned, 15 + 15 + 20);

  // Double coins modifier doubles earned coins per correct answer
  let doubleState = Engine.createInitialRunState(
    { mode: 'mul', difficulty: 'hard', pace: 'normal' },
    { doubleCoinsActive: true }
  );
  const qHard = Engine.generateQuestion('mul', 'hard');
  const doubleRes = Engine.resolveGateAnswer(doubleState, qHard, qHard.correctLane);
  assert.equal(doubleRes.coinsGained, 40); // baseCoins(20) * 2
  assert.equal(doubleRes.nextState.coinsEarned, 40);

  // 1 wrong answer resets streak, deducts 1 life, earns 0 coins, records mistake
  const qWrong = Engine.generateQuestion('mul', 'medium');
  const wrongLane = (qWrong.correctLane + 1) % 3;
  const wrongRes = Engine.resolveGateAnswer(state, qWrong, wrongLane);
  assert.equal(wrongRes.isCorrect, false);
  assert.equal(wrongRes.coinsGained, 0);
  state = wrongRes.nextState;
  assert.equal(state.streak, 0);
  assert.equal(state.maxStreak, 3);
  assert.equal(state.lives, 2);
  assert.equal(state.mistakes.length, 1);
  assert.equal(state.mistakes[0].correctAnswer, qWrong.answer);
  assert.equal(state.mistakes[0].pickedAnswer, qWrong.choices[wrongLane]);
  assert.equal(state.isGameOver, false);

  // 2 more wrong answers trigger game over
  for (let k = 0; k < 2; k++) {
    const q = Engine.generateQuestion('mul', 'medium');
    const lane = (q.correctLane + 1) % 3;
    state = Engine.resolveGateAnswer(state, q, lane).nextState;
  }
  assert.equal(state.lives, 0);
  assert.equal(state.isGameOver, true);
  assert.equal(Engine.computeAccuracy(state.correctCount, state.answeredCount), 50);
});

test('shop purchases, outfit equipping, and powerup run consumption enforce coins and inventory', () => {
  let profile = Engine.createDefaultProfileStats();
  assert.equal(profile.equippedOutfit, 'explorer');
  assert.equal(profile.ownedOutfits.explorer, true);
  assert.equal(profile.coins, 0);

  // Cannot buy outfit without coins
  const brokeRes = Engine.purchaseShopItem(profile, 'pharaoh');
  assert.equal(brokeRes.ok, false);
  assert.equal(brokeRes.reason, 'insufficient_coins');

  // Grant coins and buy Pharaoh outfit (price 40) -> auto-equips
  profile = { ...profile, coins: 120 };
  const buyOutfit = Engine.purchaseShopItem(profile, 'pharaoh');
  assert.equal(buyOutfit.ok, true);
  assert.equal(buyOutfit.kind, 'outfit');
  profile = buyOutfit.nextProfile;
  assert.equal(profile.coins, 80);
  assert.equal(profile.ownedOutfits.pharaoh, true);
  assert.equal(profile.equippedOutfit, 'pharaoh');

  // Duplicate outfit purchase is blocked
  const dupOutfit = Engine.purchaseShopItem(profile, 'pharaoh');
  assert.equal(dupOutfit.ok, false);
  assert.equal(dupOutfit.reason, 'already_owned');

  // Can switch back to explorer and back to pharaoh
  const equipExp = Engine.equipOutfit(profile, 'explorer');
  assert.equal(equipExp.ok, true);
  assert.equal(equipExp.nextProfile.equippedOutfit, 'explorer');
  assert.equal(Engine.getOutfitDef('explorer').id, 'explorer');
  profile = Engine.equipOutfit(equipExp.nextProfile, 'pharaoh').nextProfile;
  assert.equal(profile.equippedOutfit, 'pharaoh');

  // Cannot equip unowned outfit
  const unownedEquip = Engine.equipOutfit(profile, 'star_wizard');
  assert.equal(unownedEquip.ok, false);

  // Buy shield (30) and extra_heart (45) -> 80 - 30 - 45 = 5 coins left
  const buyShield = Engine.purchaseShopItem(profile, 'shield');
  assert.equal(buyShield.ok, true);
  assert.equal(buyShield.kind, 'powerup');
  profile = buyShield.nextProfile;

  const buyHeart = Engine.purchaseShopItem(profile, 'extra_heart');
  assert.equal(buyHeart.ok, true);
  profile = buyHeart.nextProfile;
  assert.equal(profile.coins, 5);
  assert.equal(profile.powerups.shield, 1);
  assert.equal(profile.powerups.extra_heart, 1);

  // Disarm extra_heart before run so only shield is consumed
  profile = Engine.togglePowerupArm(profile, 'extra_heart');
  assert.equal(profile.armedPowerups.extra_heart, false);

  const consumed = Engine.consumeArmedPowerupsForRun(profile);
  assert.equal(consumed.runMods.shieldActive, true);
  assert.equal(consumed.runMods.extraHeartActive, false);
  assert.equal(consumed.runMods.doubleCoinsActive, false);
  assert.equal(consumed.nextProfile.powerups.shield, 0);
  assert.equal(consumed.nextProfile.powerups.extra_heart, 1);

  const runWithShield = Engine.createInitialRunState({ mode: 'mul', difficulty: 'easy' }, consumed.runMods);
  assert.equal(runWithShield.shieldActive, true);
  assert.equal(runWithShield.lives, 3);
});

test('shield absorbs a wrong gate answer or an obstacle hit without losing a heart', () => {
  // 1) Shield absorbs 1 wrong gate answer
  const gatedState = Engine.createInitialRunState(
    { mode: 'mul', difficulty: 'easy', pace: 'normal' },
    { shieldActive: true, extraHeartActive: true }
  );
  assert.equal(gatedState.lives, 4);
  assert.equal(gatedState.maxLives, 4);

  const q = Engine.generateQuestion('mul', 'easy');
  const wrongLane = (q.correctLane + 1) % 3;
  const shieldedGateRes = Engine.resolveGateAnswer(gatedState, q, wrongLane);
  assert.equal(shieldedGateRes.isCorrect, false);
  assert.equal(shieldedGateRes.shieldUsed, true);
  assert.equal(shieldedGateRes.nextState.lives, 4);
  assert.equal(shieldedGateRes.nextState.shieldActive, false);

  // 2) Shield absorbs 1 obstacle hit without deducting heart or resetting streak
  let obstacleState = Engine.createInitialRunState(
    { mode: 'mul', difficulty: 'easy', pace: 'normal' },
    { shieldActive: true }
  );
  obstacleState.streak = 5;
  const blockedRes = Engine.resolveObstacleCollision(
    obstacleState,
    { lane: 1, type: 'tall_pillar', z: 1.0, resolved: false, hit: false },
    1.0,
    0.0
  );
  assert.equal(blockedRes.status, 'shield_blocked');
  assert.equal(blockedRes.nextState.lives, 3);
  assert.equal(blockedRes.nextState.streak, 5);
  assert.equal(blockedRes.nextState.shieldActive, false);
});

test('pace duration scales smoothly as correct answers increase', () => {
  const relaxedStart = Engine.getGateApproachDuration('relaxed', 0);
  const normalStart = Engine.getGateApproachDuration('normal', 0);
  const fastStart = Engine.getGateApproachDuration('fast', 0);
  assert.ok(relaxedStart > normalStart && normalStart > fastStart);

  const normalLater = Engine.getGateApproachDuration('normal', 18);
  assert.ok(normalLater < normalStart);
});

test('badge evaluation unlocks streak, solved, and obstacle milestones once without duplicates', () => {
  assert.equal(Engine.BADGES.length, 8);
  let profile = Engine.createDefaultProfileStats();

  profile.totalCorrect = 1;
  profile.bestStreak = 3;
  const firstEval = Engine.evaluateBadgeUnlocks(profile, 1000);
  assert.deepEqual(
    Array.from(firstEval.newlyUnlocked, (b) => b.id),
    ['first_correct', 'streak_3']
  );
  assert.equal(firstEval.nextProfile.unlockedBadges.first_correct, 1000);
  assert.equal(firstEval.nextProfile.unlockedBadges.streak_3, 1000);

  // Re-evaluating with same stats yields 0 new badges
  const repeatEval = Engine.evaluateBadgeUnlocks(firstEval.nextProfile, 2000);
  assert.equal(repeatEval.newlyUnlocked.length, 0);

  // Reaching high milestones unlocks remaining badges
  const boostedProfile: ProfileStats = {
    ...repeatEval.nextProfile,
    totalCorrect: 55,
    bestStreak: 12,
    obstaclesDodged: 12
  };
  const secondEval = Engine.evaluateBadgeUnlocks(boostedProfile, 3000);
  assert.equal(secondEval.newlyUnlocked.length, 6);
  assert.equal(Object.keys(secondEval.nextProfile.unlockedBadges).length, 8);

  const streak10Badge = Engine.BADGES.find((b) => b.id === 'streak_10')!;
  const progress = Engine.getBadgeProgress(streak10Badge, secondEval.nextProfile);
  assert.equal(progress.unlocked, true);
  assert.equal(progress.current, 10);
  assert.equal(progress.pct, 100);
});

test('track obstacles always leave an open lane and handle dodge, jump, and collisions properly', () => {
  for (let i = 0; i < 80; i++) {
    const obs = Engine.createObstaclesForSegment(i % 12);
    assert.ok(obs.length >= 1 && obs.length <= 2);
    const blockedLanes = new Set(obs.map((o) => o.lane));
    assert.ok(blockedLanes.size < 3, 'Never block all 3 lanes');
    assert.ok(obs.every((o) => o.z >= 54 && o.z <= 66));
    assert.ok(obs.every((o) => o.type === 'low_hurdle' || o.type === 'tall_pillar'));
  }

  let state = Engine.createInitialRunState({ mode: 'mul', difficulty: 'easy', pace: 'normal' });
  state.streak = 4;

  // Dodging in an adjacent lane gives +5 bonus and increments obstaclesDodged
  const dodgeRes = Engine.resolveObstacleCollision(
    state,
    { lane: 1, type: 'tall_pillar', z: 1.5, resolved: false, hit: false },
    0,
    0
  );
  assert.equal(dodgeRes.status, 'dodged');
  assert.equal(dodgeRes.bonus, 5);
  assert.equal(dodgeRes.nextState.obstaclesDodged, 1);
  assert.equal(dodgeRes.nextState.bonusScore, 5);
  state = dodgeRes.nextState;

  // Jumping high over low_hurdle vaults cleanly for +10 bonus
  const jumpRes = Engine.resolveObstacleCollision(
    state,
    { lane: 1, type: 'low_hurdle', z: 1.0, resolved: false, hit: false },
    1.0,
    0.85
  );
  assert.equal(jumpRes.status, 'dodged');
  assert.equal(jumpRes.jumped, true);
  assert.equal(jumpRes.bonus, 10);
  assert.equal(jumpRes.nextState.obstaclesDodged, 2);
  assert.equal(jumpRes.nextState.bonusScore, 15);
  state = jumpRes.nextState;

  // Hitting a tall_pillar even while jumping deducts 1 life and resets streak
  const hitPillarRes = Engine.resolveObstacleCollision(
    state,
    { lane: 2, type: 'tall_pillar', z: 1.0, resolved: false, hit: false },
    2.0,
    0.9
  );
  assert.equal(hitPillarRes.status, 'hit');
  assert.equal(hitPillarRes.nextState.lives, 2);
  assert.equal(hitPillarRes.nextState.streak, 0);
  assert.equal(hitPillarRes.nextState.isGameOver, false);

  // Hitting a low_hurdle on the ground at 1 life triggers Game Over
  state = { ...hitPillarRes.nextState, lives: 1 };
  const fatalRes = Engine.resolveObstacleCollision(
    state,
    { lane: 0, type: 'low_hurdle', z: 0.5, resolved: false, hit: false },
    0.0,
    0.1
  );
  assert.equal(fatalRes.status, 'hit');
  assert.equal(fatalRes.nextState.lives, 0);
  assert.equal(fatalRes.nextState.isGameOver, true);
});

test('expanded 12-character roster supports purchasing and equipping astronaut, robot, cheetah, panda, dragon, knight, unicorn, and dolphin', () => {
  assert.equal(Engine.SHOP_OUTFITS.length, 12);
  const newIds = [
    'astronaut',
    'robot',
    'cheetah',
    'panda',
    'golden_dragon',
    'temple_knight',
    'desert_unicorn',
    'cosmic_dolphin'
  ];
  let profile = { ...Engine.createDefaultProfileStats(), coins: 2000 };
  for (const id of newIds) {
    const def = Engine.getOutfitDef(id);
    assert.equal(def.id, id);
    const buy = Engine.purchaseShopItem(profile, id);
    assert.equal(buy.ok, true);
    assert.equal(buy.kind, 'outfit');
    profile = buy.nextProfile;
    assert.equal(profile.equippedOutfit, id);
    assert.equal(profile.ownedOutfits[id], true);
  }
});

test('biomes cycle day -> night -> treasure every 5 correct answers', () => {
  assert.equal(Engine.BIOMES.length, 3);
  assert.equal(Engine.getBiomeForCorrectCount(0).biome.id, 'day');
  assert.equal(Engine.getBiomeForCorrectCount(4).biome.id, 'day');
  assert.equal(Engine.getBiomeForCorrectCount(5).biome.id, 'night');
  assert.equal(Engine.getBiomeForCorrectCount(9).biome.id, 'night');
  assert.equal(Engine.getBiomeForCorrectCount(10).biome.id, 'treasure');
  assert.equal(Engine.getBiomeForCorrectCount(14).biome.id, 'treasure');
  assert.equal(Engine.getBiomeForCorrectCount(15).biome.id, 'day');
});

test('segment pickups spawn 4-5 coin trails and safe-lane boosts, and score x2 doubles gate points', () => {
  const obstacles: ObstacleDef[] = [
    { lane: 1, type: 'tall_pillar', z: 58, resolved: false, hit: false }
  ];
  for (let i = 0; i < 60; i++) {
    const pickups = Engine.createSegmentPickups(obstacles, i % 10);
    assert.ok(pickups.coins.length >= 4 && pickups.coins.length <= 5);
    assert.ok(pickups.coins.every((c) => c.lane >= 0 && c.lane <= 2));
    assert.ok(pickups.boosts.every((b) => b.lane !== 1 && (b.type === 'magnet' || b.type === 'slowmo' || b.type === 'score_x2')));
  }

  const state = Engine.createInitialRunState({ mode: 'mul', difficulty: 'easy', pace: 'normal' });
  const q = Engine.generateQuestion('mul', 'easy');
  const boosted = Engine.resolveGateAnswer(state, q, q.correctLane, { scoreBoostActive: true });
  assert.equal(boosted.isCorrect, true);
  assert.equal(boosted.pointsEarned, 20); // easy basePoints(10) * 2
});

test('boss gates generate 2-step equations, award x2 points, x3 coins, and heal 1 heart', () => {
  const qBoss = Engine.generateQuestion('mixed', 'medium', undefined, undefined, undefined, { isBoss: true });
  assert.equal(qBoss.isBoss, true);
  assert.ok(qBoss.expr.includes('(') && qBoss.expr.includes(')'));
  assert.equal(new Set(qBoss.choices).size, 3);
  assert.equal(qBoss.choices[qBoss.correctLane], qBoss.answer);

  let wounded = Engine.createInitialRunState({ mode: 'mixed', difficulty: 'medium', pace: 'normal' });
  wounded = { ...wounded, lives: 2 };
  const bossOutcome = Engine.resolveGateAnswer(wounded, qBoss, qBoss.correctLane);
  assert.equal(bossOutcome.isCorrect, true);
  assert.equal(bossOutcome.isBoss, true);
  assert.equal(bossOutcome.pointsEarned, 30); // medium basePoints(15) * 2
  assert.equal(bossOutcome.coinsGained, 45); // medium baseCoins(15) * 3
  assert.equal(bossOutcome.heartRestored, true);
  assert.equal(bossOutcome.nextState.lives, 3);
});

test('jump pads spawn aerial coin arcs and rolling boulders resolve dodge, shield block, and hit', () => {
  let sawJumpPad = false;
  for (let i = 0; i < 60; i++) {
    const pickups = Engine.createSegmentPickups([], 5, () => 0.1);
    if (pickups.jumpPads.length > 0) {
      sawJumpPad = true;
      assert.equal(pickups.aerialCoins.length, 4);
      assert.ok(pickups.aerialCoins.every((c) => c.y >= 1.4));
      break;
    }
  }
  assert.ok(sawJumpPad, 'Should spawn jump pad with aerial coin arc when no low hurdle');

  const boulders = Engine.createRollingBoulderForSegment([], 5, () => 0.1);
  assert.equal(boulders.length, 1);
  const boulder = boulders[0];
  assert.ok(boulder.startLane === 0 || boulder.startLane === 2);

  let state = Engine.createInitialRunState({ mode: 'mul', difficulty: 'easy', pace: 'normal' }, { shieldActive: true });
  const testBoulder: RollingBoulderDef = {
    startLane: 0,
    targetLane: 1,
    laneFloat: 1.0,
    startZ: 84,
    z: 1.2,
    rot: 0,
    resolved: false,
    hit: false
  };

  // Dodging in lane 2 gives +10 bonus
  const dodgeB = Engine.resolveBoulderCollision(state, testBoulder, 2.0);
  assert.equal(dodgeB.status, 'dodged');
  assert.equal(dodgeB.bonus, 10);
  assert.equal(dodgeB.nextState.obstaclesDodged, 1);

  // Shield blocks boulder hit without losing heart
  const shieldB = Engine.resolveBoulderCollision(dodgeB.nextState, testBoulder, 1.0);
  assert.equal(shieldB.status, 'shield_blocked');
  assert.equal(shieldB.nextState.lives, 3);
  assert.equal(shieldB.nextState.shieldActive, false);

  // Unshielded boulder hit costs 1 life
  const hitB = Engine.resolveBoulderCollision(shieldB.nextState, testBoulder, 1.0);
  assert.equal(hitB.status, 'hit');
  assert.equal(hitB.nextState.lives, 2);
});

test('dynamic weather maps day sandstorm, star oasis meteor shower, and treasure embers with smooth intensity bounds', () => {
  const dayW = Engine.getWeatherForBiome('day', 2.5);
  assert.equal(dayW.type, 'sandstorm');
  assert.ok(dayW.intensity >= 0.4 && dayW.intensity <= 1);
  assert.ok(dayW.gustFactor >= 0 && dayW.gustFactor <= 1);

  const nightW = Engine.getWeatherForBiome('night', 7.0);
  assert.equal(nightW.type, 'meteor_shower');
  assert.ok(nightW.intensity >= 0.4 && nightW.intensity <= 1);

  const treasureW = Engine.getWeatherForBiome('treasure', 14.0);
  assert.equal(treasureW.type, 'golden_embers');
  assert.ok(treasureW.intensity >= 0.4 && treasureW.intensity <= 1);
});

test('daily 7-day streak escalates coins, awards day-7 chest, loops to day 1, and resets on missed day', () => {
  let profile = Engine.createDefaultProfileStats();
  const expectedCoins = [25, 40, 60, 85, 115, 150, 250];

  for (let day = 1; day <= 7; day++) {
    const dateKey = `2026-12-0${day}`;
    const statusBefore = Engine.getDailyStreakStatus(profile, dateKey);
    assert.equal(statusBefore.canClaim, true);
    assert.equal(statusBefore.nextDay, day);

    const claim = Engine.claimDailyStreak(profile, dateKey, () => 0.1);
    assert.equal(claim.ok, true);
    assert.equal(claim.day, day);
    assert.equal(claim.coinsAwarded, expectedCoins[day - 1]);
    assert.equal(claim.isChest, day === 7);
    profile = claim.nextProfile;

    // Duplicate same-day claim must fail
    const dup = Engine.claimDailyStreak(profile, dateKey);
    assert.equal(dup.ok, false);
    assert.equal(dup.reason, 'already_claimed');
  }

  // Day 7 chest grants 1 powerup + total coins sum + auto-stamps dates
  const totalPowerups = profile.powerups.shield + profile.powerups.double_coins + profile.powerups.extra_heart;
  assert.equal(totalPowerups, 1);
  assert.equal(profile.coins, 25 + 40 + 60 + 85 + 115 + 150 + 250);
  assert.equal(profile.monthlyStamps.dates['2026-12-07'], true);

  // Day 8 consecutive claim loops back to Day 1
  const day8 = Engine.claimDailyStreak(profile, '2026-12-08');
  assert.equal(day8.ok, true);
  assert.equal(day8.day, 1);
  assert.equal(day8.coinsAwarded, 25);

  // Skipping a day resets streak back to Day 1 with streakBroken=true
  const skippedStatus = Engine.getDailyStreakStatus(day8.nextProfile, '2026-12-10');
  assert.equal(skippedStatus.streakBroken, true);
  assert.equal(skippedStatus.nextDay, 1);
  const afterSkip = Engine.claimDailyStreak(day8.nextProfile, '2026-12-10');
  assert.equal(afterSkip.ok, true);
  assert.equal(afterSkip.day, 1);
});

test('daily quests seed deterministically, update progress across event types, and require manual claim', () => {
  const today = '2026-12-14';
  let profile = Engine.ensureDailyQuestsForDate(Engine.createDefaultProfileStats(), today);
  const profileCopy = Engine.ensureDailyQuestsForDate(Engine.createDefaultProfileStats(), today);
  assert.equal(profile.dailyQuests.items.length, 3);
  assert.deepEqual(profile.dailyQuests.items, profileCopy.dailyQuests.items);

  // Incomplete quest claim must fail
  const firstId = profile.dailyQuests.items[0].id;
  const incompleteClaim = Engine.claimDailyQuestReward(profile, today, firstId);
  assert.equal(incompleteClaim.ok, false);
  assert.equal(incompleteClaim.reason, 'incomplete');

  // Test all quest event types via explicit quest list to cover every branch deterministically
  profile.dailyQuests.items = [
    { id: 'q1', type: 'correct_total', mode: '', title: 'A', desc: 'A', target: 3, progress: 0, reward: 30, claimed: false },
    { id: 'q2', type: 'boss_clear', mode: '', title: 'B', desc: 'B', target: 1, progress: 0, reward: 55, claimed: false },
    { id: 'q3', type: 'runs_completed', mode: '', title: 'C', desc: 'C', target: 2, progress: 0, reward: 40, claimed: false }
  ];

  let evRes = Engine.applyDailyQuestEvent(profile, today, {
    correctDelta: 3,
    bossClearedDelta: 1,
    runCompletedDelta: 2
  });
  assert.equal(evRes.newlyCompleted.length, 3);
  profile = evRes.nextProfile;
  assert.equal(Engine.getPendingDailyCount(profile, today), 4); // 1 streak + 3 ready quests (wheel locked until claimed)

  const c1 = Engine.claimDailyQuestReward(profile, today, 'q1');
  assert.equal(c1.ok, true);
  assert.equal(c1.coinsAwarded, 30);
  assert.equal(c1.allClaimed, false);

  const dupClaim = Engine.claimDailyQuestReward(c1.nextProfile, today, 'q1');
  assert.equal(dupClaim.ok, false);
  assert.equal(dupClaim.reason, 'already_claimed');

  const c2 = Engine.claimDailyQuestReward(c1.nextProfile, today, 'q2');
  const c3 = Engine.claimDailyQuestReward(c2.nextProfile, today, 'q3');
  assert.equal(c3.ok, true);
  assert.equal(c3.allClaimed, true);
  assert.equal(c3.nextProfile.coins, 30 + 55 + 40);

  // Next day automatically refreshes quests
  const tomorrow = Engine.ensureDailyQuestsForDate(c3.nextProfile, '2026-12-15');
  assert.equal(tomorrow.dailyQuests.date, '2026-12-15');
  assert.equal(tomorrow.dailyQuests.items.every((q) => q.progress === 0 && !q.claimed), true);
});

test('daily lucky wheel unlocks only after claiming all 3 quests and allows 1 spin per day', () => {
  const today = '2026-12-14';
  let profile = Engine.ensureDailyQuestsForDate(Engine.createDefaultProfileStats(), today);
  profile.dailyQuests.items = [
    { id: 'q1', type: 'correct_total', mode: '', title: 'A', desc: 'A', target: 1, progress: 1, reward: 20, claimed: false },
    { id: 'q2', type: 'max_streak', mode: '', title: 'B', desc: 'B', target: 2, progress: 2, reward: 20, claimed: false },
    { id: 'q3', type: 'track_coins', mode: '', title: 'C', desc: 'C', target: 1, progress: 1, reward: 20, claimed: false }
  ];

  // Locked before claiming all 3
  const lockedStatus = Engine.getDailyWheelStatus(profile, today);
  assert.equal(lockedStatus.unlocked, false);
  assert.equal(lockedStatus.canSpin, false);
  assert.equal(Engine.spinDailyWheel(profile, today).reason, 'locked');

  profile = Engine.claimDailyQuestReward(profile, today, 'q1').nextProfile;
  profile = Engine.claimDailyQuestReward(profile, today, 'q2').nextProfile;
  profile = Engine.claimDailyQuestReward(profile, today, 'q3').nextProfile;

  const readyStatus = Engine.getDailyWheelStatus(profile, today);
  assert.equal(readyStatus.unlocked, true);
  assert.equal(readyStatus.canSpin, true);

  // Spin with high roll targeting jackpot_180 (last slice)
  const spinRes = Engine.spinDailyWheel(profile, today, () => 0.99);
  assert.equal(spinRes.ok, true);
  assert.equal(spinRes.slice!.id, 'jackpot_180');
  assert.equal(spinRes.nextProfile.coins, 60 + 180);

  // Second spin same day is blocked
  const afterStatus = Engine.getDailyWheelStatus(spinRes.nextProfile, today);
  assert.equal(afterStatus.spunToday, true);
  assert.equal(afterStatus.canSpin, false);
  assert.equal(Engine.spinDailyWheel(spinRes.nextProfile, today).reason, 'already_spun');
});

test('monthly temple stamps calendar aligns dates, deduplicates stamps, and resets across months', () => {
  const grid = Engine.getMonthCalendarGrid('2026-12-14');
  assert.equal(grid.monthKey, '2026-12');
  assert.equal(grid.daysInMonth, 31);
  assert.equal(grid.firstWeekday, new Date(2026, 11, 1).getDay());
  assert.equal(grid.cells.length, grid.firstWeekday + 31);

  let profile = Engine.createDefaultProfileStats();
  profile = Engine.stampMonthlyDate(profile, '2026-12-03');
  profile = Engine.stampMonthlyDate(profile, '2026-12-03'); // duplicate ignored
  profile = Engine.stampMonthlyDate(profile, '2026-12-14');

  const summary = Engine.getMonthlyStampSummary(profile, '2026-12-14');
  assert.equal(summary.totalStamps, 2);
  assert.equal(summary.stampedToday, true);
  assert.deepEqual(Array.from(summary.milestones), [5, 12, 20]);

  // Moving to next month starts clean stamps map
  const nextMonthProfile = Engine.stampMonthlyDate(profile, '2027-01-01');
  const janSummary = Engine.getMonthlyStampSummary(nextMonthProfile, '2027-01-01');
  assert.equal(janSummary.monthKey, '2027-01');
  assert.equal(janSummary.totalStamps, 1);
});

test('shop mystery box enforces coin price, unlocks rare gear across catalogs, handles collector fallback, and grants bundles', () => {
  const broke = Engine.openShopMysteryBox(Engine.createDefaultProfileStats());
  assert.equal(broke.ok, false);
  assert.equal(broke.reason, 'insufficient_coins');

  // Roll < 0.25 unlocks an unowned permanent item and auto-equips it
  const rich = { ...Engine.createDefaultProfileStats(), coins: 300 };
  const outfitBox = Engine.openShopMysteryBox(rich, () => 0.05);
  assert.equal(outfitBox.ok, true);
  assert.equal(outfitBox.kind, 'outfit');
  assert.ok(outfitBox.outfitUnlocked);
  assert.equal(outfitBox.nextProfile.coins, 300 - Engine.MYSTERY_BOX_PRICE);
  assert.equal(outfitBox.nextProfile.equippedOutfit, outfitBox.outfitUnlocked!.id);

  // When all outfits are owned, roll < 0.25 can drop an accessory/companion/trail
  const allOutfitsOwned: Record<string, boolean> = {};
  for (const o of Engine.SHOP_OUTFITS) allOutfitsOwned[o.id] = true;
  const gearDrop = Engine.openShopMysteryBox({ ...rich, ownedOutfits: allOutfitsOwned }, () => 0.05);
  assert.equal(gearDrop.ok, true);
  assert.equal(gearDrop.kind, 'accessory');
  assert.notEqual(gearDrop.nextProfile.equippedAccessory, 'none');

  // If all permanent gear across all 4 catalogs are owned, roll < 0.25 grants collector fallback (80 coins + shield)
  const allAccOwned: Record<string, boolean> = {};
  for (const a of Engine.SHOP_ACCESSORIES) allAccOwned[a.id] = true;
  const allCompOwned: Record<string, boolean> = {};
  for (const c of Engine.SHOP_COMPANIONS) allCompOwned[c.id] = true;
  const allTrailOwned: Record<string, boolean> = {};
  for (const t of Engine.SHOP_TRAILS) allTrailOwned[t.id] = true;
  const collectorProfile = {
    ...rich,
    ownedOutfits: allOutfitsOwned,
    ownedAccessories: allAccOwned,
    ownedCompanions: allCompOwned,
    ownedTrails: allTrailOwned,
    coins: 100
  };
  const fallbackBox = Engine.openShopMysteryBox(collectorProfile, () => 0.05);
  assert.equal(fallbackBox.ok, true);
  assert.equal(fallbackBox.coinsAdded, 80);
  assert.equal(fallbackBox.nextProfile.coins, 100 - Engine.MYSTERY_BOX_PRICE + 80);
  assert.equal(fallbackBox.nextProfile.powerups.shield, 1);

  // Roll 0.25..0.60 grants 2 powerups bundle across all 6 powerups
  const bundleBox = Engine.openShopMysteryBox({ ...rich, coins: 100 }, () => 0.4);
  assert.equal(bundleBox.ok, true);
  assert.equal(bundleBox.kind, 'powerup_bundle');
  assert.equal(bundleBox.nextProfile.coins, 100 - Engine.MYSTERY_BOX_PRICE);
  const puTotal = Object.values(bundleBox.nextProfile.powerups).reduce((sum, count) => sum + count, 0);
  assert.equal(puTotal, 2);

  // Roll 0.60..0.85 grants 1 powerup + 30 coins
  const mixedBox = Engine.openShopMysteryBox({ ...rich, coins: 100 }, () => 0.72);
  assert.equal(mixedBox.ok, true);
  assert.equal(mixedBox.kind, 'mixed');
  assert.equal(mixedBox.coinsAdded, 30);
  assert.equal(mixedBox.nextProfile.coins, 100 - Engine.MYSTERY_BOX_PRICE + 30);

  // Roll >= 0.85 grants 110-coin jackpot
  const jackpotBox = Engine.openShopMysteryBox({ ...rich, coins: 100 }, () => 0.92);
  assert.equal(jackpotBox.ok, true);
  assert.equal(jackpotBox.kind, 'coins');
  assert.equal(jackpotBox.coinsAdded, 110);
  assert.equal(jackpotBox.nextProfile.coins, 100 - Engine.MYSTERY_BOX_PRICE + 110);
});

test('daily challenge generates deterministic config/rng, applies x1.5 coins, and awards completion bonus once', () => {
  const today = '2026-12-14';
  const cfgA = Engine.getDailyChallengeConfig(today);
  const cfgB = Engine.getDailyChallengeConfig(today);
  assert.deepEqual(cfgA, cfgB);
  assert.equal(cfgA.coinMultiplier, 1.5);
  assert.equal(cfgA.completionGateTarget, 5);
  assert.equal(cfgA.completionBonusCoins, 40);

  const rng1 = Engine.createSeededRng(cfgA.seed);
  const rng2 = Engine.createSeededRng(cfgB.seed);
  assert.deepEqual([rng1(), rng1(), rng1()], [rng2(), rng2(), rng2()]);

  const state = Engine.createInitialRunState({ mode: cfgA.mode, difficulty: 'easy', pace: cfgA.pace });
  const q = Engine.generateQuestion('mul', 'easy', undefined, undefined, rng1);
  const gateOutcome = Engine.resolveGateAnswer(state, q, q.correctLane, { coinMultiplier: cfgA.coinMultiplier });
  assert.equal(gateOutcome.coinsGained, 15); // 10 * 1.5

  let profile = Engine.createDefaultProfileStats();
  const run1 = Engine.recordDailyChallengeResult(profile, today, 120, 3);
  assert.equal(run1.attempts, 1);
  assert.equal(run1.dailyBestScore, 120);
  assert.equal(run1.isNewDailyBest, true);
  assert.equal(run1.completionBonusAwarded, 0);

  // Reaching >= 5 gates awards +40 bonus once and stamps monthly calendar
  const run2 = Engine.recordDailyChallengeResult(run1.nextProfile, today, 240, 5);
  assert.equal(run2.attempts, 2);
  assert.equal(run2.dailyBestScore, 240);
  assert.equal(run2.completionBonusAwarded, 40);
  assert.equal(run2.firstBonusClaimed, true);
  assert.equal(run2.nextProfile.coins, 40);
  assert.equal(run2.nextProfile.monthlyStamps.dates[today], true);

  // Subsequent runs do not re-award the +40 bonus
  const run3 = Engine.recordDailyChallengeResult(run2.nextProfile, today, 200, 7);
  assert.equal(run3.isNewDailyBest, false);
  assert.equal(run3.dailyBestScore, 240);
  assert.equal(run3.completionBonusAwarded, 0);
  assert.equal(run3.nextProfile.coins, 40);
});

test('track curves alternate sweeping bends per segment and stay zeroed at player plane', () => {
  const rngA = Engine.createSeededRng(4242);
  const rngB = Engine.createSeededRng(4242);
  let prevDir = 1;
  for (let i = 0; i < 12; i++) {
    const cA = Engine.createTrackCurveForSegment(i, prevDir, rngA);
    const cB = Engine.createTrackCurveForSegment(i, prevDir, rngB);
    assert.deepEqual(cA, cB);
    assert.ok(cA.dir === -1 || cA.dir === 1);
    assert.ok(cA.strength >= 0.65 && cA.strength <= 1.1);
    assert.equal(cA.targetCurvature, cA.dir * cA.strength);
    prevDir = cA.dir;
  }

  // Flip occurs cleanly when roll < 0.78
  const flipped = Engine.createTrackCurveForSegment(3, 1, () => 0.2);
  assert.equal(flipped.dir, -1);

  // Curve offset is 0 at or behind player (z <= 0), symmetric, and increases smoothly with z
  assert.equal(Engine.evaluateTrackCurveOffset(0.9, 0), 0);
  assert.equal(Engine.evaluateTrackCurveOffset(-0.9, -2), 0);
  const d20 = Engine.evaluateTrackCurveOffset(1.0, 20);
  const d60 = Engine.evaluateTrackCurveOffset(1.0, 60);
  const d100 = Engine.evaluateTrackCurveOffset(1.0, 100);
  assert.ok(d20 > 0 && d60 > d20 && d100 > d60);
  assert.equal(Engine.evaluateTrackCurveOffset(-1.0, 60), -d60);
  assert.ok(Engine.evaluateTrackCurveSlope(1.0, 60) > Engine.evaluateTrackCurveSlope(1.0, 20));
});

test('mix-and-match shop supports accessories, companions, trails, equipGearSlot, and legacy clone normalization', () => {
  assert.equal(Engine.SHOP_ACCESSORIES.length, 5);
  assert.equal(Engine.SHOP_COMPANIONS.length, 5);
  assert.equal(Engine.SHOP_TRAILS.length, 5);

  let profile = { ...Engine.createDefaultProfileStats(), coins: 600 };
  assert.equal(profile.equippedAccessory, 'none');
  assert.equal(profile.equippedCompanion, 'none');
  assert.equal(profile.equippedTrail, 'character_default');

  // Buy accessory, companion, and trail freely without altering outfit
  const buyCrown = Engine.purchaseShopItem(profile, 'pharaoh_crown');
  assert.equal(buyCrown.ok, true);
  assert.equal(buyCrown.kind, 'accessory');
  profile = buyCrown.nextProfile;
  assert.equal(profile.equippedAccessory, 'pharaoh_crown');
  assert.equal(profile.equippedOutfit, 'explorer');

  const buyScarab = Engine.purchaseShopItem(profile, 'temple_scarab');
  assert.equal(buyScarab.ok, true);
  assert.equal(buyScarab.kind, 'companion');
  profile = buyScarab.nextProfile;
  assert.equal(profile.equippedCompanion, 'temple_scarab');

  const buyTrail = Engine.purchaseShopItem(profile, 'stardust');
  assert.equal(buyTrail.ok, true);
  assert.equal(buyTrail.kind, 'trail');
  profile = buyTrail.nextProfile;
  assert.equal(profile.equippedTrail, 'stardust');

  // Cannot equip unowned gear or invalid slot
  assert.equal(Engine.equipGearSlot(profile, 'accessory', 'sun_wings').ok, false);
  assert.equal(Engine.equipGearSlot(profile, 'companion', 'star_owl').ok, false);
  assert.equal(Engine.equipGearSlot(profile, 'trail', 'desert_flame').ok, false);

  // Can unequip back to defaults and re-equip freely
  const clearAcc = Engine.equipGearSlot(profile, 'accessory', 'none');
  assert.equal(clearAcc.ok, true);
  assert.equal(clearAcc.nextProfile.equippedAccessory, 'none');
  const clearComp = Engine.equipGearSlot(clearAcc.nextProfile, 'companion', 'none');
  assert.equal(clearComp.ok, true);
  assert.equal(clearComp.nextProfile.equippedCompanion, 'none');
  const clearTrail = Engine.equipGearSlot(clearComp.nextProfile, 'trail', 'character_default');
  assert.equal(clearTrail.ok, true);
  assert.equal(clearTrail.nextProfile.equippedTrail, 'character_default');

  // Def lookups fall back cleanly
  assert.equal(Engine.getAccessoryDef('pharaoh_crown').id, 'pharaoh_crown');
  assert.equal(Engine.getCompanionDef('temple_scarab').id, 'temple_scarab');
  assert.equal(Engine.getTrailDef('stardust').id, 'stardust');

  // Legacy saved profile without new fields normalizes cleanly
  const normalized = Engine.cloneProfile({ coins: 42, equippedOutfit: 'unknown_id' });
  assert.equal(normalized.coins, 42);
  assert.equal(normalized.equippedOutfit, 'explorer');
  assert.equal(normalized.equippedAccessory, 'none');
  assert.equal(normalized.equippedCompanion, 'none');
  assert.equal(normalized.equippedTrail, 'character_default');
  assert.equal(normalized.powerups.coin_magnet, 0);
  assert.equal(normalized.armedPowerups.sky_glider, true);
});

test('new run powerups (coin_magnet, sand_hourglass, sky_glider) arm, consume, and persist across gate answers', () => {
  assert.equal(Engine.SHOP_POWERUPS.length, 6);
  let profile = { ...Engine.createDefaultProfileStats(), coins: 200 };

  profile = Engine.purchaseShopItem(profile, 'coin_magnet').nextProfile;
  profile = Engine.purchaseShopItem(profile, 'sand_hourglass').nextProfile;
  profile = Engine.purchaseShopItem(profile, 'sky_glider').nextProfile;

  assert.equal(profile.coins, 200 - 40 - 45 - 50);
  assert.equal(profile.powerups.coin_magnet, 1);
  assert.equal(profile.powerups.sand_hourglass, 1);
  assert.equal(profile.powerups.sky_glider, 1);

  // Disarm sand_hourglass, leave coin_magnet + sky_glider armed
  profile = Engine.togglePowerupArm(profile, 'sand_hourglass');
  assert.equal(profile.armedPowerups.sand_hourglass, false);

  const consumed = Engine.consumeArmedPowerupsForRun(profile);
  assert.equal(consumed.runMods.startMagnetActive, true);
  assert.equal(consumed.runMods.startSlowmoActive, false);
  assert.equal(consumed.runMods.doubleJumpActive, true);
  assert.equal(consumed.nextProfile.powerups.coin_magnet, 0);
  assert.equal(consumed.nextProfile.powerups.sand_hourglass, 1);
  assert.equal(consumed.nextProfile.powerups.sky_glider, 0);

  const runState = Engine.createInitialRunState({ mode: 'mul', difficulty: 'easy', pace: 'normal' }, consumed.runMods);
  assert.equal(runState.startMagnetActive, true);
  assert.equal(runState.startSlowmoActive, false);
  assert.equal(runState.doubleJumpActive, true);

  const q = Engine.generateQuestion('mul', 'easy');
  const afterGate = Engine.resolveGateAnswer(runState, q, q.correctLane).nextState;
  assert.equal(afterGate.doubleJumpActive, true);
  assert.equal(afterGate.startMagnetActive, true);
});






