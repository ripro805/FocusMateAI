"""
FocusMate AI - Coach Output Validation & Deanonymization
Rigorous JSON Schema validation, semantic sanity checks, and safe alias mapping.
"""

import re
import html
import jsonschema
from .schemas import KIND_SCHEMAS

# Prohibited content patterns in LLM outputs
URL_PATTERN = re.compile(r'(?:https?://|www\.)[^\s<>"]+|ftp://[^\s<>"]+', re.IGNORECASE)
HTML_TAG_PATTERN = re.compile(r'<[^>]+>')
CODE_FENCE_PATTERN = re.compile(r'```')
MARKDOWN_LINK_PATTERN = re.compile(r'\[([^\]]+)\]\(([^)]+)\)')
SECRET_KEY_PATTERN = re.compile(r'(?:api_key|system_prompt|bearer|anthropic_key|gemini_key)', re.IGNORECASE)


class ValidationError(Exception):
    """Raised when coach LLM output violates schema or semantic safety rules."""
    pass


def validate_text_field(text: str, field_name: str = "text") -> None:
    """
    Checks that a text string has no URLs, HTML, code fences, or secret leakage.
    """
    if not isinstance(text, str):
        return

    if URL_PATTERN.search(text):
        raise ValidationError(f"URL detected in field '{field_name}'")

    if HTML_TAG_PATTERN.search(text):
        raise ValidationError(f"HTML tag detected in field '{field_name}'")

    if CODE_FENCE_PATTERN.search(text):
        raise ValidationError(f"Code fence detected in field '{field_name}'")

    if MARKDOWN_LINK_PATTERN.search(text):
        raise ValidationError(f"Markdown link detected in field '{field_name}'")

    if SECRET_KEY_PATTERN.search(text):
        raise ValidationError(f"Sensitive key pattern detected in field '{field_name}'")


def recursively_validate_strings(data, path="root"):
    """
    Recursively scans all strings in a data structure to ensure semantic safety.
    """
    if isinstance(data, str):
        validate_text_field(data, path)
    elif isinstance(data, list):
        for idx, item in enumerate(data):
            recursively_validate_strings(item, f"{path}[{idx}]")
    elif isinstance(data, dict):
        for key, value in data.items():
            recursively_validate_strings(value, f"{path}.{key}")


def validate_coach_output(output_data: dict, kind: str, known_aliases: set = None) -> dict:
    """
    Validates output structure against kind schema and applies domain constraints.
    Raises ValidationError on any failure.
    """
    schema = KIND_SCHEMAS.get(kind)
    if not schema:
        raise ValidationError(f"Unknown coach kind '{kind}'")

    if not isinstance(output_data, dict):
        raise ValidationError("Coach output must be a dictionary")

    # 1. Structural Schema validation
    try:
        jsonschema.validate(instance=output_data, schema=schema)
    except jsonschema.exceptions.ValidationError as e:
        raise ValidationError(f"Schema validation failed for {kind}: {e.message}") from e

    # 2. Text sanitization across all fields (no URLs, HTML, code fences)
    recursively_validate_strings(output_data)

    # 3. Domain constraints for weekly_plan
    if kind == 'weekly_plan':
        plan_days = output_data.get('plan', [])
        valid_aliases = known_aliases or set()

        for day in plan_days:
            slots = day.get('slots', [])
            if len(slots) > 3:
                raise ValidationError("Day has more than 3 study slots")

            total_day_minutes = 0
            for slot in slots:
                start_hour = slot.get('start_hour', 0)
                duration = slot.get('duration_minutes', 0)
                alias = slot.get('subject_alias')

                # Sleep hour constraint: No study slots between 23:00 and 05:00
                if start_hour in (23, 0, 1, 2, 3, 4):
                    raise ValidationError(f"Study slot scheduled during sleep hours: {start_hour}:00")

                total_day_minutes += duration

                # Alias constraint: must be in known aliases if provided
                if alias is not None and valid_aliases and alias not in valid_aliases:
                    raise ValidationError(f"Unknown subject alias '{alias}' in slot")

            if total_day_minutes > 300:
                raise ValidationError(f"Daily planned study time exceeds 300 minutes: {total_day_minutes}m")

    return output_data


def deanonymize_coach_output(output_data: dict, kind: str, subject_mapping: dict) -> dict:
    """
    Replaces aliases (S1, S2) with real subject names in a safe, escaped manner.
    """
    if not subject_mapping or not isinstance(output_data, dict):
        return output_data

    # Helper to escape and cap real subject name
    def clean_subject_name(raw_name: str) -> str:
        return html.escape(str(raw_name)[:50])

    cleaned_mapping = {alias: clean_subject_name(name) for alias, name in subject_mapping.items()}

    def replace_aliases_in_text(text: str) -> str:
        if not isinstance(text, str):
            return text
        result = text
        for alias, real_name in cleaned_mapping.items():
            # Replace whole word alias e.g. "S1" with real name
            result = re.sub(rf'\b{alias}\b', real_name, result)
        return result

    # Clone data
    import copy
    result = copy.deepcopy(output_data)

    if kind == 'weekly_plan':
        result['headline'] = replace_aliases_in_text(result.get('headline', ''))
        result['summary'] = replace_aliases_in_text(result.get('summary', ''))
        result['strengths'] = [replace_aliases_in_text(s) for s in result.get('strengths', [])]
        result['focus_areas'] = [replace_aliases_in_text(f) for f in result.get('focus_areas', [])]

        for day in result.get('plan', []):
            for slot in day.get('slots', []):
                alias = slot.get('subject_alias')
                if alias and alias in cleaned_mapping:
                    slot['subject_name'] = cleaned_mapping[alias]
                else:
                    slot['subject_name'] = None
                slot['tip'] = replace_aliases_in_text(slot.get('tip', ''))

    elif kind == 'debrief':
        result['headline'] = replace_aliases_in_text(result.get('headline', ''))
        result['observations'] = [replace_aliases_in_text(o) for o in result.get('observations', [])]
        result['next_step'] = replace_aliases_in_text(result.get('next_step', ''))

    elif kind == 'ask':
        result['answer'] = replace_aliases_in_text(result.get('answer', ''))
        result['follow_up_suggestions'] = [replace_aliases_in_text(s) for s in result.get('follow_up_suggestions', [])]

    return result
