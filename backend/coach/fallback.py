"""
FocusMate AI - Deterministic Rule-Based Coach Fallback
Produces schema-valid, bilingual Coach outputs when LLM is unavailable,
budget is exhausted, or output validation fails.
"""


def generate_fallback_weekly_plan(context: dict, subject_mapping: dict = None) -> dict:
    """
    Constructs a deterministic weekly plan adhering to WEEKLY_PLAN_SCHEMA.
    """
    lang = context.get('language', 'bn')
    score = context.get('weighted_focus_score', 80.0)
    focused_mins = context.get('week_total_focused_minutes', 0)
    daily_goal = context.get('daily_goal_minutes', 120)
    best_windows = context.get('best_hour_windows', ['09-11', '15-17'])
    per_subject = context.get('per_subject', [])

    primary_alias = per_subject[0]['alias'] if per_subject else None

    # Parse best hours for slot generation
    start_h1 = 9
    start_h2 = 15
    try:
        start_h1 = int(best_windows[0].split('-')[0])
        start_h2 = int(best_windows[1].split('-')[0]) if len(best_windows) > 1 else 15
    except Exception:
        pass

    # Ensure start hours are outside sleep hours (05:00 - 22:00)
    if start_h1 in (23, 0, 1, 2, 3, 4):
        start_h1 = 10
    if start_h2 in (23, 0, 1, 2, 3, 4):
        start_h2 = 16

    if lang == 'bn':
        headline = f"সপ্তাহের অধ্যয়ন গাইড: {score}% ফোকাস বজায় রেখে এগিয়ে চলুন"[:90]
        summary = (
            f"গত সপ্তাহে আপনি মোট {focused_mins} মিনিট মনোযোগ দিয়ে পড়েছেন। "
            f"দিনের সেরা কর্মক্ষম সময় হিসেবে {best_windows[0]} লক্ষ্য করা গেছে। "
            f"পরিকল্পিত বিরতি নিয়ে দৈনিক {daily_goal} মিনিটের লক্ষ্য অর্জন করা সম্ভব।"
        )[:400]
        strengths = [
            f"গড় ফোকাস স্কোর {score}% অর্জন করেছেন"[:140],
            f"দিনের সেরা ফোকাস উইন্ডো ({best_windows[0]}) কার্যকর রাখা হয়েছে"[:140],
        ]
        focus_areas = [
            "ক্লান্তি আসার আগেই ৫ মিনিটের চোখের বিরতি নিন"[:140],
            "পড়াশোনার সময় ডিজিটাল ডিস্ট্র্যাকশন দূরে রাখুন"[:140],
        ]
        rest_tip = "রাত ১১টার মধ্যে স্ক্রিন বন্ধ করে চোখের ও মস্তিষ্কের বিশ্রাম নিশ্চিত করুন।"[:140]
        encouragement = "নিয়মিত ছোট ছোট প্রচেষ্টাই দীর্ঘমেয়াদে বড় সাফল্যের চাবিকাঠি।"[:140]
        slot_tip1 = "কোনো নোটিফিকেশন ছাড়া পূর্ণ মনোযোগে পড়ুন"[:100]
        slot_tip2 = "পড়া অংশ রিভিশন ও সংক্ষেপ নোট তৈরি করুন"[:100]
    else:
        headline = f"Weekly Plan: Sustaining {score}% Focus with Planned Rhythm"[:90]
        summary = (
            f"You dedicated {focused_mins} focused minutes this past week. "
            f"Your highest attention occurs during {best_windows[0]}. "
            f"Following these structured blocks will comfortably meet your {daily_goal}m daily goal."
        )[:400]
        strengths = [
            f"Solid {score}% weighted focus maintained"[:140],
            f"Consistent morning study rhythm during {best_windows[0]}"[:140],
        ]
        focus_areas = [
            "Incorporate scheduled eye breaks before fatigue sets in"[:140],
            "Keep phone and non-study tabs out of reach"[:140],
        ]
        rest_tip = "Aim for regular sleep before 11 PM to consolidate learned memory."[:140]
        encouragement = "Small daily consistency creates extraordinary long-term cognitive mastery."[:140]
        slot_tip1 = "Deep focus without digital interruptions"[:100]
        slot_tip2 = "Quick review and active recall notes"[:100]

    # Generate 7-day schedule with valid slots
    plan = []
    for day_idx in range(7):
        is_weekend = day_idx in (4, 5)  # Friday/Saturday in BD, or weekend
        slots = [
            {
                'start_hour': start_h1,
                'duration_minutes': 45,
                'subject_alias': primary_alias,
                'intent': 'deep_work',
                'tip': slot_tip1,
            },
            {
                'start_hour': start_h2,
                'duration_minutes': 30,
                'subject_alias': None,
                'intent': 'review' if not is_weekend else 'light',
                'tip': slot_tip2,
            },
        ]
        plan.append({
            'day_index': day_idx,
            'slots': slots,
        })

    return {
        'headline': headline,
        'summary': summary,
        'strengths': strengths,
        'focus_areas': focus_areas,
        'plan': plan,
        'pomodoro_suggestion': {
            'focus_minutes': 25,
            'break_minutes': 5,
        },
        'rest_tip': rest_tip,
        'encouragement': encouragement,
    }


def generate_fallback_debrief(context: dict, language: str = 'bn') -> dict:
    """
    Constructs a deterministic session debrief adhering to DEBRIEF_SCHEMA.
    """
    duration = context.get('duration_minutes', 25)
    score = context.get('score', 80.0)
    longest_run = context.get('longest_focus_run_minutes', 15)
    pomo_done = context.get('pomodoro_completed', False)

    if score >= 85:
        mood = 'great'
    elif score >= 70:
        mood = 'good'
    elif score >= 50:
        mood = 'ok'
    else:
        mood = 'tired'

    if language == 'bn':
        headline = f"{duration} মিনিটের চমৎকার সেশন সম্পন্ন!"[:80]
        observations = [
            f"ফোকাস স্কোর ছিল {score}%, যা প্রশংসনীয়"[:140],
            f"টানা {longest_run} মিনিট গভীর মনোযোগ ধরে রাখতে পেরেছেন"[:140],
        ]
        if pomo_done:
            observations.append("নির্ধারিত পমোডোরো ব্লক সফলভাবে শেষ হয়েছে"[:140])
        next_step = "এখন ৫ মিনিট পানি পান করে চোখের পেশি শিথিল করুন।"[:140]
    else:
        headline = f"Strong {duration}-Minute Focus Block Completed!"[:80]
        observations = [
            f"Achieved a {score}% focus score across the session"[:140],
            f"Maintained an uninterrupted streak of {longest_run} minutes"[:140],
        ]
        if pomo_done:
            observations.append("Successfully completed the planned Pomodoro interval"[:140])
        next_step = "Take a quick 5-minute break to hydrate and relax your eyes."[:140]

    return {
        'headline': headline,
        'observations': observations[:3],
        'next_step': next_step,
        'mood': mood,
    }


def generate_fallback_ask(question: str, language: str = 'bn') -> dict:
    """
    Constructs a deterministic Q&A response adhering to ASK_SCHEMA.
    """
    clean_q = (question or '').lower()

    if language == 'bn':
        if any(w in clean_q for w in ['pomodoro', 'পমোডোরো', 'টাইমার']):
            answer = (
                "পমোডোরো পদ্ধতিতে সাধারণত ২৫ মিনিট গভীর মনোযোগে পড়ার পর ৫ মিনিট বিরতি নেওয়া হয়। "
                "টানা ৪টি ব্লকের পর একটি দীর্ঘ (১৫-২০ মিনিট) বিরতি চোখের ও মস্তিষ্কের ক্লান্তি দূর করে। "
                "আপনার সুবিধামত ২৫/৫ বা ৫০/১০ প্রিসেট নির্বাচন করতে পারেন।"
            )
            follow_ups = ["৫০/১০ ডিপ স্টাডি কখন করবেন?", "বিরতির সময় কী করা ভালো?"]
            off_topic = False
        elif any(w in clean_q for w in ['ঘুম', 'ক্লান্তি', 'drowsy', 'sleep', 'চোখ']):
            answer = (
                "পড়াশোনার সময় ঘুমভাব এলে প্রথমেই এক গ্লাস ঠাণ্ডা পানি পান করুন এবং চেয়ার থেকে উঠে একটু হাঁটুন। "
                "প্রতি ২০ মিনিট পর ২০ ফুট দূরে ২০ সেকেন্ড তাকানোর '২০-২০-২০' নিয়ম চোখের ক্লান্তি কমাতে দারুণ কার্যকর। "
                "রাতে নির্দিষ্ট সময়ে ঘুমানোর অভ্যাস দিনের বেলার ক্লান্তি বহুলাংশে দূর করে।"
            )
            follow_ups = ["২০-২০-২০ নিয়ম কীভাবে চর্চা করবেন?", "পড়ার সঠিক ভঙ্গি কেমন হওয়া উচিত?"]
            off_topic = False
        elif any(w in clean_q for w in ['মনোযোগ', 'focus', 'distraction', 'ডিস্ট্র্যাকশন']):
            answer = (
                "মনোযোগ বাড়াতে পড়ার টেবিল থেকে মোবাইল দূরে রাখুন এবং পড়ার সময় শুধুমাত্র একটি বিষয়ে ফোকাস করুন। "
                "ক্যালিব্রেশন সম্পূর্ণ রাখলে FocusMate AI আপনার চোখের পলক ও ভঙ্গি ট্র্যাকিং করে মনোযোগ ধরে রাখতে সাহায্য করবে।"
            )
            follow_ups = ["রিডিং মোড কীভাবে কাজ করে?", "দৈনিক লক্ষ্য কীভাবে ঠিক করবেন?"]
            off_topic = False
        else:
            # Generic helpful study response
            answer = (
                "পড়াশোনায় ধারাবাহিকতা ধরে রাখতে নিয়মিত ছোট ছোট ফোকাস ব্লকে অধ্যয়ন এবং স্বাস্থ্যকর বিরতি নেওয়া সবচেয়ে কার্যকর। "
                "কোনো নির্দিষ্ট পড়ার টেকনিক বা পমোডোরো টাইমার নিয়ে কোনো প্রশ্ন থাকলে আমাকে জিজ্ঞাসা করতে পারেন।"
            )
            follow_ups = ["পমোডোরো শুরু করবেন কীভাবে?", "ক্লান্তি দূর করার উপায় কী?"]
            off_topic = False
    else:
        if any(w in clean_q for w in ['pomodoro', 'timer']):
            answer = (
                "The Pomodoro technique pairs 25 minutes of deep focus with a 5-minute restorative break. "
                "After four blocks, take a longer 15-20 minute recovery break to keep your mind energized. "
                "You can also use the 50/10 Deep Study preset if you prefer longer immersion."
            )
            follow_ups = ["When should I use 50/10?", "What should I do during breaks?"]
            off_topic = False
        elif any(w in clean_q for w in ['sleep', 'tired', 'drowsy', 'eye']):
            answer = (
                "When feeling drowsy while studying, stand up, stretch, and drink a glass of cool water. "
                "Use the 20-20-20 rule: every 20 minutes, look at an object 20 feet away for 20 seconds. "
                "Consistent nighttime sleep is the most reliable remedy for daytime study fatigue."
            )
            follow_ups = ["How to reduce digital eye strain?", "What is ideal study posture?"]
            off_topic = False
        else:
            answer = (
                "Consistent, bite-sized study sessions with scheduled rest breaks build deep cognitive retention. "
                "Feel free to ask about Pomodoro rhythms, managing distractions, or setting daily goals."
            )
            follow_ups = ["How to start a Pomodoro run?", "How to avoid distractions?"]
            off_topic = False

    return {
        'answer': answer[:700],
        'follow_up_suggestions': follow_ups[:2],
        'off_topic': off_topic,
    }
