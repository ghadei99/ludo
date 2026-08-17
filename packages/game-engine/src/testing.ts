/**
 * Test-only. Not part of the production package export (".").
 * Production dice must go through applyAuthoritativeRoll().
 */
export { applyGeneratedRoll as commitRollForTests } from "./state/play.js";
