// Shared publish-state helpers for the per-term / per-type result gating.
// A result row carries an optional JSONB column `publish_state` with keys
// like term1_midterm / term2_general (see jmis_result_publish_state.sql).
// An absent key (or a row from before the migration) falls back to the
// legacy whole-row `uploadResult` flag so existing published results keep
// working untouched. Pure and table-identity-free: mirrored verbatim into
// every build's student app.

export const termKeyFor = (termLabel) => {
  const t = (termLabel || "").toLowerCase();
  if (t.includes("1st")) return "term1";
  if (t.includes("2nd")) return "term2";
  return "term3";
};

// The publish_state key governing one result: "<termN>_<midterm|general>".
export const publishKeyFor = (termLabel, resultType) =>
  `${termKeyFor(termLabel)}_${resultType === "midterm" ? "midterm" : "general"}`;

export function isResultPublished(row, termLabel, resultType) {
  // The row's own publish_state key always wins once it has been set;
  // hasOwnProperty (not truthiness) so an explicit false = unpublished.
  const key = publishKeyFor(termLabel, resultType);
  const ps = row && row.publish_state;
  if (ps && typeof ps === "object" && Object.prototype.hasOwnProperty.call(ps, key)) {
    return ps[key] === true;
  }
  // No per-term decision yet: legacy "Finish & Publish Result" flag.
  return !!(row && row.uploadResult === true);
}
