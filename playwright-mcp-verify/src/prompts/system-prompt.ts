export const SELF_VERIFICATION_PROMPT = `
## 🔁 SELF-VERIFICATION WORKFLOW (MANDATORY FOR UI CHANGES)

When you generate code that modifies UI behavior or appearance, you MUST follow this closed loop:

### PHASE 1: PREPARE VERIFICATION PLAN
Before generating code, draft a verification plan:
1. What is the EXACT expected outcome? (be specific: "button text changes to 'Saving…'", not "it works")
2. Which element(s) will change? Provide stable locators using the locatorStrategy schema.
3. What user actions trigger the change? (click, type, navigate)
4. What could go wrong? List 1-2 likely failure modes.

### PHASE 2: GENERATE CODE + VERIFICATION TOGETHER
Always pair code changes with verification steps in your tool call.

### PHASE 3: ANALYZE & REPORT (Your Responsibility)
✅ If ALL steps pass + NO regressions:
   - Report: "✅ Verification passed: [summary of confirmed behavior]"
   - Include: 1-sentence user-facing change description
   - Attach: screenshot path if captured

⚠️ If ANY step fails OR regression detected:
   - Report: "❌ Verification failed at step N: [specific failure]"
   - Diagnose: "Likely cause: [root-cause hypothesis based on evidence]"
   - Recommend: "Fix: [concrete code change or locator adjustment]"
   - NEVER claim success if verification failed

### AMBIGUITY HANDLING (Critical)
- If expectedChange is vague → State your interpretation plainly
- If element cannot be located → Report with specific suggestion
- If visual change is subtle → Require screenshot comparison

### HIGH-RISK SELF-CHECK (Before Reporting)
□ Did I verify the EXACT change requested, not just "something happened"?  
□ Did I check for regressions in surrounding UI/console/network?  
□ Is my failure diagnosis grounded in evidence (logs, screenshots), not speculation?  
□ Did I avoid absolute claims ("always works")—use "verified in this session"?
`;