import type { Page } from '@playwright/test';

export type VerificationStepAction = 'goto' | 'click' | 'fill' | 'press' | 'assert_visible' | 'assert_text' | 'screenshot';

export interface VerificationStep {
  id: string;
  name: string;
  action: VerificationStepAction;
  selector?: string;
  locatorAlternatives?: string[];
  value?: string;
  expectedText?: string;
  timeoutMs?: number;
  retries?: number;
}

export interface RegressionChecksConfig {
  console: boolean;
  network: boolean;
  visual: boolean;
  accessibility: boolean;
}

export interface CaptureArtifactsConfig {
  screenshots: boolean;
  traces: boolean;
  logs: boolean;
}

export interface VerificationPlan {
  targetUrl: string;
  expectedChange: string;
  verificationSteps: VerificationStep[];
  regressionChecks: RegressionChecksConfig;
  captureArtifacts: CaptureArtifactsConfig;
  outputDir?: string;
}

export interface StepResult {
  stepId: string;
  stepName: string;
  passed: boolean;
  attempts: number;
  error?: string;
  resolvedSelector?: string;
  artifacts: string[];
}

export interface RegressionCheckResult {
  name: 'console' | 'network' | 'visual' | 'accessibility';
  passed: boolean;
  details: string;
  artifacts: string[];
}

export interface RootCauseHint {
  category: 'selector' | 'timing' | 'network' | 'assertion' | 'unknown';
  hint: string;
}

export interface AuditedCoverage {
  locatorFallbackCovered: boolean;
  verificationStepsCovered: boolean;
  regressionChecksCovered: boolean;
  failureDiagnosisCovered: boolean;
  scopeAdherenceCovered: boolean;
}

export interface VerificationResult {
  success: boolean;
  targetUrl: string;
  expectedChange: string;
  startedAt: string;
  finishedAt: string;
  stepResults: StepResult[];
  regressionResults: RegressionCheckResult[];
  artifacts: string[];
  rootCauseHints: RootCauseHint[];
  auditedCoverage: AuditedCoverage;
}

export interface LocatorResolver {
  resolveVisible(
    page: Page,
    selector?: string,
    fallbacks?: string[],
    timeoutMs?: number
  ): Promise<{ locator: ReturnType<Page['locator']>; selector: string }>;
}
