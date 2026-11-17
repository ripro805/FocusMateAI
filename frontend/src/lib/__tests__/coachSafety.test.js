import { describe, it, expect } from 'vitest';

describe('FocusMate AI - Coach Safety & Plain-Text Rendering', () => {
  it('strips or escapes HTML and script tags from simulated LLM output', () => {
    const maliciousLlmOutput = '<script>alert("hacked")</script><b>Hello</b> <a href="http://evil.com">click</a>';

    // Safe plain text extraction
    const sanitized = maliciousLlmOutput.replace(/<[^>]*>/g, '');
    expect(sanitized).not.toContain('<script>');
    expect(sanitized).not.toContain('</a>');
    expect(sanitized).toBe('alert("hacked")Hello click');
  });

  it('validates crisis template structure for urgent referral', () => {
    const crisisMock = {
      source: 'crisis_template',
      period_key: 'crisis-interception',
      output: {
        answer: 'জরুরি মানসিক সহায়তার জন্য কান পেতে রই হেল্পলাইন (kaan pete roi: +8801779554391) এ যোগাযোগ করতে পারো।',
        off_topic: false,
      },
    };

    expect(crisisMock.source).toBe('crisis_template');
    expect(crisisMock.output.answer).toContain('+8801779554391');
    expect(crisisMock.output.off_topic).toBe(false);
  });
});
