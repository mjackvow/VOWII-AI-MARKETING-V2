export const tools = [
  { id: 'landing', name: 'Landing Page Builder', group: 'Website & Local Presence', cost: 4, kind: 'html', output: 'A responsive landing page', brief: 'Offer, audience, call to action and sections' },
  { id: 'seo', name: 'SEO Content Assistant', group: 'Website & Local Presence', cost: 2, kind: 'text', output: 'Search intent, page copy and metadata', brief: 'Topic, target area and page to improve' },
  { id: 'google-business', name: 'Google Business Assistant', group: 'Website & Local Presence', cost: 2, kind: 'text', output: 'Profile copy, posts and responses to genuine reviews', brief: 'What to update, business category and review text' },
  { id: 'social', name: 'Social Post Generator', group: 'Content & Design', cost: 2, kind: 'text', output: 'Platform-ready captions, hooks and creative direction', brief: 'Platforms, goal, product and number of posts' },
  { id: 'photo', name: 'Product Photo Studio', group: 'Content & Design', cost: 8, kind: 'image', output: 'A product scene using your reference photo', brief: 'Scene, lighting, aspect ratio and details to preserve' },
  { id: 'video', name: 'Short Video Studio', group: 'Content & Design', cost: 4, kind: 'text', output: 'Script, storyboard and shot list', brief: 'Platform, length, product, speaker and call to action' },
  { id: 'poster', name: 'Poster Designer', group: 'Content & Design', cost: 8, kind: 'image', output: 'A downloadable poster concept', brief: 'Dimensions, promotion, exact text and visual direction' },
  { id: 'ads', name: 'Ad Spark Studio', group: 'Advertising & Campaigns', cost: 3, kind: 'text', output: 'Ad variations and a test plan', brief: 'Channel, offer, budget, audience and destination' },
  { id: 'offer', name: 'Offer Builder', group: 'Advertising & Campaigns', cost: 2, kind: 'text', output: 'Offer concepts and promotion copy', brief: 'Product, price, margins, objections and constraints' },
  { id: 'campaign', name: 'Campaign Builder', group: 'Advertising & Campaigns', cost: 5, kind: 'text', output: 'Coordinated campaign assets and calendar draft', brief: 'Objective, dates, channels, budget and assets' },
  { id: 'niche', name: 'Niche Scout', group: 'Research & Strategy', cost: 4, kind: 'research', output: 'Market opportunity assessment with sources', brief: 'Market, locations, segments and decision' },
  { id: 'competitor', name: 'Competitor Gap Finder', group: 'Research & Strategy', cost: 4, kind: 'research', output: 'Sourced comparison and competitive gaps', brief: 'Competitor names or sites, market and priorities' },
  { id: 'growth', name: 'Growth Strategy Planner', group: 'Research & Strategy', cost: 3, kind: 'text', output: 'Growth experiments and measurement plan', brief: 'Current funnel, resources, time frame and goal' },
  { id: 'agent', name: 'VOW Agent Builder', group: 'Leads & Automation', cost: 4, kind: 'text', output: 'Agent instructions, escalation rules and tests', brief: 'Channels, FAQ, scope and handoff rules' },
  { id: 'lead', name: 'Lead Reply Assistant', group: 'Leads & Automation', cost: 2, kind: 'text', output: 'Enquiry summary and a reply draft', brief: 'Anonymised enquiry, channel and next step' },
  { id: 'proposal', name: 'Proposal Builder', group: 'Leads & Automation', cost: 3, kind: 'text', output: 'Proposal with scope, milestones and assumptions', brief: 'Client goals, scope, budget and due date' },
  { id: 'analyst', name: 'Campaign Analyst', group: 'Reporting', cost: 3, kind: 'text', output: 'Campaign data analysis and recommended actions', brief: 'Actual metrics, comparison dates and goals' },
] as const;

export const billing = {
  freeCredits: 12,
  topup: { amountCents: 9900, credits: 40, name: '40 credit top-up' },
  premium: { amountCents: 29900, credits: 120, name: 'Growth Hub Premium' },
};
