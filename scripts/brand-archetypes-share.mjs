/**
 * Pure URL hash and state helpers for public/brand-archetypes.html sharing.
 */

export const RESULT_HASH_RE = /^#result=(0[1-9]|1[0-2])-(0[1-9]|1[0-2])$/;
export const TYPE_HASH_RE = /^#type=(0[1-9]|1[0-2])$/;

/**
 * Returns true if `code` is a valid two-digit archetype code ("01".."12").
 */
export function isValidArchetypeCode(code) {
  return typeof code === "string" && /^(0[1-9]|1[0-2])$/.test(code);
}

/**
 * Builds a `#result=PP-SS` hash fragment for distinct primary and secondary codes.
 */
export function buildResultShareHash(primaryCode, secondaryCode) {
  if (!isValidArchetypeCode(primaryCode) || !isValidArchetypeCode(secondaryCode)) {
    throw new RangeError(`Archetype codes must be "01".."12", got ${primaryCode} and ${secondaryCode}`);
  }
  if (primaryCode === secondaryCode) {
    throw new RangeError(`Primary and secondary archetype codes must differ, got ${primaryCode}`);
  }
  return `#result=${primaryCode}-${secondaryCode}`;
}

/**
 * Builds the full share URL for a completed brand archetype result.
 */
export function buildResultShareUrl(origin, pathname, primaryCode, secondaryCode) {
  const baseOrigin = String(origin || "").replace(/\/+$/, "");
  const cleanPath = String(pathname || "");
  return `${baseOrigin}${cleanPath}${buildResultShareHash(primaryCode, secondaryCode)}`;
}

function extractHash(rawInput) {
  if (typeof rawInput !== "string") return "";
  if (/^https?:\/\//i.test(rawInput)) {
    try {
      return new URL(rawInput).hash;
    } catch {
      return "";
    }
  }
  return rawInput;
}

/**
 * Parses a brand-archetypes URL or hash fragment into result, atlas-only type, or none.
 * Never treats `#type=` or invalid/duplicate `#result=` hashes as a quiz result.
 */
export function parseBrandArchetypeHash(rawInput) {
  const hash = extractHash(rawInput);
  const resultMatch = hash.match(RESULT_HASH_RE);
  if (resultMatch && resultMatch[1] !== resultMatch[2]) {
    return {
      kind: "result",
      phase: "result",
      primary: resultMatch[1],
      secondary: resultMatch[2],
      primaryIndex: Number(resultMatch[1]) - 1,
      secondaryIndex: Number(resultMatch[2]) - 1,
      chosen: Number(resultMatch[1]) - 1,
    };
  }
  const typeMatch = hash.match(TYPE_HASH_RE);
  if (typeMatch) {
    return {
      kind: "type",
      phase: "intro",
      typeCode: typeMatch[1],
      chosen: Number(typeMatch[1]) - 1,
      primary: null,
      secondary: null,
    };
  }
  return {
    kind: "none",
    phase: "intro",
    chosen: null,
    primary: null,
    secondary: null,
  };
}

/**
 * Returns the clean state produced when retaking the assessment.
 */
export function clearBrandArchetypeResultState() {
  return {
    answers: Array(12).fill(-1),
    step: 0,
    phase: "quiz",
    finalResult: null,
    hash: "",
  };
}
