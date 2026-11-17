"""
FocusMate AI - Coach JSON Schemas
Strict schemas with exact character limits, enum checks, and structural constraints.
"""

WEEKLY_PLAN_SCHEMA = {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "required": [
        "headline",
        "summary",
        "strengths",
        "focus_areas",
        "plan",
        "pomodoro_suggestion",
        "rest_tip",
        "encouragement",
    ],
    "additionalProperties": False,
    "properties": {
        "headline": {
            "type": "string",
            "maxLength": 90,
        },
        "summary": {
            "type": "string",
            "maxLength": 400,
        },
        "strengths": {
            "type": "array",
            "maxItems": 3,
            "items": {"type": "string", "maxLength": 140},
        },
        "focus_areas": {
            "type": "array",
            "maxItems": 3,
            "items": {"type": "string", "maxLength": 140},
        },
        "plan": {
            "type": "array",
            "minItems": 7,
            "maxItems": 7,
            "items": {
                "type": "object",
                "required": ["day_index", "slots"],
                "additionalProperties": False,
                "properties": {
                    "day_index": {
                        "type": "integer",
                        "minimum": 0,
                        "maximum": 6,
                    },
                    "slots": {
                        "type": "array",
                        "maxItems": 3,
                        "items": {
                            "type": "object",
                            "required": ["start_hour", "duration_minutes", "intent", "tip"],
                            "additionalProperties": False,
                            "properties": {
                                "start_hour": {
                                    "type": "integer",
                                    "minimum": 0,
                                    "maximum": 23,
                                },
                                "duration_minutes": {
                                    "type": "integer",
                                    "minimum": 15,
                                    "maximum": 120,
                                },
                                "subject_alias": {
                                    "type": ["string", "null"],
                                },
                                "intent": {
                                    "type": "string",
                                    "enum": ["deep_work", "review", "light", "rest"],
                                },
                                "tip": {
                                    "type": "string",
                                    "maxLength": 100,
                                },
                            },
                        },
                    },
                },
            },
        },
        "pomodoro_suggestion": {
            "type": "object",
            "required": ["focus_minutes", "break_minutes"],
            "additionalProperties": False,
            "properties": {
                "focus_minutes": {
                    "type": "integer",
                    "minimum": 15,
                    "maximum": 60,
                },
                "break_minutes": {
                    "type": "integer",
                    "minimum": 3,
                    "maximum": 15,
                },
            },
        },
        "rest_tip": {
            "type": "string",
            "maxLength": 140,
        },
        "encouragement": {
            "type": "string",
            "maxLength": 140,
        },
    },
}

DEBRIEF_SCHEMA = {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "required": ["headline", "observations", "next_step", "mood"],
    "additionalProperties": False,
    "properties": {
        "headline": {
            "type": "string",
            "maxLength": 80,
        },
        "observations": {
            "type": "array",
            "maxItems": 3,
            "items": {"type": "string", "maxLength": 140},
        },
        "next_step": {
            "type": "string",
            "maxLength": 140,
        },
        "mood": {
            "type": "string",
            "enum": ["great", "good", "ok", "tired"],
        },
    },
}

ASK_SCHEMA = {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "required": ["answer", "follow_up_suggestions", "off_topic"],
    "additionalProperties": False,
    "properties": {
        "answer": {
            "type": "string",
            "maxLength": 700,
        },
        "follow_up_suggestions": {
            "type": "array",
            "maxItems": 2,
            "items": {"type": "string", "maxLength": 80},
        },
        "off_topic": {
            "type": "boolean",
        },
    },
}

KIND_SCHEMAS = {
    'weekly_plan': WEEKLY_PLAN_SCHEMA,
    'debrief': DEBRIEF_SCHEMA,
    'ask': ASK_SCHEMA,
}
