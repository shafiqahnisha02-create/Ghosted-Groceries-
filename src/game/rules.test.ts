import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFreshCollection,
  applyRottenTap,
  calculateMarkerGeometry,
  createNewSession,
  DARK_ROOM_TOTAL_ITEMS,
  formatDuration,
  generateDarkRoomLayout,
  getAwardTitle,
  getBeepIntervalMs,
  getSignalStatusLabel,
  parseMarkerPayload,
  stabilizeTracking,
} from './rules';
import { MARKER_DEFINITIONS } from '../data/markers';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('fresh collection awards +100 once per vegetable and completes at 4 unique', () => {
  let session = createNewSession('Aina', 'camera', 1000);
  assert.equal(session.score, 0);
  assert.equal(session.collected.length, 0);

  const r1 = applyFreshCollection(session, 'onion', 2000);
  assert.equal(r1.accepted, true);
  assert.equal(r1.deltaPoints, 100);
  assert.equal(r1.isComplete, false);
  assert.equal(r1.session.score, 100);

  // Duplicate scan rejected
  const dup = applyFreshCollection(r1.session, 'onion', 3000);
  assert.equal(dup.accepted, false);
  assert.equal(dup.deltaPoints, 0);
  assert.equal(dup.session.score, 100);
  assert.equal(dup.session.collected.length, 1);

  session = applyFreshCollection(dup.session, 'cucumber', 4000).session;
  session = applyFreshCollection(session, 'ginger', 5000).session;
  const final = applyFreshCollection(session, 'potato', 6000);

  assert.equal(final.isComplete, true);
  assert.equal(final.session.score, 400);
  assert.equal(final.session.collected.length, 4);
  assert.equal(final.session.finishedAt, 6000);
});

test('rotten tap deducts 20 points, floors score at 0, and counts mistakes', () => {
  let session = createNewSession('', 'darkroom', 0);
  assert.equal(session.playerName, 'GUEST HUNTER');

  const miss1 = applyRottenTap(session);
  assert.equal(miss1.session.score, 0);
  assert.equal(miss1.session.mistakes, 1);

  session = applyFreshCollection(miss1.session, 'onion', 1000).session;
  const miss2 = applyRottenTap(session);
  assert.equal(miss2.session.score, 80);
  assert.equal(miss2.session.mistakes, 2);
});

test('award titles match required thresholds', () => {
  assert.equal(getAwardTitle(400), 'MASTER RESCUER');
  assert.equal(getAwardTitle(380), 'FRIDGE HERO');
  assert.equal(getAwardTitle(300), 'FRIDGE HERO');
  assert.equal(getAwardTitle(280), 'FOOD SAVER');
  assert.equal(getAwardTitle(0), 'FOOD SAVER');
});

test('marker definitions contain exactly 4 fresh and 12 rotten targets and parse cleanly', () => {
  const fresh = MARKER_DEFINITIONS.filter((m) => m.isFresh);
  const rotten = MARKER_DEFINITIONS.filter((m) => !m.isFresh);
  assert.equal(MARKER_DEFINITIONS.length, 16);
  assert.equal(fresh.length, 4);
  assert.equal(rotten.length, 12);

  for (const def of MARKER_DEFINITIONS) {
    const parsed = parseMarkerPayload(`  ${def.payload.toLowerCase()}  `);
    assert.equal(parsed?.id, def.id);
  }
  assert.equal(parseMarkerPayload('UNKNOWN_PAYLOAD'), null);
});

test('marker geometry maps video coordinates to cover viewport and estimates signal strength', () => {
  const geom = calculateMarkerGeometry(
    {
      topLeftCorner: { x: 200, y: 180 },
      topRightCorner: { x: 400, y: 180 },
      bottomRightCorner: { x: 400, y: 380 },
      bottomLeftCorner: { x: 200, y: 380 },
    },
    600,
    600,
    400,
    800
  );

  assert.ok(geom.screenX > 150 && geom.screenX < 250);
  assert.ok(geom.screenY > 300 && geom.screenY < 450);
  assert.ok(geom.signalStrength > 0.3 && geom.signalStrength <= 1);
  assert.ok(getBeepIntervalMs(geom.signalStrength) < getBeepIntervalMs(0.1));
});

test('tracking stabilization holds briefly to prevent flicker then drops expired markers', () => {
  const onion = MARKER_DEFINITIONS[0];
  const frame1 = stabilizeTracking(
    null,
    {
      marker: onion,
      screenX: 200,
      screenY: 300,
      sizePx: 140,
      radarX: 0,
      radarY: 0,
      signalStrength: 0.6,
      lastSeenAt: 1000,
      active: true,
    },
    1000
  );
  assert.ok(frame1);
  assert.equal(getSignalStatusLabel(frame1), 'SUBJECT DETECTED');

  const held = stabilizeTracking(frame1, null, 1300, 650);
  assert.ok(held);
  assert.equal(held.active, false);

  const dropped = stabilizeTracking(held, null, 2000, 650);
  assert.equal(dropped, null);
  assert.equal(getSignalStatusLabel(dropped), 'SEARCHING FOR SIGNAL...');
});

test('dark room layout always produces 36 items with exactly 4 unique fresh and 32 rotten', () => {
  const layoutA = generateDarkRoomLayout(makeSeededRng(42));
  const layoutB = generateDarkRoomLayout(makeSeededRng(99));

  assert.equal(layoutA.length, DARK_ROOM_TOTAL_ITEMS);
  const freshA = layoutA.filter((item) => item.isFresh);
  const rottenA = layoutA.filter((item) => !item.isFresh);
  assert.equal(freshA.length, 4);
  assert.equal(rottenA.length, 32);

  const freshIds = new Set(freshA.map((item) => item.freshId));
  assert.equal(freshIds.size, 4);

  // Randomization changes placement across sessions
  const sigA = layoutA.map((item) => `${item.isFresh}:${item.xPct.toFixed(1)}`).join('|');
  const sigB = layoutB.map((item) => `${item.isFresh}:${item.xPct.toFixed(1)}`).join('|');
  assert.notEqual(sigA, sigB);
});

test('formatDuration renders MM:SS reliably', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(65000), '01:05');
  assert.equal(formatDuration(612000), '10:12');
});

test('live camera AR entities distribute 4 unique fresh + 12 rotten across 360 degrees', async () => {
  const {
    generateLiveCameraEntities,
    computeEntityScreenPos,
    shortestAngleDelta,
    getBearingDirection,
  } = await import('./rules');

  const entities = generateLiveCameraEntities(makeSeededRng(7));
  assert.equal(entities.length, 16);
  const fresh = entities.filter((e) => e.isFresh);
  const rotten = entities.filter((e) => !e.isFresh);
  assert.equal(fresh.length, 4);
  assert.equal(rotten.length, 12);
  assert.equal(new Set(fresh.map((e) => e.freshId)).size, 4);

  // Fresh vegetables must be spaced well apart around the 360° room (>= 60°)
  for (let i = 0; i < fresh.length; i++) {
    for (let j = i + 1; j < fresh.length; j++) {
      const gap = Math.abs(shortestAngleDelta(fresh[i].panDeg, fresh[j].panDeg));
      assert.ok(gap >= 60, `Expected fresh gap >= 60°, got ${gap.toFixed(1)}°`);
    }
  }

  // Wraparound math check
  assert.equal(shortestAngleDelta(10, 350), 20);
  assert.equal(shortestAngleDelta(350, 10), -20);

  const center = computeEntityScreenPos(0, 0, 0, 0);
  assert.equal(center.xPct, 50);
  assert.equal(center.inView, true);
  const offscreen = computeEntityScreenPos(120, 0, 0, 0);
  assert.equal(offscreen.inView, false);

  assert.equal(getBearingDirection(0, 0), 'LOCKED');
  assert.equal(getBearingDirection(-45, 5), 'LEFT');
  assert.equal(getBearingDirection(45, 5), 'RIGHT');
  assert.equal(getBearingDirection(2, -20), 'UP');
  assert.equal(getBearingDirection(2, 20), 'DOWN');
});

