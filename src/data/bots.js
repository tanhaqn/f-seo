export const BOT_REGISTRY = [
  {
    userAgent: 'Googlebot',
    vendor: 'Google',
    category: 'search_index',
    executesJs: true,
    policy: 'allow',
    surfaces: 'Google Search, Discover, AI Overviews, AI Mode'
  },
  {
    userAgent: 'Bingbot',
    vendor: 'Microsoft',
    category: 'search_index',
    executesJs: true,
    policy: 'allow',
    surfaces: 'Bing Search, Microsoft Copilot'
  },
  {
    userAgent: 'Applebot',
    vendor: 'Apple',
    category: 'search_index',
    executesJs: true,
    policy: 'allow',
    surfaces: 'Siri, Spotlight, Safari'
  },
  {
    userAgent: 'OAI-SearchBot',
    vendor: 'OpenAI',
    category: 'ai_search',
    executesJs: false,
    policy: 'allow',
    surfaces: 'ChatGPT Search citations'
  },
  {
    userAgent: 'Claude-SearchBot',
    vendor: 'Anthropic',
    category: 'ai_search',
    executesJs: false,
    policy: 'allow',
    surfaces: 'Claude web search citations'
  },
  {
    userAgent: 'PerplexityBot',
    vendor: 'Perplexity',
    category: 'ai_search',
    executesJs: false,
    policy: 'allow',
    surfaces: 'Perplexity answer citations'
  },
  {
    userAgent: 'ChatGPT-User',
    vendor: 'OpenAI',
    category: 'ai_fetcher',
    executesJs: false,
    policy: 'allow',
    surfaces: 'User-initiated URL browsing in ChatGPT'
  },
  {
    userAgent: 'Perplexity-User',
    vendor: 'Perplexity',
    category: 'ai_fetcher',
    executesJs: false,
    policy: 'allow',
    surfaces: 'User-initiated URL fetch in Perplexity'
  },
  {
    userAgent: 'Claude-User',
    vendor: 'Anthropic',
    category: 'ai_fetcher',
    executesJs: false,
    policy: 'allow',
    surfaces: 'User-initiated URL fetch in Claude'
  },
  {
    userAgent: 'GPTBot',
    vendor: 'OpenAI',
    category: 'ai_training',
    executesJs: false,
    policy: 'optional',
    surfaces: 'Foundation model training'
  },
  {
    userAgent: 'ClaudeBot',
    vendor: 'Anthropic',
    category: 'ai_training',
    executesJs: false,
    policy: 'optional',
    surfaces: 'Foundation model training'
  },
  {
    userAgent: 'Google-Extended',
    vendor: 'Google',
    category: 'ai_training',
    executesJs: false,
    policy: 'optional',
    surfaces: 'Gemini / Vertex training control token'
  },
  {
    userAgent: 'Applebot-Extended',
    vendor: 'Apple',
    category: 'ai_training',
    executesJs: false,
    policy: 'optional',
    surfaces: 'Apple Intelligence training control token'
  },
  {
    userAgent: 'CCBot',
    vendor: 'Common Crawl',
    category: 'ai_training',
    executesJs: false,
    policy: 'optional',
    surfaces: 'Open web corpus'
  }
];

export const SEARCH_AND_CITATION_BOTS = [
  'Googlebot',
  'Bingbot',
  'OAI-SearchBot',
  'Claude-SearchBot',
  'PerplexityBot'
];

export const DEPRECATED_SERP_SCHEMAS = {
  HowTo: 'Google removed HowTo rich results globally in September 2023.',
  FAQPage: 'Google retired FAQ rich results across all sites in May 2026; semantic Q&A copy still aids passage retrieval, but accordion SERP display is gone.',
  SpecialAnnouncement: 'Retired from Google Search rich results.',
  CourseInfo: 'Retired from Google Search rich result features.',
  ClaimReview: 'Retired from Google Search rich result display.',
  EstimatedSalary: 'Retired from Google Search rich result display.',
  LearningVideo: 'Retired standalone rich result; prefer standard VideoObject.',
  VehicleListing: 'Retired standalone structured data feature.',
  PracticeProblem: 'Retired from Google Search rich result display.'
};
