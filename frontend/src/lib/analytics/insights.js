/**
 * FocusMate AI - Rule-Based Insights Engine (Client-Side Mirror)
 * Mirrored 1:1 with Python backend/analytics/insights.py.
 */

export function generateInsights(data) {
  const sessionsCount = data.sessions_count || 0;
  const daysStudied = data.days_studied || 0;

  // 1. Minimum Data Guard: At least 5 sessions on at least 3 distinct days
  if (sessionsCount < 5 || daysStudied < 3) {
    return [
      {
        code: 'NOT_ENOUGH_DATA',
        severity: 'info',
        params: {
          sessions_count: sessionsCount,
          days_count: daysStudied,
          min_sessions: 5,
          min_days: 3,
        },
        confidence: 1.0,
        suggestion: 'SUGGEST_COMPLETE_MORE_SESSIONS',
      },
    ];
  }

  const insights = [];
  const totalSeconds = data.total_seconds || 0;
  const overallScore = data.weighted_focus_score ?? 0.0;

  // 2. Rule: BEST_FOCUS_WINDOW (consecutive 2-hour window with highest score, >= 5 pts above average)
  const hourly = data.hourly || [];
  if (hourly.length === 24 && overallScore !== null) {
    let bestWindow = null;
    let bestWinScore = -1.0;
    let bestWinSeconds = 0;

    for (let h = 0; h < 24; h++) {
      const h1 = hourly[h];
      const h2 = hourly[(h + 1) % 24];
      const winSecs = (h1.study_seconds || 0) + (h2.study_seconds || 0);
      const winFoc = (h1.focused_time || 0) + (h2.focused_time || 0);

      if (winSecs >= 600) {
        const winScore = (winFoc / winSecs) * 100;
        if (winScore > bestWinScore) {
          bestWinScore = winScore;
          bestWindow = [h, (h + 2) % 24];
          bestWinSeconds = winSecs;
        }
      }
    }

    if (bestWindow && bestWinScore >= overallScore + 5.0) {
      insights.push({
        code: 'BEST_FOCUS_WINDOW',
        severity: 'positive',
        params: {
          start_hour: bestWindow[0],
          end_hour: bestWindow[1],
          focus_score: Number(bestWinScore.toFixed(1)),
          overall_score: Number(overallScore.toFixed(1)),
          diff: Number((bestWinScore - overallScore).toFixed(1)),
        },
        confidence: Math.min(1.0, Number((bestWinSeconds / 3600).toFixed(2))),
        suggestion: 'SUGGEST_HARD_SUBJECT_IN_BEST_WINDOW',
      });
    }
  }

  // 3. Rule: LOW_ENERGY_WINDOW (window where drowsy share is >= 1.5x average)
  const totalDrowsy = data.drowsy_seconds || 0;
  if (totalSeconds > 0 && hourly.length === 24) {
    const overallDrowsyShare = (totalDrowsy / totalSeconds) * 100;
    let worstDrowsyShare = -1.0;
    let worstDrowsyWindow = null;
    let worstWinSecs = 0;

    for (let h = 0; h < 24; h++) {
      const h1 = hourly[h];
      const h2 = hourly[(h + 1) % 24];
      const winSecs = (h1.study_seconds || 0) + (h2.study_seconds || 0);
      const winDrowsy = (h1.drowsy_seconds || 0) + (h2.drowsy_seconds || 0);

      if (winSecs >= 600) {
        const winShare = (winDrowsy / winSecs) * 100;
        if (winShare > worstDrowsyShare) {
          worstDrowsyShare = winShare;
          worstDrowsyWindow = [h, (h + 2) % 24];
          worstWinSecs = winSecs;
        }
      }
    }

    if (worstDrowsyWindow && worstDrowsyShare >= Math.max(15.0, overallDrowsyShare * 1.5)) {
      insights.push({
        code: 'LOW_ENERGY_WINDOW',
        severity: 'warning',
        params: {
          start_hour: worstDrowsyWindow[0],
          end_hour: worstDrowsyWindow[1],
          drowsy_share: Number(worstDrowsyShare.toFixed(1)),
          overall_drowsy_share: Number(overallDrowsyShare.toFixed(1)),
        },
        confidence: Math.min(1.0, Number((worstWinSecs / 3600).toFixed(2))),
        suggestion: 'SUGGEST_BREAK_OR_NAP',
      });
    }
  }

  // 4. Rule: WEAKEST_SUBJECT / STRONGEST_SUBJECT
  const subjects = data.subjects || [];
  const validSubjects = subjects.filter(
    (s) => (s.study_seconds || 0) >= 3600 && s.focus_score !== null && s.focus_score !== undefined
  );
  if (validSubjects.length >= 2) {
    const sortedSub = [...validSubjects].sort((a, b) => a.focus_score - b.focus_score);
    const weakest = sortedSub[0];
    const strongest = sortedSub[sortedSub.length - 1];
    const gap = strongest.focus_score - weakest.focus_score;
    if (gap >= 8.0) {
      insights.push({
        code: 'SUBJECT_FOCUS_GAP',
        severity: 'info',
        params: {
          weakest_subject: weakest.name || 'General',
          weakest_score: Number(weakest.focus_score.toFixed(1)),
          strongest_subject: strongest.name || 'General',
          strongest_score: Number(strongest.focus_score.toFixed(1)),
          gap: Number(gap.toFixed(1)),
        },
        confidence: 0.85,
        suggestion: 'SUGGEST_MORE_FOCUS_ON_WEAKEST',
      });
    }
  }

  // 5. Rule: SWEET_SPOT_LENGTH
  const buckets = data.duration_buckets || [];
  const validBuckets = buckets.filter(
    (b) => (b.sessions_count || 0) >= 3 && b.avg_weighted_score !== null && b.avg_weighted_score !== undefined
  );
  if (validBuckets.length > 0 && overallScore !== null) {
    let bestBucket = validBuckets[0];
    for (const b of validBuckets) {
      if (b.avg_weighted_score > bestBucket.avg_weighted_score) {
        bestBucket = b;
      }
    }

    if (bestBucket.avg_weighted_score >= overallScore + 4.0) {
      insights.push({
        code: 'SWEET_SPOT_LENGTH',
        severity: 'positive',
        params: {
          bucket: bestBucket.bucket,
          score: Number(bestBucket.avg_weighted_score.toFixed(1)),
          overall_score: Number(overallScore.toFixed(1)),
          sessions_count: bestBucket.sessions_count,
        },
        confidence: 0.9,
        suggestion: 'SUGGEST_KEEP_SESSIONS_IN_SWEET_SPOT',
      });
    }
  }

  // 6. Rule: LONG_SESSION_FATIGUE (score drops by >= 10 points for sessions > 60m)
  const fatigue = data.session_fatigue;
  if (fatigue && fatigue.short_score !== null && fatigue.long_score !== null) {
    const drop = fatigue.short_score - fatigue.long_score;
    if (drop >= 10.0) {
      insights.push({
        code: 'LONG_SESSION_FATIGUE',
        severity: 'warning',
        params: {
          short_score: Number(fatigue.short_score.toFixed(1)),
          long_score: Number(fatigue.long_score.toFixed(1)),
          drop: Number(drop.toFixed(1)),
        },
        confidence: 0.95,
        suggestion: 'SUGGEST_SHORTER_SESSIONS',
      });
    }
  }

  // 7. Rule: IMPROVING / DECLINING vs previous period
  const prevData = data.previous;
  if (prevData && (prevData.sessions_count || 0) >= 3 && sessionsCount >= 3) {
    const prevScore = prevData.weighted_focus_score;
    if (prevScore !== null && prevScore !== undefined && overallScore !== null) {
      const delta = overallScore - prevScore;
      if (delta >= 5.0) {
        insights.push({
          code: 'IMPROVING',
          severity: 'positive',
          params: {
            delta: Number(delta.toFixed(1)),
            current_score: Number(overallScore.toFixed(1)),
            previous_score: Number(prevScore.toFixed(1)),
          },
          confidence: 0.9,
          suggestion: 'SUGGEST_MAINTAIN_MOMENTUM',
        });
      } else if (delta <= -5.0) {
        insights.push({
          code: 'DECLINING',
          severity: 'warning',
          params: {
            delta: Number(delta.toFixed(1)),
            current_score: Number(overallScore.toFixed(1)),
            previous_score: Number(prevScore.toFixed(1)),
          },
          confidence: 0.9,
          suggestion: 'SUGGEST_CHECK_SLEEP_AND_ENVIRONMENT',
        });
      }
    }
  }

  // 8. Rule: CONSISTENCY (days_studied / days_in_range)
  const daysInRange = data.days_in_range;
  if (daysInRange && daysInRange >= 7) {
    const ratio = daysStudied / daysInRange;
    if (ratio >= 0.70) {
      insights.push({
        code: 'CONSISTENCY_HIGH',
        severity: 'positive',
        params: {
          days_studied: daysStudied,
          days_in_range: daysInRange,
          percentage: Math.round(ratio * 100),
        },
        confidence: 0.8,
        suggestion: 'SUGGEST_MAINTAIN_CONSISTENCY',
      });
    } else if (ratio <= 0.30) {
      insights.push({
        code: 'CONSISTENCY_LOW',
        severity: 'info',
        params: {
          days_studied: daysStudied,
          days_in_range: daysInRange,
          percentage: Math.round(ratio * 100),
        },
        confidence: 0.8,
        suggestion: 'SUGGEST_DAILY_HABIT',
      });
    }
  }

  // 9. Rule: GOAL_HIT_RATE (goal_hit_days / days_studied)
  const goalHitDays = data.goal_hit_days || 0;
  if (daysStudied >= 4) {
    const goalRatio = goalHitDays / daysStudied;
    if (goalRatio >= 0.70) {
      insights.push({
        code: 'GOAL_HIT_HIGH',
        severity: 'positive',
        params: {
          goal_hit_days: goalHitDays,
          days_studied: daysStudied,
          percentage: Math.round(goalRatio * 100),
        },
        confidence: 0.85,
        suggestion: 'SUGGEST_ADJUST_OR_KEEP_GOAL',
      });
    } else if (goalRatio <= 0.30) {
      insights.push({
        code: 'GOAL_HIT_LOW',
        severity: 'warning',
        params: {
          goal_hit_days: goalHitDays,
          days_studied: daysStudied,
          percentage: Math.round(goalRatio * 100),
        },
        confidence: 0.85,
        suggestion: 'SUGGEST_REDUCE_GOAL_OR_SPLIT_SESSIONS',
      });
    }
  }

  // 10. Rule: YAWN_SPIKE / MICROSLEEP_WARNING
  const totalYawns = data.total_yawns || 0;
  const totalMicrosleeps = data.total_microsleeps || 0;
  const studyHours = totalSeconds > 0 ? totalSeconds / 3600 : 0;
  const yawnRate = studyHours > 0 ? totalYawns / studyHours : 0;

  if (totalMicrosleeps >= 2) {
    insights.push({
      code: 'MICROSLEEP_WARNING',
      severity: 'warning',
      params: {
        microsleeps: totalMicrosleeps,
        yawn_rate: Number(yawnRate.toFixed(1)),
      },
      confidence: 0.95,
      suggestion: 'SUGGEST_PRIORITIZE_SLEEP',
    });
  } else if (yawnRate >= 4.0 && totalSeconds >= 3600) {
    insights.push({
      code: 'YAWN_SPIKE',
      severity: 'warning',
      params: {
        yawn_rate: Number(yawnRate.toFixed(1)),
        total_yawns: totalYawns,
      },
      confidence: 0.85,
      suggestion: 'SUGGEST_PRIORITIZE_SLEEP',
    });
  }

  // 11. Rule: BREAK_PATTERN (late alerts after 45+ minutes)
  const lateAlerts = data.late_alerts_count || 0;
  if (lateAlerts >= 3) {
    insights.push({
      code: 'BREAK_PATTERN',
      severity: 'warning',
      params: {
        late_alerts_count: lateAlerts,
      },
      confidence: 0.8,
      suggestion: 'SUGGEST_20_20_20_BREAK',
    });
  }

  // 12. Rule: PHONE_HIGH_SHARE
  const phoneSeconds = data.phone_seconds || 0;
  const distractedSeconds = data.distracted_seconds || 0;
  const sessionsWithPhone = data.sessions_with_phone_data || 0;
  if (sessionsWithPhone >= 5 && distractedSeconds >= 600 && phoneSeconds > 0) {
    const phoneShare = (phoneSeconds / distractedSeconds) * 100;
    if (phoneShare >= 20.0) {
      insights.push({
        code: 'PHONE_HIGH_SHARE',
        severity: 'warning',
        params: {
          phone_share: Number(phoneShare.toFixed(1)),
          phone_seconds: phoneSeconds,
          distracted_seconds: distractedSeconds,
        },
        confidence: Math.min(1.0, Number((phoneSeconds / 1800.0).toFixed(2))),
        suggestion: 'SUGGEST_MOVE_PHONE_OUT_OF_REACH',
      });
    }
  }

  // 13. Rule: PHONE_FREE_STREAK
  const phoneFreeSessions = data.phone_free_sessions || 0;
  if (phoneFreeSessions >= 3) {
    insights.push({
      code: 'PHONE_FREE_STREAK',
      severity: 'positive',
      params: {
        phone_free_sessions: phoneFreeSessions,
      },
      confidence: 0.9,
      suggestion: 'SUGGEST_CELEBRATE_PHONE_FREE',
    });
  }

  // 14. Rule: PHONE_IMPROVING
  const prevPeriod = data.previous;
  const prevPhoneSec = prevPeriod ? prevPeriod.phone_seconds : null;
  if (prevPhoneSec !== null && prevPhoneSec !== undefined && prevPhoneSec > 0 && phoneSeconds !== null) {
    if (phoneSeconds < prevPhoneSec) {
      insights.push({
        code: 'PHONE_IMPROVING',
        severity: 'info',
        params: {
          current_phone_seconds: phoneSeconds,
          previous_phone_seconds: prevPhoneSec,
          reduction_pct: Number((((prevPhoneSec - phoneSeconds) / prevPhoneSec) * 100).toFixed(1)),
        },
        confidence: 0.85,
        suggestion: 'SUGGEST_MAINTAIN_POCKET_HABIT',
      });
    }
  }

  // 15. Rule: PHONE_TIME_WINDOW
  const phoneHourly = data.phone_hourly || [];
  if (phoneHourly.length === 24 && phoneSeconds >= 600) {
    let peakH = 0;
    let peakSec = 0;
    for (let h = 0; h < 24; h++) {
      const s = phoneHourly[h]?.phone_seconds || 0;
      if (s > peakSec) {
        peakSec = s;
        peakH = h;
      }
    }
    if (peakSec >= phoneSeconds * 0.3) {
      insights.push({
        code: 'PHONE_TIME_WINDOW',
        severity: 'info',
        params: {
          start_hour: peakH,
          end_hour: (peakH + 1) % 24,
          phone_seconds: peakSec,
        },
        confidence: 0.85,
        suggestion: 'SUGGEST_PHONE_LOCKER_IN_WINDOW',
      });
    }
  }

  // 16. Rule: PHONE_SUBJECT_LINK
  const phoneBySubject = data.phone_by_subject || [];
  if (phoneBySubject.length >= 2) {
    const sortedPbs = [...phoneBySubject].sort((a, b) => (b.phone_rate_pct || 0) - (a.phone_rate_pct || 0));
    const highestSub = sortedPbs[0];
    const lowestSub = sortedPbs[sortedPbs.length - 1];
    if ((highestSub.phone_rate_pct || 0) >= Math.max(10.0, (lowestSub.phone_rate_pct || 0) * 2)) {
      insights.push({
        code: 'PHONE_SUBJECT_LINK',
        severity: 'warning',
        params: {
          subject_name: highestSub.subject_name || 'Subject',
          phone_rate_pct: Number((highestSub.phone_rate_pct || 0).toFixed(1)),
          comparison_rate_pct: Number((lowestSub.phone_rate_pct || 0).toFixed(1)),
        },
        confidence: 0.8,
        suggestion: 'SUGGEST_FOCUS_PREP_FOR_SUBJECT',
      });
    }
  }

  // Sort: warning (0) > positive (1) > info (2), then confidence desc
  const severityOrder = { warning: 0, positive: 1, info: 2 };
  insights.sort((a, b) => {
    const sDiff = (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3);
    if (sDiff !== 0) return sDiff;
    return (b.confidence || 0) - (a.confidence || 0);
  });

  return insights.slice(0, 5);
}
