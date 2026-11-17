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

    # Sort insights: warning (priority 0) > positive (priority 1) > info (priority 2), then by confidence desc
    severity_order = {'warning': 0, 'positive': 1, 'info': 2}
    insights.sort(key=lambda x: (severity_order.get(x['severity'], 3), -x.get('confidence', 0)))

    # Return at most 5 insights
    return insights[:5]
