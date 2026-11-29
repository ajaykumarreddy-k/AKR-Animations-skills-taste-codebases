export const DEFAULT_CONFIG = {
  brandName: 'Lumail',
  domain: 'lumail.io',
  logoLetter: 'L',
  accentColor: '#F2381A',
  bpm: 120,

  // Scene 1: Hook
  hookIntro: "Let's talk",
  hookAccent: 'email.',
  hookHero: 'Email',

  // Scene 2: Stagnation
  s2Caption: "Email marketing tools haven't really changed since",
  s2FromYear: 2026,
  s2ToYear: 2014,

  // Scene 3: Old Wizard UI
  s3Title: 'Import contacts',
  s3StepLabel: 'Step 3 of 7',
  s3Step1: 'Upload your CSV',
  s3Step2: 'Map 14 columns',
  s3Step3: 'Confirm opt-ins',
  s3Step4: 'Wait for review',
  s3Caption: 'Same CSV import. Same 7-step wizard.',
  s3CaptionAccent: 'Since 2014.',

  // Scene 4: Dot Matrix
  s4Line1: 'Thousands of contacts on your list.',
  s4Line2Accent: '80%',
  s4Line2Rest: 'of them never open an email.',
  s4Line3Prefix: 'You still pay for',
  s4Line3Accent: 'every single one.',

  // Scene 5: Rising Bill
  s5Left1: 'Calculating your bill...',
  s5Left2: 'Your list grew. So did the bill.',
  s5Prices: '49, 89, 149, 228, 328, 612',

  // Scene 6: Disconnected
  s6Caption1: 'Your team ships with AI agents now.',
  s6Cmd: 'send the launch email to my hot leads',
  s6OldTool: 'Email tool v6.2',
  s6Caption2: "And your email tool can't",
  s6Caption2Accent: 'even talk to them.',
  s6ErrTitle: 'Error: no API access.',
  s6ErrSub: 'No MCP. No CLI. No agent support.',

  // Scene 7: Pivot
  s7Word1: 'well..',
  s7Word2: 'now',
  s7Word3: 'it can.',

  // Scene 8: Brand Reveal
  s8Tagline: 'Email marketing your AI agent can',
  s8TaglineAccent: 'actually run.',

  // Scene 9: Hub & Spoke
  s9Title: 'Plug in the agent you',
  s9TitleAccent: 'already use.',
  s9Nodes: ['Claude Code', 'Codex', 'ChatGPT', 'Cursor'],
  s9ToolsCount: 126,
  s9ToolsSuffix: 'tools · MCP · API · CLI',

  // Scene 10: Live Execution
  s10Cmd: 'who clicked pricing but never bought?',
  s10Log1Cmd: 'query_subscribers',
  s10Log1Arg: '(clicked: "/pricing")',
  s10Log1Res: '312 subscribers',
  s10Log2Cmd: 'bulk_add_tags',
  s10Log2Arg: '(tags: ["hot-lead"])',
  s10Log2Res: '312 tagged',
  s10Log3Cmd: 'add_subscriber_to_workflow',
  s10Log3Arg: '(workflow: "Objections")',
  s10Log3Res: '312 enrolled',
  s10DoneText: 'Done. The first email goes out in 2 hours.',
  s10TopPill1: '312 found',
  s10TopPill2: 'hot-lead',
  s10WorkflowPill: 'Workflow: Objections',

  // Scene 11: Pricing
  s11Line1: 'Pay for emails you send.',
  s11Line2: 'Never for contacts you store.',
  s11Card1Label: 'Contacts stored',
  s11Card1Value: 250000,
  s11Card2Label: 'List-size fee',
  s11Card2Value: '$0',
  s11Sub: '3,000 emails/month free. Then from $20 for 40K.',

  // Scene 12: End Card
  s12Cta: 'Start free at lumail.io',
  s12Sub: '3,000 emails/month free · no card',
};

export function buildConfigFromSite(site) {
  const brand = site.brandName || 'Brand';
  const domain = site.domain || 'example.com';
  const letter = (brand.replace(/[^a-zA-Z0-9]/g, '')[0] || 'B').toUpperCase();
  const topic = site.topicWord || 'software';
  const topicCap = topic.charAt(0).toUpperCase() + topic.slice(1);
  const tagline = site.tagline || `${brand} built for modern teams.`;

  return {
    ...DEFAULT_CONFIG,
    brandName: brand,
    domain,
    logoLetter: letter,
    accentColor: site.accentColor || '#F2381A',

    hookIntro: "Let's talk",
    hookAccent: `${topic.toLowerCase()}.`,
    hookHero: topicCap,

    s2Caption: `Legacy ${topic.toLowerCase()} tools haven't really changed since`,
    s3Title: site.stepTitle || `Setup ${topic.toLowerCase()}`,
    s3Caption: 'Same manual setup. Same slow workflow.',
    s3CaptionAccent: 'Since 2014.',

    s4Line1: site.statLine || `Teams waste hours every week on ${topic.toLowerCase()}.`,
    s4Line2Accent: '80%',
    s4Line2Rest: 'of busywork never moves the needle.',
    s4Line3Prefix: 'You still pay for',
    s4Line3Accent: 'every single seat.',

    s6Caption1: 'Your team ships faster now.',
    s6Cmd: `run ${brand.toLowerCase().replace(/\s+/g, '-')} workflow for launch`,
    s6OldTool: `Legacy ${topic.toLowerCase()} v6.2`,
    s6Caption2: `And legacy ${topic.toLowerCase()} can't`,
    s6Caption2Accent: 'keep up.',

    s8Tagline: tagline.length > 48 ? `${brand} —` : tagline.replace(/\.$/, ''),
    s8TaglineAccent: tagline.length > 48 ? 'built for speed.' : '',

    s9Title: 'Plug into the stack you',
    s9TitleAccent: 'already use.',
    s9ToolsSuffix: 'integrations · API · CLI',

    s10Cmd: `launch ${brand.toLowerCase()} for active users`,
    s10Log1Cmd: `${brand.toLowerCase().replace(/[^a-z0-9]/g, '_')}.query`,
    s10Log1Arg: '(status: "active")',
    s10Log1Res: '312 matched',
    s10Log2Cmd: 'apply_action',
    s10Log2Arg: '(mode: "instant")',
    s10Log2Res: '312 updated',
    s10Log3Cmd: 'trigger_workflow',
    s10Log3Arg: '(flow: "Launch")',
    s10Log3Res: '312 live',
    s10DoneText: `Done with ${brand}. Ready in seconds.`,
    s10WorkflowPill: `${brand}: Live`,

    s11Line1: site.valueLine1 || `Ship faster with ${brand}.`,
    s11Line2: site.valueLine2 || 'Zero bloat. Zero friction.',
    s11Card1Label: 'Active items',
    s11Card1Value: 250000,
    s11Card2Label: 'Setup fee',
    s11Card2Value: '$0',
    s11Sub: site.pricingSub || `Get started free at ${domain}.`,

    s12Cta: `Start free at ${domain}`,
    s12Sub: site.ctaSub || `${brand} · Ready in minutes`,
  };
}
