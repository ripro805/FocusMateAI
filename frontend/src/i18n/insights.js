/**
 * FocusMate AI - Insight & Recommendation Translations (Bengali & English)
 * Translates deterministic insight codes & parameters into user-friendly text.
 */

function formatHour(h) {
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:00 ${ampm}`;
}

export const INSIGHT_TEMPLATES = {
  bn: {
    NOT_ENOUGH_DATA: {
      title: 'বিশ্লেষণের জন্য আরও ডাটা প্রয়োজন',
      desc: (p) =>
        `সঠিক ইনসাইট পেতে অন্তত ৫টি সেশন ও ৩টি পৃথক দিনের ডাটা প্রয়োজন (বর্তমানে ${p.sessions_count || 0}টি সেশন, ${p.days_count || 0} দিন সম্পন্ন হয়েছে)।`,
    },
    BEST_FOCUS_WINDOW: {
      title: 'সর্বোচ্চ মনোযোগের সময়',
      desc: (p) =>
        `দিনগুলোর মধ্যে ${formatHour(p.start_hour)} থেকে ${formatHour(p.end_hour)} সময়ে আপনার ফোকাস স্কোর সবচেয়ে বেশি (${p.focus_score}%), যা আপনার গড়ের চেয়ে ${p.diff}% বেশি।`,
    },
    LOW_ENERGY_WINDOW: {
      title: 'ক্লান্তি ও ঘুমঘুম ভাবের সময়',
      desc: (p) =>
        `${formatHour(p.start_hour)} থেকে ${formatHour(p.end_hour)} সময়ে আপনার ক্লান্তির হার সবচেয়ে বেশি (${p.drowsy_share}%), যা স্বাভাবিক সময়ের চেয়ে লক্ষণীয় বেশি।`,
    },
    SUBJECT_FOCUS_GAP: {
      title: 'বিষয়ভিত্তিক মনোযোগের পার্থক্য',
      desc: (p) =>
        `"${p.strongest_subject}" বিষয়ে আপনার মনোযোগ অনেক ভালো (${p.strongest_score}%), কিন্তু "${p.weakest_subject}" বিষয়ে মনোযোগ কমে (${p.weakest_score}%) যাচ্ছে (পার্থক্য: ${p.gap}%)।`,
    },
    SWEET_SPOT_LENGTH: {
      title: 'আদর্শ সেশন দৈর্ঘ্য (Sweet Spot)',
      desc: (p) =>
        `আপনার জন্য ${p.bucket} দৈর্ঘ্যের সেশনগুলো সবচেয়ে কার্যকর (গড় স্কোর ${p.score}%)। খুব লম্বা বা ছোট সেশনের চেয়ে এটি বেশি ফলপ্রসূ।`,
    },
    LONG_SESSION_FATIGUE: {
      title: 'দীর্ঘ সেশনে মনোযোগ হ্রাস',
      desc: (p) =>
        `৬০ মিনিটের বেশি লম্বা সেশনগুলোতে আপনার ফোকাস স্কোর প্রায় ${p.drop}% পর্যন্ত ড্রপ করে (সংক্ষিপ্ত: ${p.short_score}%, দীর্ঘ: ${p.long_score}%)।`,
    },
    IMPROVING: {
      title: 'মনোযোগের ধারাবাহিক উন্নতি 🚀',
      desc: (p) =>
        `আগের সময়কালের তুলনায় আপনার সার্বিক ফোকাস স্কোর ${p.delta}% বৃদ্ধি পেয়েছে (${p.previous_score}% থেকে ${p.current_score}%)।`,
    },
    DECLINING: {
      title: 'মনোযোগে কিছুটা ঘাটতি ⚠️',
      desc: (p) =>
        `আগের সময়কালের চেয়ে আপনার ফোকাস স্কোর ${Math.abs(p.delta)}% হ্রাস পেয়েছে (${p.previous_score}% থেকে ${p.current_score}%)।`,
    },
    CONSISTENCY_HIGH: {
      title: 'দারুণ পড়ার ধারাবাহিকতা',
      desc: (p) =>
        `নির্ধারিত সময়ের মধ্যে আপনি ${p.percentage}% দিন পড়াশোনা করেছেন (${p.days_in_range} দিনের মধ্যে ${p.days_studied} দিন)। চালিয়ে যান!`,
    },
    CONSISTENCY_LOW: {
      title: 'পড়ার নিয়মানুবর্তিতা বৃদ্ধি করুন',
      desc: (p) =>
        `নির্ধারিত সময়ের মধ্যে আপনি মাত্র ${p.percentage}% দিন পড়াশোনা করেছেন (${p.days_in_range} দিনের মধ্যে ${p.days_studied} দিন)। প্রতিদিন অল্প হলেও পড়ার চেষ্টা করুন।`,
    },
    GOAL_HIT_HIGH: {
      title: 'লক্ষ্য অর্জনে দারুণ সাফল্য 🎯',
      desc: (p) =>
        `পড়ার দিনগুলোর মধ্যে ${p.percentage}% দিন আপনি আপনার দৈনিক লক্ষ্য সফলভাবে পূরণ করেছেন।`,
    },
    GOAL_HIT_LOW: {
      title: 'দৈনিক লক্ষ্য পূরণ কমে যাচ্ছে',
      desc: (p) =>
        `পড়ার দিনগুলোর মধ্যে মাত্র ${p.percentage}% দিন দৈনিক লক্ষ্য অর্জিত হয়েছে। লক্ষ্য কিছুটা কমিয়ে ছোট ছোট সেশনে পড়তে পারেন।`,
    },
    MICROSLEEP_WARNING: {
      title: 'তীব্র ক্লান্তির সংকেত (মাইক্রোস্লিপ)',
      desc: (p) =>
        `সেশনে ${p.microsleeps} বার চোখ বুজে তন্দ্রাচ্ছন্ন হয়ে পড়ার লক্ষণ দেখা গেছে। আপনার গভীর ঘুমের অভাব হতে পারে।`,
    },
    YAWN_SPIKE: {
      title: 'ঘন ঘন হাই তোলার প্রবণতা',
      desc: (p) =>
        `প্রতি ঘণ্টায় গড়ে প্রায় ${p.yawn_rate} বার হাই উঠেছে। শরীর ও চোখের বিশ্রাম প্রয়োজন।`,
    },
    BREAK_PATTERN: {
      title: 'দেরিতে অ্যালার্ট বৃদ্ধির সংকেত',
      desc: (p) =>
        `সেশনের ৪৫ মিনিট পর পর বেশি অ্যালার্ট ও সতর্কতা তৈরি হচ্ছে (${p.late_alerts_count} বার)। বিরতিহীন পড়ার কারণে এটি ঘটছে।`,
    },
  },
  en: {
    NOT_ENOUGH_DATA: {
      title: 'More data needed for insights',
      desc: (p) =>
        `At least 5 sessions across 3 distinct days are required (currently ${p.sessions_count || 0} sessions across ${p.days_count || 0} days).`,
    },
    BEST_FOCUS_WINDOW: {
      title: 'Peak Focus Window',
      desc: (p) =>
        `Between ${formatHour(p.start_hour)} and ${formatHour(p.end_hour)}, your weighted focus score peaks at ${p.focus_score}%, which is ${p.diff}% above your average.`,
    },
    LOW_ENERGY_WINDOW: {
      title: 'Low Energy Window',
      desc: (p) =>
        `Between ${formatHour(p.start_hour)} and ${formatHour(p.end_hour)}, your drowsiness rate spikes to ${p.drowsy_share}%, significantly higher than your baseline.`,
    },
    SUBJECT_FOCUS_GAP: {
      title: 'Subject Focus Disparity',
      desc: (p) =>
        `You excel in "${p.strongest_subject}" (${p.strongest_score}%), but focus drops in "${p.weakest_subject}" (${p.weakest_score}%) with an 8+ pt gap (${p.gap}%).`,
    },
    SWEET_SPOT_LENGTH: {
      title: 'Optimal Session Length (Sweet Spot)',
      desc: (p) =>
        `Sessions in the ${p.bucket} duration bucket yield your highest focus scores (averaging ${p.score}%).`,
    },
    LONG_SESSION_FATIGUE: {
      title: 'Fatigue in Long Sessions',
      desc: (p) =>
        `Sessions exceeding 60 minutes exhibit a ${p.drop}% score drop compared to shorter sessions (short: ${p.short_score}%, long: ${p.long_score}%).`,
    },
    IMPROVING: {
      title: 'Upward Focus Trajectory 🚀',
      desc: (p) =>
        `Your weighted focus score increased by ${p.delta}% compared to the prior period (${p.previous_score}% to ${p.current_score}%).`,
    },
    DECLINING: {
      title: 'Focus Score Decline ⚠️',
      desc: (p) =>
        `Your focus score decreased by ${Math.abs(p.delta)}% compared to the prior period (${p.previous_score}% to ${p.current_score}%).`,
    },
    CONSISTENCY_HIGH: {
      title: 'High Study Consistency',
      desc: (p) =>
        `You studied on ${p.percentage}% of days in this period (${p.days_studied} of ${p.days_in_range} days). Keep up the great rhythm!`,
    },
    CONSISTENCY_LOW: {
      title: 'Build Daily Study Habit',
      desc: (p) =>
        `You studied on only ${p.percentage}% of days in this period (${p.days_studied} of ${p.days_in_range} days). Aim for smaller daily study slots.`,
    },
    GOAL_HIT_HIGH: {
      title: 'High Goal Achievement 🎯',
      desc: (p) =>
        `You achieved your daily study goal on ${p.percentage}% of the days you studied.`,
    },
    GOAL_HIT_LOW: {
      title: 'Low Goal Completion Rate',
      desc: (p) =>
        `You reached your daily goal on only ${p.percentage}% of active days. Consider adjusting your goal or splitting it into two blocks.`,
    },
    MICROSLEEP_WARNING: {
      title: 'Drowsiness & Microsleep Warning',
      desc: (p) =>
        `Detected ${p.microsleeps} microsleep episodes. Your body may require restorative sleep rather than forced study.`,
    },
    YAWN_SPIKE: {
      title: 'Frequent Yawning Observed',
      desc: (p) =>
        `Averaged ${p.yawn_rate} yawns per study hour. Take short walks, hydrate, and consider resting.`,
    },
    BREAK_PATTERN: {
      title: 'Late Session Attention Drop',
      desc: (p) =>
        `High alert frequency detected past the 45-minute mark (${p.late_alerts_count} occurrences). Breaks before 45m will improve stamina.`,
    },
  },
};

export const SUGGESTION_TEMPLATES = {
  bn: {
    SUGGEST_HARD_SUBJECT_IN_BEST_WINDOW: 'কঠিন বা গুরুত্বপূর্ণ বিষয়গুলো এই সর্বোচ্চ ফোকাস সময়ে পড়ুন।',
    SUGGEST_BREAK_OR_NAP: 'এই সময়ে হালকা পাওয়ার ন্যাপ, পানি পান অথবা হাঁটাহাঁটি করে বিরতি নিন।',
    SUGGEST_MORE_FOCUS_ON_WEAKEST: 'দুর্বল বিষয়ের জন্য ছোট ছোট সেশনে পড়লে মনোযোগ ধরে রাখা সহজ হবে।',
    SUGGEST_KEEP_SESSIONS_IN_SWEET_SPOT: 'আপনার পড়ালেখা এই নির্দিষ্ট সময়ের ব্লকগুলোতে সীমাবদ্ধ রাখার চেষ্টা করুন।',
    SUGGEST_SHORTER_SESSIONS: 'একটানা পড়ার বদলে ৪৫-৫০ মিনিট পর পর ৫ মিনিটের বিরতি নিন।',
    SUGGEST_MAINTAIN_MOMENTUM: 'আপনার বর্তমান পড়ার রুটিন অত্যন্ত কার্যকর, এটি বজায় রাখুন।',
    SUGGEST_CHECK_SLEEP_AND_ENVIRONMENT: 'ঘুমের সময়সূচি ও পড়ার পরিবেশ চেক করুন, অতিরিক্ত ক্লান্তি এড়িয়ে চলুন।',
    SUGGEST_MAINTAIN_CONSISTENCY: 'নিয়মিত পড়ার এই ধারাবাহিকতা পরীক্ষার ফলাফলকে অনেক এগিয়ে রাখবে।',
    SUGGEST_DAILY_HABIT: 'প্রতিদিন অন্তত ২০-৩০ মিনিট হলেও পড়ার অভ্যাস বজায় রাখুন।',
    SUGGEST_ADJUST_OR_KEEP_GOAL: 'আপনার দৈনিক লক্ষ্যটি চমৎকারভাবে কাজের সাথে সামঞ্জস্যপূর্ণ।',
    SUGGEST_REDUCE_GOAL_OR_SPLIT_SESSIONS: 'দৈনিক লক্ষ্য কিছুটা কমিয়ে সকাল ও বিকেলে ভাগ করে নিন।',
    SUGGEST_PRIORITIZE_SLEEP: 'পড়াশোনার পাশাপাশি পর্যাপ্ত ঘুম নিশ্চিত করুন। ক্লান্ত চোখে বেশিক্ষণ পড়া অপচয় মাত্র।',
    SUGGEST_20_20_20_BREAK: 'প্রতি ৪৫ মিনিট অন্তর চোখ ও মস্তিষ্কের বিশ্রাম নিশ্চিত করুন।',
    SUGGEST_COMPLETE_MORE_SESSIONS: 'নিয়মিত স্টাডি সেশন চালু রাখুন, যাতে সিস্টেম আপনার জন্য নির্ভুল ইনসাইট তৈরি করতে পারে।',
  },
  en: {
    SUGGEST_HARD_SUBJECT_IN_BEST_WINDOW: 'Schedule your most challenging topics during this peak focus window.',
    SUGGEST_BREAK_OR_NAP: 'Take a short walk, hydrate, or take a power nap during this dip.',
    SUGGEST_MORE_FOCUS_ON_WEAKEST: 'Tackle the weaker subject in shorter, focused 20-30 minute sprints.',
    SUGGEST_KEEP_SESSIONS_IN_SWEET_SPOT: 'Structure your study blocks around this ideal session length.',
    SUGGEST_SHORTER_SESSIONS: 'Break long sessions into 45-minute blocks with 5-minute pauses.',
    SUGGEST_MAINTAIN_MOMENTUM: 'Your current study habits are producing great results. Keep it up!',
    SUGGEST_CHECK_SLEEP_AND_ENVIRONMENT: 'Review your sleep schedule and minimize background study distractions.',
    SUGGEST_MAINTAIN_CONSISTENCY: 'Daily consistency is the highest predictor of academic mastery.',
    SUGGEST_DAILY_HABIT: 'Build a ritual by studying at least 20-30 minutes every day.',
    SUGGEST_ADJUST_OR_KEEP_GOAL: 'Your daily study goal is well-calibrated with your current capacity.',
    SUGGEST_REDUCE_GOAL_OR_SPLIT_SESSIONS: 'Split your daily goal into morning and evening chunks.',
    SUGGEST_PRIORITIZE_SLEEP: 'Prioritize 7-8 hours of sleep. Studying through severe fatigue is counter-productive.',
    SUGGEST_20_20_20_BREAK: 'Step away from the screen every 45 minutes to refresh your focus.',
    SUGGEST_COMPLETE_MORE_SESSIONS: 'Keep logging sessions to unlock personalized recommendations.',
  },
};

export const HIGHLIGHT_TEMPLATES = {
  bn: {
    HIGHLIGHT_GOAL_CRUSHED: 'অসাধারণ সপ্তাহ! আপনি প্রায় প্রতিদিনই আপনার নির্ধারিত লক্ষ্য পূরণ করেছেন! 🏆',
    HIGHLIGHT_FOCUS_CHAMPION: 'অবিশ্বাস্য ফোকাস! ৮০%+ গড়ে আপনি একজন প্রকৃত ফোকাস চ্যাম্পিয়ন! ⚡',
    HIGHLIGHT_CONSISTENT_WEEK: 'ধারাবাহিকতার এক চমৎকার উদাহরণ তৈরি করেছেন এই সপ্তাহে! 👏',
    HIGHLIGHT_STEADY_START: 'পড়াশোনার একটি স্থির সূচনা হয়েছে। আগামী সপ্তাহে লক্ষ্য বাড়ানোর চেষ্টা করুন! 📈',
  },
  en: {
    HIGHLIGHT_GOAL_CRUSHED: 'Incredible week! You crushed your daily study goal almost every single day! 🏆',
    HIGHLIGHT_FOCUS_CHAMPION: 'Stellar focus! Averaging 80%+ marks you as a true focus champion! ⚡',
    HIGHLIGHT_CONSISTENT_WEEK: 'Demonstrated exceptional study consistency throughout the week! 👏',
    HIGHLIGHT_STEADY_START: 'A steady study week logged. Aim to ramp up your focus blocks next week! 📈',
  },
};

export function renderInsight(insight, lang = 'bn') {
  const l = lang === 'en' ? 'en' : 'bn';
  const tmpl = INSIGHT_TEMPLATES[l][insight.code] || INSIGHT_TEMPLATES.en[insight.code] || {
    title: insight.code,
    desc: () => 'Insight observation recorded.',
  };

  const title = tmpl.title;
  const desc = typeof tmpl.desc === 'function' ? tmpl.desc(insight.params || {}) : tmpl.desc;
  const sug =
    SUGGESTION_TEMPLATES[l][insight.suggestion] ||
    SUGGESTION_TEMPLATES.en[insight.suggestion] ||
    '';

  return {
    title,
    description: desc,
    suggestion: sug,
    severity: insight.severity || 'info',
    confidence: insight.confidence ?? 1.0,
  };
}
