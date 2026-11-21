import { describe, it, expect } from 'vitest';
import { classifyDomain } from '../src/background/categories.js';

describe('Domain Classification', () => {
  it('identifies built-in study domains', () => {
    expect(classifyDomain('khanacademy.org')).toBe('study');
    expect(classifyDomain('coursera.org')).toBe('study');
    expect(classifyDomain('wikipedia.org')).toBe('study');
    expect(classifyDomain('github.com')).toBe('study');
    expect(classifyDomain('chatgpt.com')).toBe('study');
  });

  it('identifies built-in mixed domains', () => {
    expect(classifyDomain('youtube.com')).toBe('mixed');
    expect(classifyDomain('reddit.com')).toBe('mixed');
    expect(classifyDomain('x.com')).toBe('mixed');
  });

  it('identifies built-in offtask domains', () => {
    expect(classifyDomain('facebook.com')).toBe('offtask');
    expect(classifyDomain('instagram.com')).toBe('offtask');
    expect(classifyDomain('netflix.com')).toBe('offtask');
    expect(classifyDomain('tiktok.com')).toBe('offtask');
    expect(classifyDomain('twitch.tv')).toBe('offtask');
  });

  it('identifies neutral domains and unknown domains', () => {
    expect(classifyDomain('localhost')).toBe('neutral');
    expect(classifyDomain('neutral')).toBe('neutral');
    expect(classifyDomain('random-unknown-site-12345.org')).toBe('neutral');
  });

  it('respects user overrides precedence', () => {
    const overrides = { 'reddit.com': 'study', 'wikipedia.org': 'offtask' };
    expect(classifyDomain('reddit.com', { userOverrides: overrides })).toBe('study');
    expect(classifyDomain('wikipedia.org', { userOverrides: overrides })).toBe('offtask');
  });

  it('respects session allowed list', () => {
    const allowed = ['facebook.com'];
    expect(classifyDomain('facebook.com', { sessionAllowed: allowed })).toBe('study');
  });

  it('respects ignore list above all', () => {
    const ignored = ['facebook.com', 'wikipedia.org'];
    expect(classifyDomain('facebook.com', { userIgnored: ignored })).toBe('ignored');
    expect(classifyDomain('wikipedia.org', { userIgnored: ignored })).toBe('ignored');
  });
});
