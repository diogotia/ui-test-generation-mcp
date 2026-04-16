import { verifyUiChangeTool } from './tools/verify-ui-change.js';
import type { VerificationPlan } from './tools/types.js';

export async function runVerifyUiChange(plan: VerificationPlan) {
  return verifyUiChangeTool.execute(plan);
}

export const toolRegistry = {
  [verifyUiChangeTool.name]: verifyUiChangeTool,
};
