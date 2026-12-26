/**
 * A small, mutable reading of the `mlm/*` suites: a helper module, not a test
 * file, and not exported. `discrimination-mlm.test.ts` runs it unmutated (the
 * control) and then with one mistake at a time.
 *
 * `hashSession`, `scanSequence` and `stats` are not carried here. Their rows
 * guard drift between the packages; the RFC 4231 row stands on its own.
 */

export type Mutations = {
  // compensation
  zeroMultiplierFallsThrough?: boolean;
  objectTierTakesDefault?: boolean;
  inheritedTierFound?: boolean;
  skippedUplineUsesALevel?: boolean;
  compressionOffByDefault?: boolean;
  zeroRewardKeepsLevel?: boolean;
  paysNegative?: boolean;
  noOriginInVisited?: boolean;
  unilevelClimbsPlacement?: boolean;
  noSponsorFallback?: boolean;
  factorTimesMultiplierFirst?: boolean;
  emptyFactorsTakeDefault?: boolean;
  mathRound?: boolean;
  halfToEven?: boolean;
  floorPlusHalf?: boolean;
  matrixUnlimited?: boolean;
  // attribution
  unicodeLowerAndTrim?: boolean;
  encodeURIComponentOnly?: boolean;
  scopeCountsCharacters?: boolean;
  windowExclusive?: boolean;
  acceptsScanAfterSignup?: boolean;
  expiryInclusive?: boolean;
  noFallThrough?: boolean;
  directCycleOnly?: boolean;
  lastTouchKeepsStoreOrderOnTies?: boolean;
  // correction
  reasonUnicodeTrim?: boolean;
  reasonCountsCharacters?: boolean;
  truthyAuthorizes?: boolean;
  defaultAllows?: boolean;
  existenceBeforeAuthorization?: boolean;
  authorizationBeforeReason?: boolean;
  correctsUnsetSponsor?: boolean;
  auditsNoOp?: boolean;
  storesReasonUntrimmed?: boolean;
};

type Any = any; // rows are JSON

// --- compensation ----------------------------------------------------------

function loadPlan(data: Any, m: Mutations) {
  const tiers = new Map<string, { multiplier: number; label: string | null }>();
  for (const [key, v] of Object.entries<Any>(data.tiers ?? {})) {
    if (typeof v === "object") {
      if (v.multiplier === undefined && m.objectTierTakesDefault) continue;
      tiers.set(key, { multiplier: v.multiplier ?? 1, label: v.label ?? null });
    } else tiers.set(key, { multiplier: v, label: null });
  }
  let levelFactors: number[] = data.levelFactors ?? [1];
  if (m.emptyFactorsTakeDefault && levelFactors.length === 0) levelFactors = [1];
  return {
    metric: data.metric ?? "referral-bonus",
    levelFactors,
    tiers,
    compression: data.compression ?? !m.compressionOffByDefault,
    defaultTier: data.defaultTier ?? "default",
    tree: data.tree ?? "unilevel",
    width: data.width ?? 0,
  };
}

function distribute(input: Any, m: Mutations): unknown {
  const plan = loadPlan(input.plan, m);
  const find = (id: string) => input.members.find((x: Any) => x.id === id);
  const placement = plan.tree === "binary" || plan.tree === "matrix" || m.unilevelClimbsPlacement;
  const parent = (x: Any): string | null =>
    placement ? (x.placementId ?? (m.noSponsorFallback ? null : x.sponsorId)) : x.sponsorId;
  const multiplier = (tier: string): number => {
    if (m.inheritedTierFound && tier in {}) return NaN;
    const own = plan.tiers.get(tier)?.multiplier;
    const fallback = plan.tiers.get(plan.defaultTier)?.multiplier;
    return m.zeroMultiplierFallsThrough ? own || fallback || 1 : (own ?? fallback ?? 1);
  };

  const origin = find(input.originMemberId);
  if (!origin || input.baseAmount === 0 || (input.baseAmount < 0 && !m.paysNegative)) return [];
  const rewards: unknown[] = [];
  const visited = new Set<string>(m.noOriginInVisited ? [] : [origin.id]);
  let level = 0;
  let id = parent(origin);
  while (id !== null && level < plan.levelFactors.length && !visited.has(id)) {
    visited.add(id);
    const up = find(id);
    if (!up) break;
    if (up.active === false) {
      if (!plan.compression) break;
      if (m.skippedUplineUsesALevel) level++;
      id = parent(up);
      continue;
    }
    const levelFactor = plan.levelFactors[level]!;
    const tier = up.tier ?? "default";
    const tierMultiplier = multiplier(tier);
    const base = input.baseAmount;
    const amount = m.factorTimesMultiplierFirst ? base * (levelFactor * tierMultiplier) : base * levelFactor * tierMultiplier;
    const pays = m.paysNegative ? amount !== 0 : amount > 0;
    if (pays || !m.zeroRewardKeepsLevel) level++;
    if (pays) {
      rewards.push({
        originMemberId: origin.id,
        recipientMemberId: up.id,
        level,
        metric: plan.metric,
        baseAmount: base,
        tier,
        tierMultiplier,
        levelFactor,
        amount,
      });
    }
    id = parent(up);
  }
  return rewards;
}

function amountAsInt(x: number, m: Mutations): number {
  if (m.mathRound) return Math.round(x) + 0;
  const magnitude = Math.abs(x);
  if (m.floorPlusHalf) return Math.sign(x) * Math.floor(magnitude + 0.5) + 0;
  const whole = Math.floor(magnitude);
  const part = magnitude - whole;
  const up = m.halfToEven && part === 0.5 ? whole % 2 === 1 : part >= 0.5;
  return (x < 0 ? -1 : 1) * (whole + (up ? 1 : 0)) + 0;
}

function writePlan(input: Any, m: Mutations): unknown {
  const plan = loadPlan(input.plan, m);
  const frontlineCap =
    plan.tree === "binary" ? 2 : plan.tree === "matrix" ? plan.width || (m.matrixUnlimited ? 0 : 3) : 0;
  return { ...plan, tiers: Object.fromEntries(plan.tiers), frontlineCap };
}

export function compensation(fn: string, input: Any, m: Mutations = {}): unknown {
  if (fn === "distribute") return distribute(input, m);
  if (fn === "amountAsInt") return amountAsInt(input.amount, m);
  return writePlan(input, m);
}

// --- attribution -----------------------------------------------------------

const bytes = (s: string): number => new TextEncoder().encode(s).length;
const phpTrim = (s: string): string => s.replace(/^[ \t\n\r\0\x0B]+|[ \t\n\r\0\x0B]+$/g, "");

function normalizeCode(code: string, m: Mutations): unknown {
  const c = m.unicodeLowerAndTrim
    ? code.trim().toLowerCase()
    : phpTrim(code).replace(/[A-Z]/g, (x) => x.toLowerCase());
  return { code: /^[0-9a-hjkmnp-tv-z]{12,64}$/.test(c) ? c : null };
}

function scopeKey(scope: Any, m: Mutations): unknown {
  const refused = { refused: "scope" };
  const encode = (p: string) =>
    m.encodeURIComponentOnly
      ? encodeURIComponent(p)
      : encodeURIComponent(p).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  if (Array.isArray(scope) && (scope.length === 0 || scope.includes(""))) return refused;
  const key: string = Array.isArray(scope) ? scope.map(encode).join(":") : scope;
  return key === "" || (m.scopeCountsCharacters ? key.length : bytes(key)) > 191 ? refused : { key };
}

function decide(input: Any, m: Mutations): unknown {
  const signup = Date.parse(input.signupAt);
  const oldest = signup - input.policy.windowSeconds * 1000;
  const inWindow = input.candidates.filter((c: Any) => {
    const at = Date.parse(c.scannedAt);
    return (m.windowExclusive ? at > oldest : at >= oldest) && (m.acceptsScanAfterSignup || at <= signup);
  });
  const ordered = [...inWindow].sort((a: Any, b: Any) => Date.parse(a.scannedAt) - Date.parse(b.scannedAt));
  if (input.policy.model === "last_touch") {
    if (m.lastTouchKeepsStoreOrderOnTies) ordered.sort((a, b) => Date.parse(b.scannedAt) - Date.parse(a.scannedAt));
    else ordered.reverse();
  }

  const reject = (c: Any): string | null => {
    const expires = c.expiresAt === null ? Infinity : Date.parse(c.expiresAt);
    if (c.status !== "active" || (m.expiryInclusive ? signup > expires : signup >= expires)) return "code_inactive";
    if (c.codeMemberId === input.memberId) return "self_referral";
    const seen = new Set<string>();
    let up: string | undefined = input.sponsors[c.codeMemberId];
    while (up !== undefined && !seen.has(up)) {
      if (up === input.memberId) return "cycle";
      if (m.directCycleOnly) break;
      seen.add(up);
      up = input.sponsors[up];
    }
    return null;
  };

  let reason: string | null = null;
  for (const c of m.noFallThrough ? ordered.slice(0, 1) : ordered) {
    const why = reject(c);
    if (why === null) {
      return { attributed: true, sponsorMemberId: c.codeMemberId, code: c.code, scanId: c.scanId, reason: "attributed" };
    }
    reason ??= why;
  }
  return { attributed: false, sponsorMemberId: null, code: null, scanId: null, reason: reason ?? "no_scan" };
}

/** Which attribution functions the probe reads. */
export const ATTRIBUTION_FNS = ["scopeKey", "normalizeCode", "decide"];

export function attribution(fn: string, input: Any, m: Mutations = {}): unknown {
  if (fn === "scopeKey") return scopeKey(input.scope, m);
  if (fn === "normalizeCode") return normalizeCode(input.code, m);
  return decide(input, m);
}

// --- correction ------------------------------------------------------------

export function correction(input: Any, m: Mutations = {}): unknown {
  const sponsors: Record<string, string | null> = { ...input.members };
  const history: Any[] = [];
  const step = (s: Any): string => {
    const reason = m.reasonUnicodeTrim ? s.reason.trim() : phpTrim(s.reason);
    const checkReason = () =>
      reason === "" || (m.reasonCountsCharacters ? reason.length : bytes(reason)) > 1000 ? "refused:reason" : null;
    const checkActor = () => (phpTrim(s.actorId) === "" || bytes(s.actorId) > 191 ? "refused:actorId" : null);
    const authorize = () => {
      const mode = input.authorize;
      const ok =
        mode === "allow" || (mode === "truthy" && m.truthyAuthorizes) || (mode === "absent" && m.defaultAllows);
      return ok ? null : "CorrectionUnauthorized";
    };
    const exist = () => (s.memberId in sponsors && s.toSponsorId in sponsors ? null : "UnknownMember");
    const order = m.authorizationBeforeReason
      ? [authorize, checkReason, checkActor, exist]
      : m.existenceBeforeAuthorization
        ? [checkReason, checkActor, exist, authorize]
        : [checkReason, checkActor, authorize, exist];
    for (const check of order) {
      const refused = check();
      if (refused) return refused;
    }
    const from = sponsors[s.memberId] ?? null;
    if (from === null && !m.correctsUnsetSponsor) return "refused:memberId";
    if (from === s.toSponsorId && !m.auditsNoOp) return "refused:toSponsorId";
    if (s.memberId === s.toSponsorId) return "SelfReferral";
    for (let up: string | null = s.toSponsorId; up !== null; up = sponsors[up] ?? null) {
      if (up === s.memberId) return "SponsorCycle";
    }
    sponsors[s.memberId] = s.toSponsorId;
    history.push({
      memberId: s.memberId,
      fromSponsorId: from,
      toSponsorId: s.toSponsorId,
      reason: m.storesReasonUntrimmed ? s.reason : reason,
      actorId: s.actorId,
    });
    return "corrected";
  };
  const outcomes = input.steps.map(step);
  return { outcomes, sponsors, audit: Object.keys(input.members).flatMap((id) => history.filter((h) => h.memberId === id)) };
}
