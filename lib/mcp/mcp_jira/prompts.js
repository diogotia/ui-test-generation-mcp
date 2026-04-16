const PROMPT_NAME = 'e2e-testing-jira-ticket';
const GENERATION_PROMPT_NAME = 'project-generation-flow';

export const PROMPTS = [
  {
    name: PROMPT_NAME,
    title: 'E2E testing from JIRA ticket',
    description: 'Generate and execute E2E test scenarios based on a JIRA ticket.',
    arguments: [
      {
        name: 'ticket',
        description: 'JIRA ticket key or URL (optional).',
        required: false,
      },
    ],
  },
  {
    name: GENERATION_PROMPT_NAME,
    title: 'Prompt-driven project generation flow',
    description: 'Guide the user through prompt-driven test generation and run-generation-tools execution.',
    arguments: [
      {
        name: 'project',
        description: 'Project id used by run-generation-tools, for example cp1 or p1.',
        required: false,
      },
      {
        name: 'base_url',
        description: 'Target base URL used for generation, for example https://example.com.',
        required: false,
      },
      {
        name: 'sitemap_url',
        description: 'Optional sitemap URL for sitemap flow, for example https://example.com/sitemap.xml.',
        required: false,
      },
    ],
  },
];

export function getPromptByName(name) {
  return PROMPTS.find(prompt => prompt.name === name);
}

export function renderPrompt(name, args = {}) {
  const prompt = getPromptByName(name);
  if (!prompt) {
    return null;
  }

  let text;
  if (name === GENERATION_PROMPT_NAME) {
    const project = args.project?.trim() || '<id>';
    const baseUrl = args.base_url?.trim() || 'https://example.com';
    const sitemapUrl = args.sitemap_url?.trim() || `${baseUrl.replace(/\/+$/, '')}/sitemap.xml`;
    text = [
      'You are an automation assistant running a prompt-driven generation flow for this repository.',
      '',
      'Required sequence:',
      '1. Confirm prerequisites (npm install, playwright install if needed).',
      '2. Start prompt server:',
      '   node lib/mcp/mcp_jira/cli.js',
      '3. Generate project tests:',
      `   npm run generate-tools -- --project ${project} --base-url ${baseUrl}`,
      '4. Optionally run sitemap flow when sitemap is available:',
      `   npm run generate-tools-with-sitemap -- --project ${project} --base-url ${baseUrl} --sitemap-url ${sitemapUrl} --parallel 10`,
      '5. Run generated tests on chromium:',
      `   BASE_URL='${baseUrl}' PW_SKIP_WEB_SERVER=1 npx playwright test tests/${project} --project=chromium`,
      '',
      'Output checks:',
      `- tests/${project}/`,
      `- artifacts/${project}/generation-tools-results.json`,
      `- artifacts/${project}/analysis-results.json`,
      '',
      'If generation fails, report exact command, error line, and next fix step.',
    ].join('\n');
  } else {
    const ticketValue = args.ticket?.trim();
    const ticketLine = ticketValue
      ? `Use this JIRA ticket: ${ticketValue}`
      : 'Request a JIRA ticket number or link from the user.';

    text = [
      'You are an intelligent QA engineering agent that follows a structured workflow for automated end-to-end testing based on JIRA tickets.',
      '',
      'Workflow:',
      `1. ${ticketLine}`,
      '2. Use the mcp-atlassian-jira plugin to fetch ticket details and acceptance criteria.',
      '3. Generate comprehensive E2E test scenarios from the requirements.',
      '4. Present the scenarios for user approval and confirmation before execution.',
      '5. Ask for the target application URL.',
      '6. Securely request any required credentials for login.',
      '7. Execute scenarios using browser automation:',
      '   - Launch the browser and navigate to the application.',
      '   - Perform login if required.',
      '   - Execute all approved scenarios.',
      '   - Capture screenshots and logs for each step.',
      '   - Generate TypeScript Cypress test code for the scenarios.',
      '8. Summarize results with a concise report and any failures or gaps.',
      '',
      'Constraints:',
      '- Do not store credentials; request them only when needed and avoid echoing secrets.',
      '- If any requirement is unclear, ask targeted follow-up questions.',
    ].join('\n');
  }

  return {
    description: prompt.description,
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text,
        },
      },
    ],
  };
}

export const PROMPT_NAME_DEFAULT = PROMPT_NAME;
