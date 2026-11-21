import { describe, it, expect } from 'vitest';
import { extractDomain } from '../src/background/domain.js';

describe('Domain Extraction (eTLD+1)', () => {
  it('extracts standard two-part domains', () => {
    expect(extractDomain('https://en.wikipedia.org/wiki/Attention')).toBe('wikipedia.org');
    expect(extractDomain('http://subdomain.google.com/search?q=test')).toBe('google.com');
    expect(extractDomain('https://khanacademy.org')).toBe('khanacademy.org');
  });

  it('handles multi-part country suffixes', () => {
    expect(extractDomain('https://news.bbc.co.uk/sport')).toBe('bbc.co.uk');
    expect(extractDomain('http://dept.du.ac.bd/admission')).toBe('du.ac.bd');
    expect(extractDomain('https://en.prothomalo.com.bd/bangladesh')).toBe('prothomalo.com.bd');
    expect(extractDomain('https://portal.mygov.gov.in/home')).toBe('mygov.gov.in');
    expect(extractDomain('https://student.unsw.edu.au/grades')).toBe('unsw.edu.au');
  });

  it('handles ports and credentials cleanly', () => {
    expect(extractDomain('https://user:pass@app.service.co.uk:8080/dashboard?a=1#sec')).toBe('service.co.uk');
    expect(extractDomain('http://localhost:5173/app/live')).toBe('localhost');
  });

  it('handles IPs and local networks', () => {
    expect(extractDomain('http://127.0.0.1:8000/api/health/')).toBe('localhost');
    expect(extractDomain('http://192.168.1.50/')).toBe('localhost');
    expect(extractDomain('localhost')).toBe('localhost');
  });

  it('returns neutral for internal browser schemes and empty input', () => {
    expect(extractDomain('chrome://extensions/')).toBe('neutral');
    expect(extractDomain('edge://settings/')).toBe('neutral');
    expect(extractDomain('about:blank')).toBe('neutral');
    expect(extractDomain('')).toBe('neutral');
    expect(extractDomain(null)).toBe('neutral');
  });
});
