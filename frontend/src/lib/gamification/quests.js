/**
 * FocusMate AI - Daily Quests Generator & Evaluator (Frontend)
 * Pure, deterministic selection matching backend engine 1:1.
 */

import { QUEST_TYPES, BONUS_QUEST } from './constants.js';

// Standard pure JS MD5 implementation for deterministic parity with Python's hashlib.md5
function md5(string) {
  function rotateLeft(lValue, iShiftBits) {
    return (lValue << iShiftBits) | (lValue >>> (32 - iShiftBits));
  }
  function addUnsigned(lX, lY) {
    const lX8 = lX & 0x80000000;
    const lY8 = lY & 0x80000000;
    const lX4 = lX & 0x40000000;
    const lY4 = lY & 0x40000000;
    const lResult = (lX & 0x3fffffff) + (lY & 0x3fffffff);
    if (lX4 & lY4) return lResult ^ 0x80000000 ^ lX8 ^ lY8;
    if (lX4 | lY4) {
      if (lResult & 0x40000000) return lResult ^ 0xc0000000 ^ lX8 ^ lY8;
      return lResult ^ 0x40000000 ^ lX8 ^ lY8;
    }
    return lResult ^ lX8 ^ lY8;
  }
  function F(x, y, z) { return (x & y) | (~x & z); }
  function G(x, y, z) { return (x & z) | (y & ~z); }
  function H(x, y, z) { return x ^ y ^ z; }
  function I(x, y, z) { return y ^ (x | ~z); }

  function FF(a, b, c, d, x, s, ac) {
    a = addUnsigned(a, addUnsigned(addUnsigned(F(b, c, d), x), ac));
    return addUnsigned(rotateLeft(a, s), b);
  }
  function GG(a, b, c, d, x, s, ac) {
    a = addUnsigned(a, addUnsigned(addUnsigned(G(b, c, d), x), ac));
    return addUnsigned(rotateLeft(a, s), b);
  }
  function HH(a, b, c, d, x, s, ac) {
    a = addUnsigned(a, addUnsigned(addUnsigned(H(b, c, d), x), ac));
    return addUnsigned(rotateLeft(a, s), b);
  }
  function II(a, b, c, d, x, s, ac) {
    a = addUnsigned(a, addUnsigned(addUnsigned(I(b, c, d), x), ac));
    return addUnsigned(rotateLeft(a, s), b);
  }

  function convertToWordArray(string) {
    let lWordCount;
    const lMessageLength = string.length;
    const lNumberOfWords_temp1 = lMessageLength + 8;
    const lNumberOfWords_temp2 = (lNumberOfWords_temp1 - (lNumberOfWords_temp1 % 64)) / 64;
    const lNumberOfWords = (lNumberOfWords_temp2 + 1) * 16;
    const lWordArray = new Array(lNumberOfWords - 1);
    let lBytePosition = 0;
    let lByteCount = 0;
    while (lByteCount < lMessageLength) {
      lWordCount = (lByteCount - (lByteCount % 4)) / 4;
      lBytePosition = (lByteCount % 4) * 8;
      lWordArray[lWordCount] = lWordArray[lWordCount] | (string.charCodeAt(lByteCount) << lBytePosition);
      lByteCount++;
    }
    lWordCount = (lByteCount - (lByteCount % 4)) / 4;
    lBytePosition = (lByteCount % 4) * 8;
    lWordArray[lWordCount] = lWordArray[lWordCount] | (0x80 << lBytePosition);
    lWordArray[lNumberOfWords - 2] = lMessageLength << 3;
    lWordArray[lNumberOfWords - 1] = lMessageLength >>> 29;
    return lWordArray;
  }

  function wordToHex(lValue) {
    let WordToHexValue = '', WordToHexValue_temp = '', lByte, lCount;
    for (lCount = 0; lCount <= 3; lCount++) {
      lByte = (lValue >>> (lCount * 8)) & 255;
      WordToHexValue_temp = '0' + lByte.toString(16);
      WordToHexValue = WordToHexValue + WordToHexValue_temp.substr(WordToHexValue_temp.length - 2, 2);
    }
    return WordToHexValue;
  }

  const x = convertToWordArray(string);
  let a = 0x67452301, b = 0xefcdab89, c = 0x98badcfe, d = 0x10325476;

  for (let k = 0; k < x.length; k += 16) {
    const AA = a, BB = b, CC = c, DD = d;
    a = FF(a, b, c, d, x[k + 0], 7, 0xd76aa478);
    d = FF(d, a, b, c, x[k + 1], 12, 0xe8c7b756);
    c = FF(c, d, a, b, x[k + 2], 17, 0x242070db);
    b = FF(b, c, d, a, x[k + 3], 22, 0xc1bdceee);
    a = FF(a, b, c, d, x[k + 4], 7, 0xf57c0faf);
    d = FF(d, a, b, c, x[k + 5], 12, 0x4787c62a);
    c = FF(c, d, a, b, x[k + 6], 17, 0xa8304613);
    b = FF(b, c, d, a, x[k + 7], 22, 0xfd469501);
    a = FF(a, b, c, d, x[k + 8], 7, 0x698098d8);
    d = FF(d, a, b, c, x[k + 9], 12, 0x8b44f7af);
    c = FF(c, d, a, b, x[k + 10], 17, 0xffff5bb1);
    b = FF(b, c, d, a, x[k + 11], 22, 0x895cd7be);
    a = FF(a, b, c, d, x[k + 12], 7, 0x6b901122);
    d = FF(d, a, b, c, x[k + 13], 12, 0xfd987193);
    c = FF(c, d, a, b, x[k + 14], 17, 0xa679438e);
    b = FF(b, c, d, a, x[k + 15], 22, 0x49b40821);

    a = GG(a, b, c, d, x[k + 1], 5, 0xf61e2562);
    d = GG(d, a, b, c, x[k + 6], 9, 0xc040b340);
    c = GG(c, d, a, b, x[k + 11], 14, 0x265e5a51);
    b = GG(b, c, d, a, x[k + 0], 20, 0xe9b6c7aa);
    a = GG(a, b, c, d, x[k + 5], 5, 0xd62f105d);
    d = GG(d, a, b, c, x[k + 10], 9, 0x02441453);
    c = GG(c, d, a, b, x[k + 15], 14, 0xd8a1e681);
    b = GG(b, c, d, a, x[k + 4], 20, 0xe7d3fbc8);
    a = GG(a, b, c, d, x[k + 9], 5, 0x21e1cde6);
    d = GG(d, a, b, c, x[k + 14], 9, 0xc33707d6);
    c = GG(c, d, a, b, x[k + 3], 14, 0xf4d50d87);
    b = GG(b, c, d, a, x[k + 8], 20, 0x455a14ed);
    a = GG(a, b, c, d, x[k + 13], 5, 0xa9e3e905);
    d = GG(d, a, b, c, x[k + 2], 9, 0xfcefa3f8);
    c = GG(c, d, a, b, x[k + 7], 14, 0x676f02d9);
    b = GG(b, c, d, a, x[k + 12], 20, 0x8d2a4c8a);

    a = HH(a, b, c, d, x[k + 5], 4, 0xfffa3942);
    d = HH(d, a, b, c, x[k + 8], 11, 0x8771f681);
    c = HH(c, d, a, b, x[k + 11], 16, 0x6d9d6122);
    b = HH(b, c, d, a, x[k + 14], 23, 0xfde5380c);
    a = HH(a, b, c, d, x[k + 1], 4, 0xa4beea44);
    d = HH(d, a, b, c, x[k + 4], 11, 0x4bdecfa9);
    c = HH(c, d, a, b, x[k + 7], 16, 0xf6bb4b60);
    b = HH(b, c, d, a, x[k + 10], 23, 0xbebfbc70);
    a = HH(a, b, c, d, x[k + 13], 4, 0x289b7ec6);
    d = HH(d, a, b, c, x[k + 0], 11, 0xeaa127fa);
    c = HH(c, d, a, b, x[k + 3], 16, 0xd4ef3085);
    b = HH(b, c, d, a, x[k + 6], 23, 0x04881d05);
    a = HH(a, b, c, d, x[k + 9], 4, 0xd9d4d039);
    d = HH(d, a, b, c, x[k + 12], 11, 0xe6db99e5);
    c = HH(c, d, a, b, x[k + 15], 16, 0x1fa27cf8);
    b = HH(b, c, d, a, x[k + 2], 23, 0xc4ac5665);

    a = II(a, b, c, d, x[k + 0], 6, 0xf4292244);
    d = II(d, a, b, c, x[k + 7], 10, 0x432aff97);
    c = II(c, d, a, b, x[k + 14], 15, 0xab9423a7);
    b = II(b, c, d, a, x[k + 5], 21, 0xfc93a039);
    a = II(a, b, c, d, x[k + 12], 6, 0x655b59c3);
    d = II(d, a, b, c, x[k + 3], 10, 0x8f0ccc92);
    c = II(c, d, a, b, x[k + 10], 15, 0xffeff47d);
    b = II(b, c, d, a, x[k + 1], 21, 0x85845dd1);
    a = II(a, b, c, d, x[k + 8], 6, 0x6fa87e4f);
    d = II(d, a, b, c, x[k + 15], 10, 0xfe2ce6e0);
    c = II(c, d, a, b, x[k + 6], 15, 0xa3014314);
    b = II(b, c, d, a, x[k + 13], 21, 0x4e0811a1);
    a = II(a, b, c, d, x[k + 4], 6, 0xf7537e82);
    d = II(d, a, b, c, x[k + 11], 10, 0xbd3af235);
    c = II(c, d, a, b, x[k + 2], 15, 0x2ad7d2bb);
    b = II(b, c, d, a, x[k + 9], 21, 0xeb86d391);

    a = addUnsigned(a, AA);
    b = addUnsigned(b, BB);
    c = addUnsigned(c, CC);
    d = addUnsigned(d, DD);
  }

  return (wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d)).toLowerCase();
}

export function generateDailyQuests(userId, dateStr) {
  const seedStr = `${userId}:${dateStr}`;
  const hex = md5(seedStr);
  const bigVal = BigInt('0x' + hex);

  const shuffled = [...QUEST_TYPES];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const shift = BigInt(i * 4);
    const stepVal = Number((bigVal >> shift) % BigInt(i + 1));
    [shuffled[i], shuffled[stepVal]] = [shuffled[stepVal], shuffled[i]];
  }

  const picked = shuffled.slice(0, 3);
  const quests = [];

  for (let idx = 0; idx < picked.length; idx++) {
    const qType = picked[idx];
    const shift = BigInt(idx * 8 + 12);
    const subVal = Number((bigVal >> shift) & 0xffn);

    if (qType === 'FOCUS_MINUTES') {
      const targets = [30, 45, 60];
      const target = targets[subVal % targets.length];
      quests.push({
        code: 'FOCUS_MINUTES',
        param: target,
        target,
        xp_reward: BONUS_QUEST,
      });
    } else if (qType === 'POMODORO_COUNT') {
      const targets = [2, 3];
      const target = targets[subVal % targets.length];
      quests.push({
        code: 'POMODORO_COUNT',
        param: target,
        target,
        xp_reward: BONUS_QUEST,
      });
    } else if (qType === 'HIGH_QUALITY_SESSION') {
      quests.push({
        code: 'HIGH_QUALITY_SESSION',
        param: null,
        target: 1,
        xp_reward: BONUS_QUEST,
      });
    } else if (qType === 'LONG_SESSION') {
      quests.push({
        code: 'LONG_SESSION',
        param: null,
        target: 1,
        xp_reward: BONUS_QUEST,
      });
    } else if (qType === 'TAKE_A_BREAK') {
      quests.push({
        code: 'TAKE_A_BREAK',
        param: null,
        target: 1,
        xp_reward: BONUS_QUEST,
      });
    } else if (qType === 'CALIBRATED_SESSION') {
      quests.push({
        code: 'CALIBRATED_SESSION',
        param: null,
        target: 1,
        xp_reward: BONUS_QUEST,
      });
    } else if (qType === 'PHONE_FREE_SESSION') {
      quests.push({
        code: 'PHONE_FREE_SESSION',
        param: null,
        target: 1,
        xp_reward: BONUS_QUEST,
      });
    }
  }

  return quests;
}

export function evaluateDailyQuests(quests, daySessions = [], dayEvents = []) {
  const totalFocusedSec = daySessions.reduce(
    (acc, s) => acc + (s.focused_seconds || 0) + (s.reading_seconds || 0),
    0
  );
  const focusedMins = Math.floor(totalFocusedSec / 60);

  const completedPomodoros = daySessions.filter(
    (s) =>
      s.planned_seconds &&
      !s.ended_early &&
      ((s.focused_seconds || 0) + (s.reading_seconds || 0)) / (s.duration_seconds || 1) * 100 >= 40.0
  ).length;

  const highQualityCount = daySessions.filter(
    (s) =>
      (s.duration_seconds || 0) >= 1200 &&
      ((s.focused_seconds || 0) + (s.reading_seconds || 0)) / (s.duration_seconds || 1) * 100 >= 80.0
  ).length;

  const longSessionCount = daySessions.filter((s) => (s.duration_seconds || 0) >= 2400).length;

  const breaksCount =
    dayEvents.filter((e) => e.type === 'break_end').length +
    daySessions.reduce((acc, s) => acc + (s.breaks_taken || 0), 0);

  const calibratedCount = daySessions.filter((s) => s.calibrated).length;

  const phoneFreeSessionCount = daySessions.filter(
    (s) =>
      (s.duration_seconds || 0) >= 1200 &&
      (s.phone_detection_active_seconds || 0) >= (s.duration_seconds || 0) * 0.9 &&
      (s.phone_seconds || 0) === 0
  ).length;

  return quests.map((q) => {
    let current = 0;
    const target = q.target;

    if (q.code === 'FOCUS_MINUTES') current = focusedMins;
    else if (q.code === 'POMODORO_COUNT') current = completedPomodoros;
    else if (q.code === 'HIGH_QUALITY_SESSION') current = Math.min(target, highQualityCount);
    else if (q.code === 'LONG_SESSION') current = Math.min(target, longSessionCount);
    else if (q.code === 'TAKE_A_BREAK') current = Math.min(target, breaksCount);
    else if (q.code === 'CALIBRATED_SESSION') current = Math.min(target, calibratedCount);
    else if (q.code === 'PHONE_FREE_SESSION') current = Math.min(target, phoneFreeSessionCount);

    return {
      ...q,
      current,
      completed: current >= target,
    };
  });
}
