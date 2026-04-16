import { VerificationEngine } from '../services/verification-engine.js';
import type { VerificationPlan } from './types.js';

const strictStepSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    action: {
      type: 'string',
      enum: ['goto', 'click', 'fill', 'press', 'assert_visible', 'assert_text', 'screenshot'],
    },
    selector: { type: 'string' },
    locatorAlternatives: { type: 'array', items: { type: 'string' } },
    value: { type: 'string' },
    expectedText: { type: 'string' },
    timeoutMs: { type: 'number', minimum: 100 },
    retries: { type: 'number', minimum: 0, maximum: 5 },
  },
  required: ['id', 'name', 'action'],
  additionalProperties: false,
} as const;

export const verifyUiChangeTool = {
  name: 'verify_ui_change',
  description:
    'Verifies a UI change by loading the app, interacting with modified elements, and confirming expected behavior. REQUIRED for all code-generation tasks that affect UI.',
  inputSchema: {
    type: 'object',
    properties: {
      targetUrl: { type: 'string', format: 'uri' },
      expectedChange: { type: 'string' },
      verificationSteps: {
        type: 'array',
        items: strictStepSchema,
        minItems: 1,
      },
      regressionChecks: {
        type: 'object',
        properties: {
          console: { type: 'boolean' },
          network: { type: 'boolean' },
          visual: { type: 'boolean' },
          accessibility: { type: 'boolean' },
        },
        required: ['console', 'network', 'visual', 'accessibility'],
        additionalProperties: false,
      },
      captureArtifacts: {
        type: 'object',
        properties: {
          screenshots: { type: 'boolean' },
          traces: { type: 'boolean' },
          logs: { type: 'boolean' },
        },
        required: ['screenshots', 'traces', 'logs'],
        additionalProperties: false,
      },
      outputDir: { type: 'string' },
    },
    required: ['targetUrl', 'expectedChange', 'verificationSteps'],
    additionalProperties: false,
  },
  async execute(input: VerificationPlan) {
    const engine = new VerificationEngine();
    const normalizedPlan: VerificationPlan = {
      ...input,
      regressionChecks: input.regressionChecks || {
        console: true,
        network: true,
        visual: true,
        accessibility: true,
      },
      captureArtifacts: input.captureArtifacts || {
        screenshots: true,
        traces: true,
        logs: true,
      },
    };
    return engine.executeVerification(normalizedPlan);
  },
};
