import { launchMcpServer } from '../src/server';
import { VerificationPlan } from '../src/tools/types';

async function main() {
  const server = await launchMcpServer({ port: 3001 });

  const plan: VerificationPlan = {
    targetUrl: 'http://localhost:3000/checkout',
    expectedChange: 'Submit button shows loading state when clicked',
    verificationSteps: [
      {
        action: 'navigate',
        locator: { ref: '/checkout', strategy: { prefer: ['css'] } },
        timeoutMs: 5000,
      },
      {
        action: 'click',
        locator: { ref: 'submit-btn', strategy: { prefer: ['testId'] } },
        timeoutMs: 2000,
      },
      {
        action: 'assert_visible',
        locator: { ref: 'spinner', strategy: { prefer: ['testId'] } },
        expected: 'Spinner appears',
        timeoutMs: 2000,
      },
    ],
    regressionChecks: [{ type: 'console_error', scope: 'page' }],
    captureArtifacts: { screenshot: true, consoleLog: true },
  };

  const result = await server.getVerificationEngine().executeVerification(plan);

  console.log('Verification Result:', JSON.stringify(result, null, 2));

  await server.close();
}

main().catch(console.error);