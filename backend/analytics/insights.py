"""
FocusMate AI - Rule-Based Insights Engine
Deterministic, pure functions that analyze study sessions and generate prioritized, actionable insights.
Guarded by minimum-data thresholds with zero LLM dependency.
"""

def generate_insights(data: dict) -> list:
    """
    Evaluates study analytics data and returns a list of rule-based insights:
    [{
        'code': 'BEST_FOCUS_WINDOW',
        'severity': 'positive' | 'info' | 'warning',
        'params': {...},
        'confidence': 0.0 - 1.0,
        'suggestion': 'SUGGEST_HARD_SUBJECT_IN_BEST_WINDOW'
    }]
    """
    sessions_count = data.get('sessions_count', 0)
    days_studied = data.get('days_studied', 0)

    # 1. Minimum Data Guard: At least 5 sessions on at least 3 distinct days
    if sessions_count < 5 or days_studied < 3:
        return [{
            'code': 'NOT_ENOUGH_DATA',
            'severity': 'info',
            'params': {
                'sessions_count': sessions_count,
                'days_count': days_studied,
                'min_sessions': 5,
                'min_days': 3,
            },
            'confidence': 1.0,
            'suggestion': 'SUGGEST_COMPLETE_MORE_SESSIONS',
        }]

    insights = []
    total_seconds = data.get('total_seconds', 0)
    overall_score = data.get('weighted_focus_score', 0.0)

    # 2. Rule: BEST_FOCUS_WINDOW (consecutive 2-hour window with highest score, >= 5 pts above average)
    hourly = data.get('hourly', [])
    if hourly and len(hourly) == 24 and overall_score is not None:
        best_window = None
        best_win_score = -1.0
        best_win_seconds = 0

        for h in range(24):
            h1 = hourly[h]
            h2 = hourly[(h + 1) % 24]
            win_secs = (h1.get('study_seconds') or 0) + (h2.get('study_seconds') or 0)
            win_foc = (h1.get('focused_time') or 0) + (h2.get('focused_time') or 0)

            # Need at least 10 minutes total in the window
            if win_secs >= 600:
                win_score = (win_foc / win_secs) * 100
                if win_score > best_win_score:
                    best_win_score = win_score
                    best_window = (h, (h + 2) % 24)
                    best_win_seconds = win_secs

        if best_window and best_win_score >= (overall_score + 5.0):
            insights.append({
                'code': 'BEST_FOCUS_WINDOW',
                'severity': 'positive',
                'params': {
                    'start_hour': best_window[0],
                    'end_hour': best_window[1],
                    'focus_score': round(best_win_score, 1),
                    'overall_score': round(overall_score, 1),
                    'diff': round(best_win_score - overall_score, 1),
                },
                'confidence': min(1.0, round(best_win_seconds / 3600, 2)),
                'suggestion': 'SUGGEST_HARD_SUBJECT_IN_BEST_WINDOW',
            })

    # 3. Rule: LOW_ENERGY_WINDOW (window where drowsy share is >= 1.5x average)
    total_drowsy = data.get('drowsy_seconds', 0)
    if total_seconds > 0 and hourly:
        overall_drowsy_share = (total_drowsy / total_seconds) * 100
        worst_drowsy_share = -1.0
        worst_drowsy_window = None
        worst_win_secs = 0

        for h in range(24):
            h1 = hourly[h]
            h2 = hourly[(h + 1) % 24]
            win_secs = (h1.get('study_seconds') or 0) + (h2.get('study_seconds') or 0)
            win_drowsy = (h1.get('drowsy_seconds') or 0) + (h2.get('drowsy_seconds') or 0)

            if win_secs >= 600:
                win_share = (win_drowsy / win_secs) * 100
                if win_share > worst_drowsy_share:
                    worst_drowsy_share = win_share
                    worst_drowsy_window = (h, (h + 2) % 24)
                    worst_win_secs = win_secs

        if worst_drowsy_window and worst_drowsy_share >= max(15.0, overall_drowsy_share * 1.5):
            insights.append({
                'code': 'LOW_ENERGY_WINDOW',
                'severity': 'warning',
                'params': {
                    'start_hour': worst_drowsy_window[0],
                    'end_hour': worst_drowsy_window[1],
                    'drowsy_share': round(worst_drowsy_share, 1),
                    'overall_drowsy_share': round(overall_drowsy_share, 1),
                },
                'confidence': min(1.0, round(worst_win_secs / 3600, 2)),
                'suggestion': 'SUGGEST_BREAK_OR_NAP',
            })

    # 4. Rule: WEAKEST_SUBJECT / STRONGEST_SUBJECT
    subjects = data.get('subjects', [])
    valid_subjects = [s for s in subjects if (s.get('study_seconds') or 0) >= 3600 and s.get('focus_score') is not None]
    if len(valid_subjects) >= 2:
        sorted_sub = sorted(valid_subjects, key=lambda s: s['focus_score'])
        weakest = sorted_sub[0]
        strongest = sorted_sub[-1]
        gap = strongest['focus_score'] - weakest['focus_score']
        if gap >= 8.0:
            insights.append({
                'code': 'SUBJECT_FOCUS_GAP',
                'severity': 'info',
                'params': {
                    'weakest_subject': weakest.get('name') or 'General',
                    'weakest_score': round(weakest['focus_score'], 1),
                    'strongest_subject': strongest.get('name') or 'General',
                    'strongest_score': round(strongest['focus_score'], 1),
                    'gap': round(gap, 1),
                },
                'confidence': 0.85,
                'suggestion': 'SUGGEST_MORE_FOCUS_ON_WEAKEST',
            })

    # 5. Rule: SWEET_SPOT_LENGTH
    buckets = data.get('duration_buckets', [])
    valid_buckets = [b for b in buckets if (b.get('sessions_count') or 0) >= 3 and b.get('avg_weighted_score') is not None]
    if valid_buckets and overall_score is not None:
        best_bucket = max(valid_buckets, key=lambda b: b['avg_weighted_score'])
        if best_bucket['avg_weighted_score'] >= (overall_score + 4.0):
            insights.append({
                'code': 'SWEET_SPOT_LENGTH',
                'severity': 'positive',
                'params': {
                    'bucket': best_bucket.get('bucket'),
                    'score': round(best_bucket['avg_weighted_score'], 1),
                    'overall_score': round(overall_score, 1),
                    'sessions_count': best_bucket['sessions_count'],
                },
                'confidence': 0.9,
                'suggestion': 'SUGGEST_KEEP_SESSIONS_IN_SWEET_SPOT',
            })

    # 6. Rule: LONG_SESSION_FATIGUE (score drops by >= 10 points for sessions > 60m)
    session_fatigue = data.get('session_fatigue')
    if session_fatigue:
        short_score = session_fatigue.get('short_score')
        long_score = session_fatigue.get('long_score')
        if short_score is not None and long_score is not None:
            drop = short_score - long_score
            if drop >= 10.0:
                insights.append({
                    'code': 'LONG_SESSION_FATIGUE',
                    'severity': 'warning',
                    'params': {
                        'short_score': round(short_score, 1),
                        'long_score': round(long_score, 1),
                        'drop': round(drop, 1),
                    },
                    'confidence': 0.95,
                    'suggestion': 'SUGGEST_SHORTER_SESSIONS',
                })

    # 7. Rule: IMPROVING / DECLINING vs previous period
    prev_data = data.get('previous')
    if prev_data and prev_data.get('sessions_count', 0) >= 3 and sessions_count >= 3:
        prev_score = prev_data.get('weighted_focus_score')
        if prev_score is not None and overall_score is not None:
            delta = overall_score - prev_score
            if delta >= 5.0:
                insights.append({
                    'code': 'IMPROVING',
                    'severity': 'positive',
                    'params': {
                        'delta': round(delta, 1),
                        'current_score': round(overall_score, 1),
                        'previous_score': round(prev_score, 1),
                    },
                    'confidence': 0.9,
                    'suggestion': 'SUGGEST_MAINTAIN_MOMENTUM',
                })
            elif delta <= -5.0:
                insights.append({
                    'code': 'DECLINING',
                    'severity': 'warning',
                    'params': {
                        'delta': round(delta, 1),
                        'current_score': round(overall_score, 1),
                        'previous_score': round(prev_score, 1),
                    },
                    'confidence': 0.9,
                    'suggestion': 'SUGGEST_CHECK_SLEEP_AND_ENVIRONMENT',
                })

    # 8. Rule: CONSISTENCY (days_studied / days_in_range)
    days_in_range = data.get('days_in_range')
    if days_in_range and days_in_range >= 7:
        ratio = days_studied / days_in_range
        if ratio >= 0.70:
            insights.append({
                'code': 'CONSISTENCY_HIGH',
                'severity': 'positive',
                'params': {
                    'days_studied': days_studied,
                    'days_in_range': days_in_range,
                    'percentage': round(ratio * 100),
                },
                'confidence': 0.8,
                'suggestion': 'SUGGEST_MAINTAIN_CONSISTENCY',
            })
        elif ratio <= 0.30:
            insights.append({
                'code': 'CONSISTENCY_LOW',
                'severity': 'info',
                'params': {
                    'days_studied': days_studied,
                    'days_in_range': days_in_range,
                    'percentage': round(ratio * 100),
                },
                'confidence': 0.8,
                'suggestion': 'SUGGEST_DAILY_HABIT',
            })

    # 9. Rule: GOAL_HIT_RATE (goal_hit_days / days_studied)
    goal_hit_days = data.get('goal_hit_days', 0)
    if days_studied >= 4:
        goal_ratio = goal_hit_days / days_studied
        if goal_ratio >= 0.70:
            insights.append({
                'code': 'GOAL_HIT_HIGH',
                'severity': 'positive',
                'params': {
                    'goal_hit_days': goal_hit_days,
                    'days_studied': days_studied,
                    'percentage': round(goal_ratio * 100),
                },
                'confidence': 0.85,
                'suggestion': 'SUGGEST_ADJUST_OR_KEEP_GOAL',
            })
        elif goal_ratio <= 0.30:
            insights.append({
                'code': 'GOAL_HIT_LOW',
                'severity': 'warning',
                'params': {
                    'goal_hit_days': goal_hit_days,
                    'days_studied': days_studied,
                    'percentage': round(goal_ratio * 100),
                },
                'confidence': 0.85,
                'suggestion': 'SUGGEST_REDUCE_GOAL_OR_SPLIT_SESSIONS',
            })

    # 10. Rule: YAWN_SPIKE / MICROSLEEP_WARNING
    total_yawns = data.get('total_yawns', 0)
    total_microsleeps = data.get('total_microsleeps', 0)
    study_hours = total_seconds / 3600.0 if total_seconds > 0 else 0
    yawn_rate = total_yawns / study_hours if study_hours > 0 else 0

    if total_microsleeps >= 2:
        insights.append({
            'code': 'MICROSLEEP_WARNING',
            'severity': 'warning',
            'params': {
                'microsleeps': total_microsleeps,
                'yawn_rate': round(yawn_rate, 1),
            },
            'confidence': 0.95,
            'suggestion': 'SUGGEST_PRIORITIZE_SLEEP',
        })
    elif yawn_rate >= 4.0 and total_seconds >= 3600:
        insights.append({
            'code': 'YAWN_SPIKE',
            'severity': 'warning',
            'params': {
                'yawn_rate': round(yawn_rate, 1),
                'total_yawns': total_yawns,
            },
            'confidence': 0.85,
            'suggestion': 'SUGGEST_PRIORITIZE_SLEEP',
        })

    # 11. Rule: BREAK_PATTERN (late alerts after 45+ minutes)
    late_alerts = data.get('late_alerts_count', 0)
    if late_alerts >= 3:
        insights.append({
            'code': 'BREAK_PATTERN',
            'severity': 'warning',
            'params': {
                'late_alerts_count': late_alerts,
            },
            'confidence': 0.8,
            'suggestion': 'SUGGEST_20_20_20_BREAK',
        })

    # 12. Rule: PHONE_HIGH_SHARE
    phone_seconds = data.get('phone_seconds', 0)
    distracted_seconds = data.get('distracted_seconds', 0)
    sessions_with_phone = data.get('sessions_with_phone_data', 0)
    if sessions_with_phone >= 5 and distracted_seconds >= 600 and phone_seconds > 0:
        phone_share = (phone_seconds / distracted_seconds) * 100
        if phone_share >= 20.0:
            insights.append({
                'code': 'PHONE_HIGH_SHARE',
                'severity': 'warning',
                'params': {
                    'phone_share': round(phone_share, 1),
                    'phone_seconds': phone_seconds,
                    'distracted_seconds': distracted_seconds,
                },
                'confidence': min(1.0, round(phone_seconds / 1800.0, 2)),
                'suggestion': 'SUGGEST_MOVE_PHONE_OUT_OF_REACH',
            })

    # 13. Rule: PHONE_FREE_STREAK
    phone_free_sessions = data.get('phone_free_sessions', 0)
    if phone_free_sessions >= 3:
        insights.append({
            'code': 'PHONE_FREE_STREAK',
            'severity': 'positive',
            'params': {
                'phone_free_sessions': phone_free_sessions,
            },
            'confidence': 0.9,
            'suggestion': 'SUGGEST_CELEBRATE_PHONE_FREE',
        })

    # 14. Rule: PHONE_IMPROVING
    prev_phone_sec = prev_data.get('phone_seconds') if prev_data else None
    if prev_phone_sec is not None and prev_phone_sec > 0 and phone_seconds is not None:
        if phone_seconds < prev_phone_sec:
            insights.append({
                'code': 'PHONE_IMPROVING',
                'severity': 'info',
                'params': {
                    'current_phone_seconds': phone_seconds,
                    'previous_phone_seconds': prev_phone_sec,
                    'reduction_pct': round((prev_phone_sec - phone_seconds) / prev_phone_sec * 100, 1),
                },
                'confidence': 0.85,
                'suggestion': 'SUGGEST_MAINTAIN_POCKET_HABIT',
            })

    # 15. Rule: PHONE_TIME_WINDOW
    phone_hourly = data.get('phone_hourly', [])
    if phone_hourly and len(phone_hourly) == 24 and phone_seconds >= 600:
        peak_h = max(range(24), key=lambda h: phone_hourly[h].get('phone_seconds', 0))
        peak_sec = phone_hourly[peak_h].get('phone_seconds', 0)
        if peak_sec >= (phone_seconds * 0.3):
            insights.append({
                'code': 'PHONE_TIME_WINDOW',
                'severity': 'info',
                'params': {
                    'start_hour': peak_h,
                    'end_hour': (peak_h + 1) % 24,
                    'phone_seconds': peak_sec,
                },
                'confidence': 0.85,
                'suggestion': 'SUGGEST_PHONE_LOCKER_IN_WINDOW',
            })

    # 16. Rule: PHONE_SUBJECT_LINK
    phone_by_subject = data.get('phone_by_subject', [])
    if len(phone_by_subject) >= 2:
        sorted_pbs = sorted(phone_by_subject, key=lambda s: s.get('phone_rate_pct', 0), reverse=True)
        highest_sub = sorted_pbs[0]
        lowest_sub = sorted_pbs[-1]
        if highest_sub.get('phone_rate_pct', 0) >= max(10.0, lowest_sub.get('phone_rate_pct', 0) * 2):
            insights.append({
                'code': 'PHONE_SUBJECT_LINK',
                'severity': 'warning',
                'params': {
                    'subject_name': highest_sub.get('subject_name', 'Subject'),
                    'phone_rate_pct': round(highest_sub.get('phone_rate_pct', 0), 1),
                    'comparison_rate_pct': round(lowest_sub.get('phone_rate_pct', 0), 1),
                },
                'confidence': 0.8,
                'suggestion': 'SUGGEST_FOCUS_PREP_FOR_SUBJECT',
            })

    # 17. Rule: WEB_OFFTASK_HIGH
    web_offtask_sec = data.get('web_offtask_seconds', 0)
    sessions_with_web = data.get('sessions_with_web_data', 0)
    if sessions_with_web >= 3 and total_seconds >= 600 and web_offtask_sec >= 600:
        web_offtask_share = (web_offtask_sec / total_seconds) * 100
        if web_offtask_share >= 20.0:
            insights.append({
                'code': 'WEB_OFFTASK_HIGH',
                'severity': 'warning',
                'params': {
                    'web_offtask_share': round(web_offtask_share, 1),
                    'web_offtask_seconds': web_offtask_sec,
                    'study_seconds': total_seconds,
                },
                'confidence': min(1.0, round(web_offtask_sec / 1800.0, 2)),
                'suggestion': 'SUGGEST_USE_EXTENSION_PAUSE_OR_ALLOWLIST',
            })

    # 18. Rule: WEB_HIDDEN_DISTRACTION
    web_hidden_sec = data.get('web_hidden_distraction_seconds', 0)
    if sessions_with_web >= 3 and web_hidden_sec >= 300:
        hidden_share = round((web_hidden_sec / total_seconds * 100), 1) if total_seconds > 0 else 0.0
        insights.append({
            'code': 'WEB_HIDDEN_DISTRACTION',
            'severity': 'warning',
            'params': {
                'web_hidden_distraction_seconds': web_hidden_sec,
                'hidden_distraction_share': hidden_share,
            },
            'confidence': min(1.0, round(web_hidden_sec / 900.0, 2)),
            'suggestion': 'SUGGEST_ENABLE_NUDGES_FOR_HIDDEN_DISTRACTION',
        })

    # 19. Rule: WEB_SWITCHING_HIGH
    web_switches_per_hour = data.get('web_tab_switches_per_study_hour', 0.0)
    if sessions_with_web >= 3 and total_seconds >= 3600 and web_switches_per_hour >= 40.0:
        insights.append({
            'code': 'WEB_SWITCHING_HIGH',
            'severity': 'warning',
            'params': {
                'tab_switches_per_hour': round(web_switches_per_hour, 1),
            },
            'confidence': 0.85,
            'suggestion': 'SUGGEST_SINGLE_TAB_FOCUS',
        })

    # 20. Rule: WEB_IMPROVING
    prev_web_offtask = prev_data.get('web_offtask_seconds') if prev_data else None
    if prev_web_offtask is not None and prev_web_offtask > 0 and web_offtask_sec is not None:
        if web_offtask_sec < prev_web_offtask:
            reduc = round((prev_web_offtask - web_offtask_sec) / prev_web_offtask * 100, 1)
            if reduc >= 25.0:
                insights.append({
                    'code': 'WEB_IMPROVING',
                    'severity': 'positive',
                    'params': {
                        'current_offtask_seconds': web_offtask_sec,
                        'previous_offtask_seconds': prev_web_offtask,
                        'reduction_pct': reduc,
                    },
                    'confidence': 0.85,
                    'suggestion': 'SUGGEST_KEEP_UP_CLEAN_BROWSING',
                })

    # 21. Rule: CLEAN_BROWSER_STREAK
    clean_browser_sessions = data.get('clean_browser_sessions', 0)
    if clean_browser_sessions >= 3:
        insights.append({
            'code': 'CLEAN_BROWSER_STREAK',
            'severity': 'positive',
            'params': {
                'clean_browser_sessions': clean_browser_sessions,
            },
            'confidence': 0.9,
            'suggestion': 'SUGGEST_CELEBRATE_CLEAN_BROWSING',
        })

    # 22. Rule: WEB_TIME_WINDOW
    web_hourly = data.get('web_hourly', [])
    if web_hourly and len(web_hourly) == 24 and web_offtask_sec >= 600:
        peak_h = max(range(24), key=lambda h: web_hourly[h].get('offtask_seconds', 0))
        peak_sec = web_hourly[peak_h].get('offtask_seconds', 0)
        if peak_sec >= (web_offtask_sec * 0.3):
            insights.append({
                'code': 'WEB_TIME_WINDOW',
                'severity': 'info',
                'params': {
                    'start_hour': peak_h,
                    'end_hour': (peak_h + 1) % 24,
                    'offtask_seconds': peak_sec,
                },
                'confidence': 0.85,
                'suggestion': 'SUGGEST_STRICTER_NUDGES_IN_WINDOW',
            })

    # Sort insights: warning (priority 0) > positive (priority 1) > info (priority 2), then by confidence desc
    severity_order = {'warning': 0, 'positive': 1, 'info': 2}
    insights.sort(key=lambda x: (severity_order.get(x['severity'], 3), -x.get('confidence', 0)))

    # Return at most 5 insights
    return insights[:5]
