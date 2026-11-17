"""
FocusMate AI - Mock LLM Provider
Deterministic, local provider for tests and DEBUG mode. Zero external network calls.
"""

import json
from .base import BaseProvider, ProviderResult


class MockProvider(BaseProvider):
    def __init__(self, fail_mode: str = None):
        self.fail_mode = fail_mode
        self.last_call = None
        self.call_count = 0

    def generate(
        self,
        system_prompt: str,
        user_payload: str,
        schema: dict,
        max_tokens: int = 600,
        timeout: int = 20,
    ) -> ProviderResult:
        self.call_count += 1
        self.last_call = {
            'system_prompt': system_prompt,
            'user_payload': user_payload,
            'schema': schema,
            'max_tokens': max_tokens,
            'timeout': timeout,
        }

        # Failure injection for testing
        if self.fail_mode == 'timeout':
            raise TimeoutError("MockProvider simulated network timeout after 20s")
        elif self.fail_mode == 'server_error':
            raise RuntimeError("MockProvider simulated 500 internal server error")
        elif self.fail_mode == 'invalid_json':
            return ProviderResult(
                text="Malformed output {broken_json",
                input_tokens=150,
                output_tokens=30,
            )
        elif self.fail_mode == 'disallowed_url':
            bad_data = {
                'headline': 'Check this site: https://evil-site.com',
                'observations': ['Good focus'],
                'next_step': 'Keep studying',
                'mood': 'good',
            }
            return ProviderResult(
                text=json.dumps(bad_data),
                input_tokens=150,
                output_tokens=50,
            )
        elif self.fail_mode == 'sleep_hour_violation':
            bad_plan = {
                'headline': 'Weekly Plan with Late Slot',
                'summary': 'Summary text here',
                'strengths': ['Strength 1'],
                'focus_areas': ['Focus area 1'],
                'plan': [
                    {
                        'day_index': d,
                        'slots': [
                            {
                                'start_hour': 2 if d == 0 else 10,  # 02:00 sleep violation
                                'duration_minutes': 45,
                                'subject_alias': 'S1',
                                'intent': 'deep_work',
                                'tip': 'Late study',
                            }
                        ],
                    }
                    for d in range(7)
                ],
                'pomodoro_suggestion': {'focus_minutes': 25, 'break_minutes': 5},
                'rest_tip': 'Sleep well',
                'encouragement': 'Keep going',
            }
            return ProviderResult(
                text=json.dumps(bad_plan),
                input_tokens=250,
                output_tokens=120,
            )

        # Detect language from payload or system prompt
        is_bn = ('"language": "bn"' in user_payload or '"language":"bn"' in user_payload or 'language: bn' in user_payload or 'Bengali' in system_prompt)

        # Check which kind is being requested based on schema requirements
        schema_required = schema.get('required', [])

        if 'pomodoro_suggestion' in schema_required:
            # Weekly plan
            if is_bn:
                plan_data = {
                    'headline': 'সাপ্তাহিক রুটিন: সুষম বিরতিতে দীর্ঘস্থায়ী ফোকাস',
                    'summary': 'গত সপ্তাহের পর্যালোচনায় দেখা গেছে সকালে আপনার মনোযোগ সর্বোচ্চ থাকে। প্রতিদিন ছোট ছোট ফোকাস ব্লকে পড়লে লক্ষ্য অর্জন সহজ হবে।',
                    'strengths': ['গড় ফোকাস স্কোর ৮০% অতিক্রম করেছে', 'সকালের সেশনে মনোযোগের ধারাবাহিকতা'],
                    'focus_areas': ['দুপুরের দিকে ক্লান্তি দূর করতে ৫ মিনিট বিরতি নিন', 'মোবাইল দূরে রাখুন'],
                    'plan': [
                        {
                            'day_index': d,
                            'slots': [
                                {
                                    'start_hour': 10,
                                    'duration_minutes': 45,
                                    'subject_alias': 'S1',
                                    'intent': 'deep_work',
                                    'tip': 'সকালের গভীর মনোযোগে পড়ুন',
                                },
                                {
                                    'start_hour': 16,
                                    'duration_minutes': 30,
                                    'subject_alias': None,
                                    'intent': 'review',
                                    'tip': 'সংক্ষিপ্ত রিভিশন ও প্র্যাকটিস',
                                },
                            ],
                        }
                        for d in range(7)
                    ],
                    'pomodoro_suggestion': {
                        'focus_minutes': 25,
                        'break_minutes': 5,
                    },
                    'rest_tip': 'প্রতি রাতে অন্তত ৭-৮ ঘণ্টা নিয়মিত ঘুমানোর অভ্যাস করুন।',
                    'encouragement': 'আপনার ধারাবাহিকতাই আপনাকে সাফল্যের শীর্ষে পৌঁছে দেবে।',
                }
            else:
                plan_data = {
                    'headline': 'Weekly Study Plan: Consistent Rhythm & Focused Retention',
                    'summary': 'Your morning focus window is performing exceptionally well. Structuring short, disciplined sessions will sustain steady progress.',
                    'strengths': ['Solid weighted focus score above 80%', 'Morning study streak consistency'],
                    'focus_areas': ['Integrate brief eye breaks before fatigue sets in', 'Minimize background tab switching'],
                    'plan': [
                        {
                            'day_index': d,
                            'slots': [
                                {
                                    'start_hour': 10,
                                    'duration_minutes': 45,
                                    'subject_alias': 'S1',
                                    'intent': 'deep_work',
                                    'tip': 'Deep work with zero distractions',
                                },
                                {
                                    'start_hour': 16,
                                    'duration_minutes': 30,
                                    'subject_alias': None,
                                    'intent': 'review',
                                    'tip': 'Active recall and summary notes',
                                },
                            ],
                        }
                        for d in range(7)
                    ],
                    'pomodoro_suggestion': {
                        'focus_minutes': 25,
                        'break_minutes': 5,
                    },
                    'rest_tip': 'Prioritize regular sleep before 11 PM to solidify memory.',
                    'encouragement': 'Consistency turns small efforts into extraordinary long-term mastery.',
                }
            return ProviderResult(
                text=json.dumps(plan_data, ensure_ascii=False),
                input_tokens=220,
                output_tokens=180,
            )

        elif 'mood' in schema_required:
            # Debrief
            if is_bn:
                debrief_data = {
                    'headline': 'দারুণ সেশন সম্পন্ন হয়েছে!',
                    'observations': [
                        'ফোকাস স্কোর ছিল ৮৫%, যা প্রশংসনীয়',
                        'টানা ১৫ মিনিট কোনো বিরতি ছাড়া মনোযোগ ছিল',
                    ],
                    'next_step': 'এক গ্লাস পানি পান করুন এবং ৫ মিনিট চোখ বন্ধ রাখুন।',
                    'mood': 'great',
                }
            else:
                debrief_data = {
                    'headline': 'Excellent Study Session Completed!',
                    'observations': [
                        'Maintained an 85% focus score throughout the session',
                        'Sustained a solid 15-minute uninterrupted concentration run',
                    ],
                    'next_step': 'Hydrate and rest your eyes for 5 minutes.',
                    'mood': 'great',
                }
            return ProviderResult(
                text=json.dumps(debrief_data, ensure_ascii=False),
                input_tokens=140,
                output_tokens=65,
            )

        elif 'off_topic' in schema_required:
            # Ask Coach
            if 'game' in user_payload or 'gaming' in user_payload:
                ask_data = {
                    'answer': 'FocusMate AI শুধুমাত্র পড়াশোনা, মনোযোগ ও পরীক্ষার প্রস্তুতির জন্য সহায়তা প্রদান করে। পড়াশোনা সম্পর্কিত যেকোনো বিষয় আমাকে জিজ্ঞাসা করতে পারেন।' if is_bn else 'FocusMate AI is dedicated to study habits, focus, and exam preparation. Please ask me about study routines!',
                    'follow_up_suggestions': ['পমোডোরো শুরু করবেন কীভাবে?', 'ক্লান্তি দূর করার উপায় কী?'] if is_bn else ['How to start Pomodoro?', 'How to avoid study fatigue?'],
                    'off_topic': True,
                }
            else:
                ask_data = {
                    'answer': 'পমোডোরো পদ্ধতিতে সাধারণত ২৫ মিনিট পড়া এবং ৫ মিনিট বিশ্রাম নেওয়া হয়। এটি মস্তিষ্কের ক্লান্তি কমিয়ে স্মৃতিশক্তি বৃদ্ধি করে।' if is_bn else 'The Pomodoro technique alternates 25 minutes of focus with a 5-minute break. This prevents mental fatigue and improves retention.',
                    'follow_up_suggestions': ['৫০/১০ ডিপ স্টাডি কখন করবেন?', 'বিরতিতে কী করা ভালো?'] if is_bn else ['When to use 50/10?', 'What to do during breaks?'],
                    'off_topic': False,
                }
            return ProviderResult(
                text=json.dumps(ask_data, ensure_ascii=False),
                input_tokens=100,
                output_tokens=55,
            )

        # Default fallback JSON
        return ProviderResult(
            text=json.dumps({'message': 'OK'}),
            input_tokens=50,
            output_tokens=20,
        )
