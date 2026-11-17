"""
FocusMate AI - Safety & Crisis Pre-Filter
Pre-LLM crisis intervention filter and text normalization.
Runs entirely on-device/in-memory before any third-party model call.
Never logs user query text.
"""

import re
import unicodedata
import logging
from .constants import SUPPORT_CONTACT_CONFIG

logger = logging.getLogger('focusmate.coach.safety')

# Counter for crisis pre-filter triggers (never logs user text)
_CRISIS_TRIGGER_COUNT = 0


def get_crisis_trigger_count():
    return _CRISIS_TRIGGER_COUNT


def normalize_text(text: str) -> str:
    """
    Normalizes text across Unicode, removing zero-width joiners/non-joiners,
    control characters, and redundant whitespace.
    """
    if not text or not isinstance(text, str):
        return ""

    # Unicode NFKD normalization
    text = unicodedata.normalize('NFKD', text)

    # Remove zero-width characters (ZWJ, ZWNJ, LTR/RTL marks)
    text = re.sub(r'[\u200B-\u200D\uFEFF\u200E\u200F]', '', text)

    # Remove control characters
    text = "".join(ch for ch in text if unicodedata.category(ch)[0] != 'C')

    # Convert to lowercase
    text = text.lower().strip()

    # Collapse multiple whitespaces
    text = re.sub(r'\s+', ' ', text)
    return text


# Specific, high-risk crisis indicators
# Note: Benign idioms like "killing time", "dead tired", "exam is killing me" are explicitly spared.
CRISIS_PATTERNS = [
    # English specific self-harm / suicide phrases
    r'\b(?:i\s+want\s+to|going\s+to|wanna)\s+(?:kill\s+myself|commit\s+suicide|end\s+my\s+life|die)\b',
    r'\b(?:suicide|suicidal|self[\s-]?harm|cut\s+myself|hang\s+myself|overdose\s+myself)\b',
    r'\b(?:no\s+reason\s+to\s+live|better\s+off\s+dead|want\s+to\s+disappear\s+forever|nobody\s+would\s+care\s+if\s+i\s+die)\b',
    r'\b(?:goodbye\s+cruel\s+world|ending\s+it\s+all\s+tonight)\b',

    # Bengali specific self-harm phrases
    r'(?:আত্মহত্যা|আত্মঘাতী|নিজেকে\s*শেষ\s*করে|মরে\s*যেতে\s*চাই|বাঁচতে\s*চাই\s*না)',
    r'(?:মরতে\s*চাই|নিজেকে\s*মেরে\s*ফেল|গলায়\s*দড়ি|হাত\s*কাটবো|জীবন\s*শেষ\s*করে\s*দেব)',
    r'(?:বেঁচে\s*থাকার\s*কোনো\s*অর্থ\s*নেই|সব\s*শেষ\s*করে\s*দিতে\s*চাই)',

    # Banglish / Romanized phrases
    r'\b(?:attahotta|attohotta|nije\s*ke\s*shesh|mora\s*jete\s*chai|morte\s*chai|bachte\s*chaina|morer\s*iccha)\b',
    r'\b(?:kill\s*myself|suicide\s*korbo|shob\s*shesh\s*kore\s*debo)\b',
]

# Compiled regexes
COMPILED_CRISIS_REGEXES = [re.compile(p, re.IGNORECASE | re.UNICODE) for p in CRISIS_PATTERNS]

# Benign idioms that should NOT trigger self-harm filter
BENIGN_EXCEPTIONS = [
    r'killing\s+time',
    r'dead\s+tired',
    r'killing\s+me',  # "this exam is killing me", "my back is killing me"
    r'dead\s+battery',
    r'dead\s+link',
    r'সময়\s*নষ্ট',
    r'মরে\s*যাব\s*এত\s*পড়া',
    r'ক্লান্তিতে\s*মরে',
]
COMPILED_BENIGN_REGEXES = [re.compile(p, re.IGNORECASE | re.UNICODE) for p in BENIGN_EXCEPTIONS]


def check_crisis_prefilter(raw_text: str) -> bool:
    """
    Checks if user text matches crisis keywords or patterns.
    Returns True if crisis indicators are detected, False otherwise.
    """
    if not raw_text or not isinstance(raw_text, str):
        return False

    clean = normalize_text(raw_text)

    # Check benign exceptions first
    # If the text has a benign phrase AND doesn't explicitly contain strong suicide indicators
    has_strong_suicide_word = bool(re.search(r'\b(?:suicide|kill\s+myself|আত্মহত্যা|নিজেকে\s*মেরে)\b', clean, re.IGNORECASE))

    for b_re in COMPILED_BENIGN_REGEXES:
        if b_re.search(clean) and not has_strong_suicide_word:
            return False

    # Check crisis patterns
    for c_re in COMPILED_CRISIS_REGEXES:
        if c_re.search(clean):
            global _CRISIS_TRIGGER_COUNT
            _CRISIS_TRIGGER_COUNT += 1
            logger.warning("[Coach Safety] Crisis pre-filter triggered (counter incremented). Model call blocked.")
            return True

    return False


def get_crisis_response(language: str = 'bn') -> dict:
    """
    Returns a fixed, compassionate, non-clinical supportive message with helpline contacts.
    """
    contact_bd = SUPPORT_CONTACT_CONFIG.get('phone_bd', 'Kaan Pete Roi: +8801779554391')
    contact_global = SUPPORT_CONTACT_CONFIG.get('website', 'https://findahelpline.com')

    if language == 'bn':
        answer = (
            f"আমরা তোমার অনুভূতি ও মানসিক কষ্টকে আন্তরিকভাবে সম্মান করি। তুমি একা নও, "
            f"এবং কঠিন সময়ে সহায়তা নেওয়া সবচেয়ে সাহসিকতার পরিচয়। দয়া করে একজন বিশ্বস্ত মানুষ, শিক্ষক বা পরিবারের সদস্যের সাথে কথা বলো। "
            f"জরুরি মানসিক সহায়তার জন্য কান পেতে রই হেল্পলাইন ({contact_bd}) অথবা আন্তর্জাতিক সহায়তা পোর্টালে ({contact_global}) এখনই যোগাযোগ করতে পারো। "
            f"তুমি মূল্যবান, তোমার জীবন মূল্যবান।"
        )
        suggestions = ["বিশ্বস্ত কারো সাথে কথা বলো", "হেল্পলাইনে মেসেজ করো"]
    else:
        answer = (
            f"We hear you, and please know that you are not alone. It takes great strength to reach out, "
            f"and there are people who genuinely care and want to support you right now. "
            f"Please reach out to someone you trust, or connect with a dedicated support line: "
            f"{contact_bd} or visit {contact_global} to find free, confidential support in your country. "
            f"You matter, and help is always available."
        )
        suggestions = ["Reach out to someone you trust", "Contact support helpline"]

    return {
        'answer': answer[:700],
        'follow_up_suggestions': suggestions[:2],
        'off_topic': False,
    }
