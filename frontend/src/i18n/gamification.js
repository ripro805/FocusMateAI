/**
 * FocusMate AI - Gamification & Pomodoro Bilingual Translations (Bengali & English)
 */

export const LEVEL_TITLES = {
  bn: [
    { maxLevel: 5, title: 'নবীন শিক্ষার্থী' },
    { maxLevel: 10, title: 'জ্ঞানসন্ধানী' },
    { maxLevel: 20, title: 'মনোযোগী সাধক' },
    { maxLevel: 35, title: 'গভীর নিমগ্ন' },
    { maxLevel: 60, title: 'মাস্টার মাইন্ড' },
    { maxLevel: 100, title: 'অধ্যবসায় কিংবদন্তি' },
  ],
  en: [
    { maxLevel: 5, title: 'Novice Learner' },
    { maxLevel: 10, title: 'Knowledge Seeker' },
    { maxLevel: 20, title: 'Focused Mind' },
    { maxLevel: 35, title: 'Deep Diver' },
    { maxLevel: 60, title: 'Master Mind' },
    { maxLevel: 100, title: 'Study Legend' },
  ],
};

export function getLevelTitle(level, lang = 'bn') {
  const l = lang === 'en' ? 'en' : 'bn';
  const tiers = LEVEL_TITLES[l];
  for (const tier of tiers) {
    if (level <= tier.maxLevel) return tier.title;
  }
  return tiers[tiers.length - 1].title;
}

export const BADGE_I18N = {
  bn: {
    FIRST_LIGHT: { name: 'প্রথম আলো', desc: 'প্রথম স্টাডি সেশন সম্পন্ন করেছেন।' },
    FIRST_DEEP_DIVE: { name: 'গভীর নিমজ্জন', desc: 'কমপক্ষে ২৫ মিনিট ও ৭০% ফোকাস স্কোরের সেশন সম্পন্ন।' },
    STEADY_MIND: { name: 'স্থির চিত্ত', desc: 'কমপক্ষে ৩০ মিনিট ও ৮০% ফোকাস স্কোরের অসাধারণ সেশন।' },
    DEEP_FOCUS: { name: 'গভীর মনোযোগ', desc: 'একটানা ৬০ মিনিট ও ৮৫%+ ফোকাস স্কোরের চমৎকার পারফরম্যান্স।' },
    IRON_EYES: { name: 'লৌহচক্ষু', desc: '২৫+ মিনিটের সেশনে কোনো তন্দ্রা বা সতর্কবার্তা ছাড়া পড়াশোনা।' },
    POMODORO_STARTER: { name: 'পোমোডোরো শুরু', desc: 'প্রথম পোমোডোরো ফোকাস ব্লক সফলভাবে সম্পন্ন করেছেন।' },
    POMODORO_PRO: { name: 'পোমোডোরো প্রো', desc: 'এক দিনে ৪টি পোমোডোরো ব্লক সফলভাবে শেষ করেছেন।' },
    RESTED_MIND: { name: 'প্রশান্ত মন', desc: 'ক্লান্তি কাটাতে মোট ৫টি পূর্ণাঙ্গ ব্রেক সম্পন্ন করেছেন।' },
    STREAK_3: { name: '৩ দিনের স্ট্রিক', desc: 'ধারাবাহিক ৩ দিন পড়াশোনা করেছেন।' },
    STREAK_7: { name: '৭ দিনের স্ট্রিক', desc: 'একটানা ৭ দিন পড়াশোনা করে ১টি ফ্রিজ অর্জন করেছেন।' },
    STREAK_14: { name: '১৪ দিনের স্ট্রিক', desc: 'টানা ২ সপ্তাহ পড়াশোনার দারুণ ধারাবাহিকতা।' },
    STREAK_30: { name: '৩০ দিনের স্ট্রিক', desc: 'এক মাস ধরে প্রতিদিন পড়ার অভ্যাসে অবিচল।' },
    STREAK_60: { name: '৬০ দিনের স্ট্রিক', desc: '২ মাসের অনবদ্য স্টাডি স্ট্রিক সম্পন্ন!' },
    STREAK_100: { name: '১০০ দিনের স্ট্রিক', desc: '১০০ দিনের অবিশ্বাস্য একাগ্রতা ও অধ্যবসায়।' },
    GOAL_GETTER: { name: 'লক্ষ্য বিজয়ী', desc: '৭টি ভিন্ন দিনে সফলভাবে আপনার দৈনিক লক্ষ্য পূরণ করেছেন।' },
    HOURS_CLUB_10: { name: '১০ ঘণ্টার ক্লাব', desc: 'সর্বমোট ১০ ঘণ্টা গভীর মনোযোগে পড়াশোনা সম্পন্ন।' },
    HOURS_CLUB_50: { name: '৫০ ঘণ্টার ক্লাব', desc: 'সর্বমোট ৫০ ঘণ্টা একাগ্র ফোকাসে পড়াশোনা।' },
    HOURS_CLUB_100: { name: '১০০ ঘণ্টার ক্লাব', desc: 'সর্বমোট ১০০ ঘণ্টার মাইলফলক স্পর্শ করেছেন!' },
    HOURS_CLUB_250: { name: '২৫০ ঘণ্টার ক্লাব', desc: '২৫০ ঘণ্টার মাস্টার ক্লাসে পদার্পণ।' },
    SUBJECT_EXPLORER: { name: 'বহুবিদ্যা অন্বেষক', desc: 'কমপক্ষে ৩টি পৃথক বিষয়ে পড়াশোনা করেছেন।' },
    SUBJECT_MASTER: { name: 'বিষয় বিশেষজ্ঞ', desc: 'যেকোনো একটি নির্দিষ্ট বিষয়ে ২০ ঘণ্টা ফোকাসড স্টাডি।' },
    EARLY_BIRD: { name: 'ভোরের পাখি', desc: 'সকাল ৯টার আগেই ২৫+ মিনিটের উচ্চমানের সেশন সম্পন্ন।' },
    COMEBACK: { name: 'প্রত্যাবর্তন', desc: '৩+ দিন বিরতির পর পুনরায় অধ্যবসায়ের সাথে পড়াশোনায় ফেরা।' },
    CALIBRATED: { name: 'ক্যালিব্রেটেড মন', desc: 'ক্যালিব্রেশন প্রোফাইল সক্রিয় রেখে সফল সেশন সম্পন্ন।' },
    PERFECT_DAY: { name: 'নিখুঁত দিন', desc: 'একই দিনে দৈনিক লক্ষ্য পূরণ ও ৩টি ডেইলি কোয়েস্ট সম্পন্ন!' },
  },
  en: {
    FIRST_LIGHT: { name: 'First Light', desc: 'Completed your very first study session.' },
    FIRST_DEEP_DIVE: { name: 'First Deep Dive', desc: 'Completed a session of 25+ min with 70%+ score.' },
    STEADY_MIND: { name: 'Steady Mind', desc: 'Completed a session of 30+ min with 80%+ score.' },
    DEEP_FOCUS: { name: 'Deep Focus', desc: 'Logged 60+ min with an exceptional 85%+ focus score.' },
    IRON_EYES: { name: 'Iron Eyes', desc: 'Completed 25+ min with zero drowsiness and zero alerts.' },
    POMODORO_STARTER: { name: 'Pomodoro Starter', desc: 'Completed your first full Pomodoro focus block.' },
    POMODORO_PRO: { name: 'Pomodoro Pro', desc: 'Completed 4 Pomodoro focus blocks in a single day.' },
    RESTED_MIND: { name: 'Rested Mind', desc: 'Completed 5 full healthy breaks across study sessions.' },
    STREAK_3: { name: '3-Day Streak', desc: 'Studied for 3 consecutive qualifying days.' },
    STREAK_7: { name: '7-Day Streak', desc: 'Logged 7 consecutive days and earned 1 streak freeze.' },
    STREAK_14: { name: '14-Day Streak', desc: 'Maintained your study streak for 2 full weeks.' },
    STREAK_30: { name: '30-Day Streak', desc: 'Studied every day for a full month.' },
    STREAK_60: { name: '60-Day Streak', desc: 'Built an incredible 60-day study habit.' },
    STREAK_100: { name: '100-Day Streak', desc: 'Reached the monumental 100-day milestone.' },
    GOAL_GETTER: { name: 'Goal Getter', desc: 'Crushed your daily study goal on 7 different days.' },
    HOURS_CLUB_10: { name: '10 Hours Club', desc: 'Accumulated 10 hours of pure focused study time.' },
    HOURS_CLUB_50: { name: '50 Hours Club', desc: 'Accumulated 50 hours of pure focused study time.' },
    HOURS_CLUB_100: { name: '100 Hours Club', desc: 'Logged 100 cumulative hours of focused work.' },
    HOURS_CLUB_250: { name: '250 Hours Club', desc: 'Surpassed 250 cumulative hours of deep focus.' },
    SUBJECT_EXPLORER: { name: 'Subject Explorer', desc: 'Studied at least 3 distinct academic subjects.' },
    SUBJECT_MASTER: { name: 'Subject Master', desc: 'Dedicated 20+ focused hours to a single subject.' },
    EARLY_BIRD: { name: 'Early Bird', desc: 'Finished a high-focus session before 9:00 AM local.' },
    COMEBACK: { name: 'Comeback', desc: 'Returned to studying after a gap of 3 or more days.' },
    CALIBRATED: { name: 'Calibrated Mind', desc: 'Completed a session with calibrated baselines active.' },
    PERFECT_DAY: { name: 'Perfect Day', desc: 'Hit daily goal and completed all 3 daily quests in one day!' },
  },
};

export const QUEST_I18N = {
  bn: {
    FOCUS_MINUTES: (target) => ({
      title: `${target} মিনিট ফোকাসড পড়াশোনা`,
      desc: `আজ সর্বমোট ${target} মিনিট মনোযোগ সহকারে পড়ুন।`,
    }),
    POMODORO_COUNT: (target) => ({
      title: `${target}টি পোমোডোরো ব্লক`,
      desc: `আজ ${target}টি পূর্ণাঙ্গ পোমোডোরো সেশন শেষ করুন।`,
    }),
    HIGH_QUALITY_SESSION: () => ({
      title: 'উচ্চমানের স্টাডি সেশন',
      desc: 'অন্তত ২০ মিনিট ও ৮০%+ ফোকাস স্কোরের একটি সেশন সম্পন্ন করুন।',
    }),
    LONG_SESSION: () => ({
      title: 'দীর্ঘ সময় অধ্যবসায়',
      desc: 'একটানা অন্তত ৪০ মিনিটের একটি গভীর সেশন সম্পন্ন করুন।',
    }),
    TAKE_A_BREAK: () => ({
      title: 'সতেজ মনের বিরতি',
      desc: 'পোমোডোরো চলাকালীন অন্তত একটি বিরতি স্কিপ না করে উপভোগ করুন।',
    }),
    CALIBRATED_SESSION: () => ({
      title: 'ক্যালিব্রেটেড সেশন',
      desc: 'ব্যক্তিগত বায়োমেট্রিক ক্যালিব্রেশন প্রোফাইলে একটি সেশন সম্পন্ন করুন।',
    }),
  },
  en: {
    FOCUS_MINUTES: (target) => ({
      title: `${target} Focused Minutes`,
      desc: `Accumulate ${target} minutes of pure focused study today.`,
    }),
    POMODORO_COUNT: (target) => ({
      title: `${target} Pomodoro Blocks`,
      desc: `Complete ${target} planned Pomodoro focus blocks today.`,
    }),
    HIGH_QUALITY_SESSION: () => ({
      title: 'High Quality Session',
      desc: 'Complete at least one 20+ min session with 80%+ score.',
    }),
    LONG_SESSION: () => ({
      title: 'Long Focus Block',
      desc: 'Complete at least one uninterrupted 40+ minute session.',
    }),
    TAKE_A_BREAK: () => ({
      title: 'Healthy Mind Break',
      desc: 'Complete at least one full break instead of skipping it.',
    }),
    CALIBRATED_SESSION: () => ({
      title: 'Calibrated Session',
      desc: 'Complete a study session with calibrated baselines active.',
    }),
  },
};

export const EYE_EXERCISES = [
  {
    id: '20-20-20',
    titleBn: '২০-২০-২০ নিয়ম',
    titleEn: '20-20-20 Rule',
    descBn: 'স্ক্রিন থেকে চোখ সরিয়ে ২০ ফুট দূরের কোনো বস্তুর দিকে ২০ সেকেন্ড তাকিয়ে থাকুন।',
    descEn: 'Look away from the screen at an object 20 feet away for 20 seconds.',
    durationSec: 20,
    icon: '👀',
  },
  {
    id: 'slow-blink',
    titleBn: 'ধীর ব্লিংকিং (১০ বার)',
    titleEn: 'Slow Blinking (10x)',
    descBn: 'চোখ আলতো করে সম্পূর্ণ বন্ধ করুন, ২ সেকেন্ড রাখুন, তারপর খুলুন। চোখের আর্দ্রতা ফিরে আসবে।',
    descEn: 'Gently close your eyes, pause for 2 seconds, and open. Hydrates dry eyes.',
    durationSec: 25,
    icon: '👁️',
  },
  {
    id: 'eye-roll',
    titleBn: 'চক্ষু ঘূর্ণন ব্যায়াম',
    titleEn: 'Gentle Eye Rolls',
    descBn: 'মাথা স্থির রেখে ধীরে ধীরে চোখ ঘড়ির কাটার দিকে এবং বিপরীত দিকে গোল করে ঘোরান।',
    descEn: 'Keep head still and roll eyes slowly in a full circle, clockwise and counter-clockwise.',
    durationSec: 20,
    icon: '🔄',
  },
  {
    id: 'neck-stretch',
    titleBn: 'ঘাড় ও কাঁধের স্ট্রেচ',
    titleEn: 'Neck & Shoulder Stretch',
    descBn: 'মাথা ধীরে ধীরে ডানে-বামে এবং সামনে-পেছনে কাত করুন। কাঁধ পেছনের দিকে ঘোরান।',
    descEn: 'Gently tilt head left, right, forward, and roll shoulders backward.',
    durationSec: 30,
    icon: '🧘',
  },
  {
    id: 'hydrate',
    titleBn: 'পানি পান ও হাঁটাচলা',
    titleEn: 'Hydrate & Walk',
    descBn: 'চেয়ার ছেড়ে উঠে দাঁড়ান, এক গ্লাস পানি পান করুন এবং একটু পায়চারি করুন।',
    descEn: 'Stand up, drink a refreshing glass of water, and stretch your legs.',
    durationSec: 45,
    icon: '💧',
  },
];
