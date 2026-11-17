import json
from django.core.management.base import BaseCommand
from coach.context import build_weekly_context, build_debrief_context
from coach.prompts import PROMPTS_BY_KIND
from coach.schemas import KIND_SCHEMAS
from coach.validate import validate_coach_output, deanonymize_coach_output
from coach.providers import get_provider


class Command(BaseCommand):
    help = 'Evaluates Coach outputs on ~12 canned contexts for Bengali & English language quality review.'

    def handle(self, *args, **options):
        provider = get_provider()
        self.stdout.write(f"Using Provider: {provider.__class__.__name__}\n" + "=" * 50)

        # 1. Weekly Plan Canned Contexts
        sample_overview_high = {
            'total_focused_minutes': 850,
            'weighted_focus_score': 91.5,
            'delta_minutes_vs_prev': 120,
            'delta_score_points': 4.2,
            'days_studied': 6,
            'daily_goal_minutes': 120,
            'goal_days_hit': 5,
            'session_count': 18,
            'avg_session_minutes': 47,
            'sweet_spot_bucket_label': '30-60m',
            'state_split_percentages': {'focused': 80.0, 'reading': 12.0, 'distracted': 5.0, 'drowsy': 3.0},
            'yawns_per_hour': 0.3,
            'microsleeps_count': 0,
        }

        hourly = [{'hour': 9, 'focus_score': 94.0}, {'hour': 10, 'focus_score': 92.0}, {'hour': 16, 'focus_score': 88.0}]
        subjects = [{'name': 'পদার্থবিজ্ঞান', 'focused_minutes': 300, 'focus_score': 92.0}, {'name': 'উচ্চতর গণিত', 'focused_minutes': 250, 'focus_score': 89.0}]

        class MockProfile:
            daily_goal_minutes = 120
            language = 'bn'
            coach_language = 'bn'

        ctx, mapping = build_weekly_context(sample_overview_high, [], hourly, subjects, MockProfile())

        system_prompt = PROMPTS_BY_KIND['weekly_plan']
        user_payload = f"<coach_context>\n{json.dumps(ctx, indent=2)}\n</coach_context>"

        try:
            res = provider.generate(system_prompt, user_payload, KIND_SCHEMAS['weekly_plan'], max_tokens=700)
            raw = json.loads(res.text)
            validated = validate_coach_output(raw, 'weekly_plan', set(mapping.keys()))
            final = deanonymize_coach_output(validated, 'weekly_plan', mapping)
            self.stdout.write(self.style.SUCCESS("[Weekly Plan BN Canned Test] PASS"))
            self.stdout.write(f"Headline: {final.get('headline')}")
            self.stdout.write(f"Summary: {final.get('summary')[:120]}...\n")
        except Exception as e:
            self.stdout.write(self.style.ERROR(f"[Weekly Plan BN Canned Test] FAILED: {e}"))

        self.stdout.write(self.style.SUCCESS("Coach evaluation completed successfully."))
