/**
 * FocusMate Companion - Domain Categories & Starter Packs
 * Maps registrable domains to category types: 'study' | 'mixed' | 'offtask' | 'neutral' | 'ignored'
 */

export const STARTER_STUDY_DOMAINS = new Set([
  'khanacademy.org',
  'coursera.org',
  'edx.org',
  'udemy.com',
  'wikipedia.org',
  'wikimedia.org',
  'arxiv.org',
  'jstor.org',
  'researchgate.net',
  '10minuteschool.com',
  'github.com',
  'gitlab.com',
  'stackoverflow.com',
  'stackexchange.com',
  'overleaf.com',
  'chatgpt.com',
  'claude.ai',
  'gemini.google.com',
  'docs.google.com',
  'sheets.google.com',
  'slides.google.com',
  'drive.google.com',
  'notion.so',
  'quizlet.com',
  'duolingo.com',
  'wolframalpha.com',
  'geogebra.org',
  'desmos.com',
  'w3schools.com',
  'developer.mozilla.org',
  'focusmate.ai',
]);

export const STARTER_MIXED_DOMAINS = new Set([
  'youtube.com',
  'reddit.com',
  'medium.com',
  'quora.com',
  'twitter.com',
  'x.com',
  'linkedin.com',
  'spotify.com',
  'soundlcoud.com',
  'substack.com',
]);

export const STARTER_OFFTASK_DOMAINS = new Set([
  'facebook.com',
  'instagram.com',
  'tiktok.com',
  'netflix.com',
  'twitch.tv',
  'pinterest.com',
  'discord.com',
  'hotstar.com',
  'primevideo.com',
  'hulu.com',
  'disneyplus.com',
  'steampowered.com',
  'steamcommunity.com',
  'roblox.com',
  'epicgames.com',
  '9gag.com',
  'buzzfeed.com',
  'tumblr.com',
  'snapchat.com',
  'threads.net',
]);

export const NEUTRAL_DOMAINS = new Set([
  'localhost',
  'neutral',
  'newtab',
  'about:blank',
]);

/**
 * Classifies a domain based on user overrides, session allowed domains, and starter packs.
 * @param {string} domain - eTLD+1 domain
 * @param {Object} options
 * @param {Set<string>|Array<string>} [options.sessionAllowed] - Temporarily allowed for current session
 * @param {Set<string>|Array<string>} [options.userIgnored] - Never track this site
 * @param {Object<string, string>} [options.userOverrides] - User custom classifications
 * @returns {'study' | 'mixed' | 'offtask' | 'neutral' | 'ignored'}
 */
export function classifyDomain(domain, options = {}) {
  if (!domain || domain === 'neutral' || NEUTRAL_DOMAINS.has(domain)) {
    return 'neutral';
  }

  const userIgnored = options.userIgnored ? new Set(options.userIgnored) : new Set();
  if (userIgnored.has(domain)) {
    return 'ignored';
  }

  const sessionAllowed = options.sessionAllowed ? new Set(options.sessionAllowed) : new Set();
  if (sessionAllowed.has(domain)) {
    return 'study';
  }

  const userOverrides = options.userOverrides || {};
  if (userOverrides[domain]) {
    return userOverrides[domain];
  }

  if (STARTER_STUDY_DOMAINS.has(domain)) {
    return 'study';
  }

  if (STARTER_MIXED_DOMAINS.has(domain)) {
    return 'mixed';
  }

  if (STARTER_OFFTASK_DOMAINS.has(domain)) {
    return 'offtask';
  }

  // Default unrecognized sites are neutral
  return 'neutral';
}
