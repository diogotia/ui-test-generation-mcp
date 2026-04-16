/**
 * Generic defaults for local runs and documentation examples.
 * Always override with BASE_URL / --base-url and real credentials via env for non-local targets.
 */

export const DEFAULT_BASE_URL = 'http://localhost:3000/';
export const DEFAULT_YEARS = [2022, 2023, 2024];
/** Placeholder ticket key for CLI help and samples */
export const DEFAULT_TICKET = 'PROJ-123';
/** Comma-separated scope / area IDs appended to scenario URLs */
export const DEFAULT_SCOPE_IDS = '1001,1002,1003';
/** Query parameter name for {@link DEFAULT_SCOPE_IDS}. Override with `SCOPE_IDS_QUERY_PARAM`. */
export const SCOPE_IDS_QUERY_PARAM = process.env.SCOPE_IDS_QUERY_PARAM || 'scope';
