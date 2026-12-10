const REPO = "gar7y-tech/gar7y-tech";
const BRANCH = "main";
const RAW = "https://raw.githubusercontent.com/" + REPO + "/" + BRANCH + "/";
const REQUIRED = [
  "README.md","assets/command-center.svg","docs/ahmed-elgarhy.html",
  "docs/profile-terminal.js","docs/profile-terminal.css",
  "scripts/validate-profile.mjs","scripts/security/founder_phone_gate.py",
  "docs/data/registry.json","docs/data/topology.json",
  "scripts/health-contracts.mjs","scripts/health-contracts.test.mjs",
  "scripts/validate-observer-paths.test.mjs",
  "cloudflare/profile-quality-gate/dashboard.html",
  "cloudflare/profile-quality-gate/dashboard.css",
  "cloudflare/profile-quality-gate/dashboard.js",
  "cloudflare/profile-quality-gate/worker.js",
  "cloudflare/profile-quality-gate/wrangler.toml"
];
const RETIRED = [
  ".github/workflows/founder-phone-gate.yml",
  ".github/workflows/profile-integrity.yml",
  ".github/workflows/mission-control-observer.yml",
  ".github/workflows/snake-run.yml",
  ".github/workflows/profile-metrics.yml"
];
const LIVE_SYSTEMS = [
  { id: "corporate", name: "GARHY TECH", url: "https://garhy.tech/", kind: "corporate" },
  { id: "controlCenter", name: "GARHY Control Center", url: "https://app.garhy.tech/readyz", healthUrl: "https://app.garhy.tech/healthz", kind: "ready", service: "garhy-control-center" },
  { id: "identity", name: "GARHY ID", url: "https://id.garhy.tech/readyz", healthUrl: "https://id.garhy.tech/healthz", kind: "identity", service: "garhy-id" },
  { id: "api", name: "GARHY API", url: "https://api.garhy.tech/readyz", healthUrl: "https://api.garhy.tech/healthz", kind: "ready", service: "garhy-api" },
  { id: "hana", name: "GARHY AI / HANA", url: "https://hana.garhy.ai/api/health", kind: "hana" },
  { id: "bybit", name: "GT CRYPTO", url: "https://markets.garhy.ai/api/bybit?action=health", kind: "crypto" }
];
const HISTORY_TTL = 3888000;
const HISTORY_LIMIT = 24;

function secureHeaders(extra) {
  return {
    "cache-control": "no-store, max-age=0",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "strict-origin-when-cross-origin",
    "permissions-policy": "camera=(), microphone=(), geolocation=()",
    ...extra
  };
}
function json(data, status) {
  return new Response(JSON.stringify(data, null, 2), {
    status: status || 200,
    headers: secureHeaders({
      "content-type": "application/json; charset=utf-8",
      "content-security-policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
    })
  });
}
function addCheck(id, group, label, ok, detail) {
  return { id: id, group: group, label: label, ok: Boolean(ok), detail: String(detail || "") };
}
async function fetchRaw(path, timeout) {
  const r = await fetch(RAW + path, {
    method: "GET", redirect: "manual", cache: "no-store",
    headers: { "user-agent": "GARHY-Control-Center/2.0" },
    signal: AbortSignal.timeout(timeout || 8000)
  });
  return { ok: r.status === 200, status: r.status, text: await r.text() };
}
async function fetchExternal(url) {
  const r = await fetch(url, {
    method: "GET", redirect: "manual", cache: "no-store",
    headers: { "user-agent": "GARHY-Control-Center/2.0" },
    signal: AbortSignal.timeout(8000)
  });
  return { ok: r.status === 200, status: r.status, text: await r.text() };
}
async function probeLiveness(url, expectedService) {
  if (!url) return null;
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      headers: { "accept": "application/json", "user-agent": "GARHY-Control-Center/2.1" },
      signal: AbortSignal.timeout(3500)
    });
    const text = await response.text();
    const parsed = parseJSON(text);
    const body = parsed.ok && parsed.value && typeof parsed.value === "object" ? parsed.value : null;
    return {
      url,
      status: response.status,
      ok: response.status === 200 && body?.status === "ok" && body?.service === expectedService,
      service: typeof body?.service === "string" ? body.service : null,
      state: typeof body?.status === "string" ? body.status : null
    };
  } catch (_) {
    return { url, status: 0, ok: false, service: null, state: null };
  }
}
function safeLocation(response) {
  const value = response.headers.get("location");
  if (!value) return null;
  try {
    const url = new URL(value);
    return { host: url.host, path: url.pathname };
  } catch (_) {
    return { host: null, path: "unparseable_redirect" };
  }
}
function safeBodyDetails(kind, text) {
  const parsed = parseJSON(text);
  if (!parsed.ok || !parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return null;
  const body = parsed.value;
  if (kind === "identity") return {
    service: typeof body.service === "string" ? body.service : null,
    state: typeof body.status === "string" ? body.status : null,
    discoveryAvailable: typeof body.discoveryAvailable === "boolean" ? body.discoveryAvailable : null,
    issuerMatches: typeof body.issuerMatches === "boolean" ? body.issuerMatches : null,
    asymmetricVerificationKeys: Number.isSafeInteger(body.asymmetricVerificationKeys) ? body.asymmetricVerificationKeys : null,
    providerDiagnostics: body.providerDiagnostics && typeof body.providerDiagnostics === "object" ? body.providerDiagnostics : null
  };
  if (kind === "ready") return {
    service: typeof body.service === "string" ? body.service : null,
    state: typeof body.status === "string" ? body.status : null,
    jwksDiagnostics: body.jwksDiagnostics && typeof body.jwksDiagnostics === "object" ? body.jwksDiagnostics : null,
    dependencies: body.dependencies && typeof body.dependencies === "object" ? body.dependencies : null
  };
  if (kind === "hana") return {
    service: typeof body.service === "string" ? body.service : null,
    ok: typeof body.ok === "boolean" ? body.ok : null,
    error: typeof body.error === "string" ? body.error.slice(0, 80) : null
  };
  if (kind === "crypto") return {
    service: typeof body.service === "string" ? body.service : null,
    ok: typeof body.ok === "boolean" ? body.ok : null,
    controlReady: typeof body.controlReady === "boolean" ? body.controlReady : null,
    bybitConfigured: typeof body.bybitConfigured === "boolean" ? body.bybitConfigured : null,
    sessionStoreReady: typeof body.sessionStoreReady === "boolean" ? body.sessionStoreReady : null,
    liveConnectivity: typeof body.liveConnectivity === "string" ? body.liveConnectivity : null,
    accountFrozen: typeof body.accountFrozen === "boolean" ? body.accountFrozen : null
  };
  return { service: typeof body.service === "string" ? body.service : null };
}
async function probeLiveSystem(contract) {
  const start = Date.now();
  try {
    const response = await fetch(contract.url, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      headers: {
        "accept": contract.kind === "corporate" ? "text/html" : "application/json",
        "user-agent": "GARHY-Control-Center/2.2"
      },
      signal: AbortSignal.timeout(4500)
    });
    const text = await response.text();
    let ready = false;
    let reason = "HTTP " + response.status;
    let diagnostics = null;
    let liveness = null;
    const location = safeLocation(response);
    if (response.status === 200 && contract.kind === "corporate") {
      const links = [...text.matchAll(/<link\b[^>]*>/gi)].map(match => match[0]);
      const canonical = links.some(tag =>
        /\brel\s*=\s*["']canonical["']/i.test(tag) &&
        /\bhref\s*=\s*["']https:\/\/garhy\.tech\/["']/i.test(tag)
      );
      const title = /<title>[^<]*GARHY TECH/i.test(text);
      ready = canonical && title;
      reason = ready ? "HTTP 200 · title and canonical URL verified" : "HTTP 200 · corporate identity contract mismatch";
    } else if (response.status === 200) {
      const body = parseJSON(text);
      const value = body.ok ? body.value : null;
      if (contract.kind === "hana") ready = Boolean(value && value.ok === true);
      else if (contract.kind === "crypto") ready = Boolean(value && value.controlReady === true && value.bybitConfigured === true && value.sessionStoreReady === true);
      else if (contract.kind === "identity") ready = Boolean(value && value.status === "ready" && value.service === contract.service && value.issuer === "https://uogjtebmwlholssfejnm.supabase.co/auth/v1" && value.issuerMatches === true && Number.isSafeInteger(value.asymmetricVerificationKeys) && value.asymmetricVerificationKeys > 0);
      else if (contract.kind === "ready") ready = Boolean(value && value.status === "ready" && value.service === contract.service);
      diagnostics = safeBodyDetails(contract.kind, text);
      reason = ready ? "HTTP 200 · service-specific readiness contract passed" : "HTTP 200 · response did not satisfy readiness contract";
    } else {
      diagnostics = safeBodyDetails(contract.kind, text);
      if (response.status >= 300 && response.status < 400 && location) {
        reason = "HTTP " + response.status + " · redirect to " + (location.host || "unknown host") + location.path;
      }
      if (response.status >= 400 && diagnostics) reason += " · " + JSON.stringify(diagnostics);
    }
    if (contract.healthUrl) {
      liveness = await probeLiveness(contract.healthUrl, contract.service);
      reason += " · liveness HTTP " + liveness.status + (liveness.ok ? " (PASS)" : " (FAIL)");
    }
    return {
      id: contract.id,
      name: contract.name,
      url: contract.url,
      ok: ready,
      status: response.status,
      latencyMs: Date.now() - start,
      detail: reason,
      diagnostics,
      location,
      liveness
    };
  } catch (_) {
    return {
      id: contract.id,
      name: contract.name,
      url: contract.url,
      ok: false,
      status: 0,
      latencyMs: Date.now() - start,
      detail: "Request failed or exceeded the 4.5 second timeout.",
      diagnostics: null,
      location: null,
      liveness: null
    };
  }
}
const INTERNAL_OBSERVER_URL = "https://garhy-service-observer.founder-979.workers.dev";

async function fetchInternalObserverReport(env) {
  if (!env || typeof env.OBSERVER_TOKEN !== "string" || env.OBSERVER_TOKEN.length < 32) return null;
  try {
    const response = await fetch(INTERNAL_OBSERVER_URL + "/refresh", {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      headers: { "accept": "application/json", "user-agent": "GARHY-Control-Center/2.3", "authorization": "Bearer " + env.OBSERVER_TOKEN },
      signal: AbortSignal.timeout(8000)
    });
    if (response.status !== 200) return null;
    const parsed = parseJSON(await response.text());
    const report = parsed.ok ? parsed.value : null;
    if (!report || report.service !== "GARHY Internal Service Observer" ||
        !Array.isArray(report.checks) || report.checks.length < 10 ||
        typeof report.generatedAt !== "string") return null;
    const age = Date.now() - Date.parse(report.generatedAt);
    if (!Number.isFinite(age) || age < -30000 || age > 8 * 60 * 1000) return null;
    return report;
  } catch (_) {
    return null;
  }
}

function useInternalObserverSignal(signal, observer, mapping) {
  if (!observer || !Array.isArray(observer.checks)) return signal;
  const lookup = Object.fromEntries(observer.checks.map(check => [check.id, check]));
  const readiness = lookup[mapping.readiness];
  if (!readiness) return signal;
  const liveness = mapping.liveness ? lookup[mapping.liveness] : null;
  const status = Number.isInteger(readiness.status) ? readiness.status : 0;
  const ok = readiness.ok === true;
  const publicAccess = signal.status >= 300 && signal.status < 400
    ? { status: signal.status, redirectHost: signal.location && signal.location.host || null, redirectPath: signal.location && signal.location.path || null }
    : null;
  const policyHold = signal.id === "bybit" && readiness.diagnostics &&
    readiness.diagnostics.accountFrozen === true &&
    readiness.diagnostics.bybitConfigured === false &&
    readiness.diagnostics.sessionStoreReady === false;
  const supabaseDiagnostics = (signal.id === "identity" || signal.id === "api") ? {
    discovery: lookup.discovery ? { status: lookup.discovery.status, ok: lookup.discovery.ok, error: lookup.discovery.error || null } : null,
    jwks: lookup.jwks ? { status: lookup.jwks.status, ok: lookup.jwks.ok, error: lookup.jwks.error || null } : null
  } : null;
  const details = [
    readiness.detail || "Internal service binding probe completed.",
    liveness ? "Liveness " + (liveness.ok ? "PASS" : "FAIL") + " · HTTP " + liveness.status : null,
    supabaseDiagnostics ? "Supabase Discovery HTTP " + (supabaseDiagnostics.discovery?.status ?? "unknown") + " · JWKS HTTP " + (supabaseDiagnostics.jwks?.status ?? "unknown") : null,
    policyHold ? "POLICY HOLD · account frozen · Bybit credentials and session store not configured" : null,
    publicAccess ? "Public route protected by Access · HTTP " + publicAccess.status + " → " + (publicAccess.redirectHost || "protected host") : null,
    "Internal service binding"
  ].filter(Boolean).join(" · ");
  const diagnostics = readiness.diagnostics || signal.diagnostics;
  if (supabaseDiagnostics) diagnostics.supabase = supabaseDiagnostics;
  return {
    ...signal,
    ok,
    status,
    detail: details,
    location: null,
    publicAccess,
    policyHold,
    diagnostics,
    liveness: liveness ? {
      url: liveness.url,
      status: liveness.status,
      ok: liveness.ok === true,
      service: readiness.diagnostics && readiness.diagnostics.service || null,
      state: liveness.ok ? "ok" : "unavailable"
    } : signal.liveness,
    internalObserver: {
      generatedAt: observer.generatedAt,
      latencyMs: readiness.latencyMs,
      status: readiness.status,
      ok: readiness.ok === true
    }
  };
}

function mergeInternalObserver(liveSystems, observer) {
  if (!observer) return liveSystems;
  const mapping = {
    controlCenter: { readiness: "control-readiness", liveness: "control-liveness" },
    identity: { readiness: "identity-readiness", liveness: "identity-liveness" },
    api: { readiness: "api-readiness", liveness: "api-liveness" },
    hana: { readiness: "hana-health" },
    bybit: { readiness: "markets-bybit-health" }
  };
  return liveSystems.map(signal => mapping[signal.id]
    ? useInternalObserverSignal(signal, observer, mapping[signal.id])
    : signal);
}

function parseJSON(source) {
  try { return { ok: true, value: JSON.parse(source) }; }
  catch (e) { return { ok: false, error: String(e.message || e) }; }
}
async function runChecks(env) {
  const start = Date.now();
  const generatedAt = new Date().toISOString();
  const rows = await Promise.all(REQUIRED.map(async path => {
    try { return [path, await fetchRaw(path)]; }
    catch (e) { return [path, { ok: false, status: 0, text: "", error: String(e) }]; }
  }));
  const files = Object.fromEntries(rows);
  const readme = files["README.md"];
  const page = files["docs/ahmed-elgarhy.html"];
  const terminal = files["docs/profile-terminal.js"];
  const security = files["scripts/security/founder_phone_gate.py"];
  const registryFile = files["docs/data/registry.json"];
  const topologyFile = files["docs/data/topology.json"];
  const contractFile = files["scripts/health-contracts.mjs"];
  const contractTests = files["scripts/health-contracts.test.mjs"];
  const observerTests = files["scripts/validate-observer-paths.test.mjs"];
  const validator = files["scripts/validate-profile.mjs"];
  const workerSource = files["cloudflare/profile-quality-gate/worker.js"];
  const dashboardHtml = files["cloudflare/profile-quality-gate/dashboard.html"];
  const wranglerConfig = files["cloudflare/profile-quality-gate/wrangler.toml"];
  const dashboardFiles = [
    "cloudflare/profile-quality-gate/dashboard.html",
    "cloudflare/profile-quality-gate/dashboard.css",
    "cloudflare/profile-quality-gate/dashboard.js"
  ];
  const dashboardReady = dashboardFiles.every(path => files[path] && files[path].ok);
  const [repoPage, retiredRows] = await Promise.all([
    fetchExternal("https://github.com/" + REPO).catch(e => ({ ok: false, status: 0, text: String(e) })),
    Promise.all(RETIRED.map(async path => {
      try { return [path, await fetchRaw(path, 5000)]; }
      catch (e) { return [path, { ok: false, status: 0, text: "", error: String(e) }]; }
    }))
  ]);
  const retiredMap = Object.fromEntries(retiredRows);
  const retired = RETIRED.every(path => retiredMap[path] && retiredMap[path].status === 404);
  const readmeText = readme ? readme.text : "";
  const pageText = page ? page.text : "";
  const registry = parseJSON(registryFile ? registryFile.text : "");
  const topology = parseJSON(topologyFile ? topologyFile.text : "");
  const systems = registry.ok && Array.isArray(registry.value.systems) ? registry.value.systems : [];
  const nodes = topology.ok && Array.isArray(topology.value.nodes) ? topology.value.nodes : [];
  const edges = topology.ok && Array.isArray(topology.value.edges) ? topology.value.edges : [];
  const nodeIds = new Set(nodes.map(node => node.id));
  const registryValid = registry.ok && systems.length > 0 && systems.every(system => {
    try { return Boolean(system.id && system.name && new URL(system.url).protocol === "https:"); }
    catch (_) { return false; }
  });
  const topologyValid = topology.ok && edges.every(edge => nodeIds.has(edge.from) && nodeIds.has(edge.to));
  const allFiles = REQUIRED.every(path => files[path] && files[path].ok);
  const publicText = [readmeText, pageText, terminal ? terminal.text : "", files["docs/profile-terminal.css"] ? files["docs/profile-terminal.css"].text : "", dashboardHtml ? dashboardHtml.text : "", files["cloudflare/profile-quality-gate/dashboard.js"] ? files["cloudflare/profile-quality-gate/dashboard.js"].text : "", files["cloudflare/profile-quality-gate/dashboard.css"] ? files["cloudflare/profile-quality-gate/dashboard.css"].text : ""].join("\n");
  const secretPatterns = [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i, /\bgh[pousr]_[A-Za-z0-9_]{30,}\b/, /\bgithub_pat_[A-Za-z0-9_]{50,}\b/, /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/, /\bsk-(?:proj|live|test)-[A-Za-z0-9_-]{20,}\b/, /\bAIza[0-9A-Za-z_-]{35}\b/];
  const credentialPatternFound = secretPatterns.some(pattern => pattern.test(publicText));
  const dashboardUsesExternalAssets = dashboardHtml && dashboardHtml.ok && dashboardHtml.text.includes('<script src="/dashboard.js"') && dashboardHtml.text.includes('<link rel="stylesheet" href="/dashboard.css"') && !/<script(?![^>]*\bsrc=)[^>]*>/i.test(dashboardHtml.text) && !/<style\b/i.test(dashboardHtml.text);
  const runtimeConfigValid = wranglerConfig && wranglerConfig.ok && wranglerConfig.text.includes('binding = "HISTORY"') && wranglerConfig.text.includes('crons = ["*/15 * * * *"]');
  const observabilityConfigValid = wranglerConfig && wranglerConfig.ok && wranglerConfig.text.includes("[observability]") && wranglerConfig.text.includes("redact_query_string = true") && wranglerConfig.text.includes("invocation_logs = false") && wranglerConfig.text.includes("head_sampling_rate = 0.1");
  const workerPolicyValid = workerSource && workerSource.ok && workerSource.text.includes("content-security-policy") && workerSource.text.includes("frame-ancestors") && workerSource.text.includes("method !==") && workerSource.text.includes("refresh-lock");
  const liveProbeSourceValid = workerSource && workerSource.ok && workerSource.text.includes("async function probeLiveSystem") && workerSource.text.includes("AbortSignal.timeout(4500)") && LIVE_SYSTEMS.length === 6;
  const safeLinks = !/(?:href|src)\s*=\s*["']http:\/\//i.test(pageText) && !/\]\(http:\/\//i.test(readmeText);
  const contactGate = security && security.ok && security.text.includes("def self_test") && security.text.includes("--self-test");
  const terminalSafe = terminal && terminal.ok && terminal.text.includes("prefers-reduced-motion") && terminal.text.includes("textContent");
  const contractCoverage = contractFile && contractFile.ok && contractFile.text.includes("healthMatches") &&
    contractTests && contractTests.ok && contractTests.text.includes("HTTP 404, redirect") &&
    contractTests.text.includes("service-specific readiness");
  const observerCoverage = observerTests && observerTests.ok &&
    observerTests.text.includes("reject source, workflows and traversal");
  const validatorRules = validator && validator.ok &&
    validator.text.includes("duplicate registry id") &&
    validator.text.includes("public remediation execution must remain disabled");
  const [liveCandidates, internalObserver] = await Promise.all([
    Promise.all(LIVE_SYSTEMS.map(probeLiveSystem)),
    fetchInternalObserverReport(env)
  ]);
  const liveSystems = mergeInternalObserver(liveCandidates, internalObserver);
  const liveSystemsPassed = liveSystems.filter(signal => signal.ok).length;
  const checks = [
    addCheck("repo-public","Repository","Public repository reachable",repoPage.ok,"GitHub repository page returned HTTP " + repoPage.status + "."),
    addCheck("required-files","Repository","Required engineering files",allFiles,allFiles ? REQUIRED.length + " required files returned HTTP 200." : "One or more required files are missing or unavailable."),
    addCheck("dashboard-assets","Dashboard","Control Center interface assets",dashboardReady,dashboardReady ? "HTML, CSS and JavaScript dashboard assets are available." : "One or more dashboard assets are unavailable."),
    addCheck("readme-banner","Profile","Profile identity banner",readme && readme.ok && readmeText.includes("assets/command-center.svg"),"README references the command-center identity asset."),
    addCheck("engineering-link","Profile","Engineering OS profile link",readme && readme.ok && readmeText.includes("gar7y-tech.github.io/gar7y-tech"),"README includes the public Engineering OS page."),
    addCheck("control-center-link","Dashboard","Control Center linked from profile README",readme && readme.ok && readmeText.includes("garhy-profile-quality-gate.garhy-tech.workers.dev"),"README links to the Cloudflare-hosted Control Center."),
    addCheck("secret-patterns","Security","High-confidence credential patterns absent",!credentialPatternFound,"Public profile and dashboard surfaces are scanned for private-key headers and common API token signatures; this is not a substitute for a full secret scanner."),
    addCheck("dashboard-csp","Security","Dashboard uses external assets for strict CSP",Boolean(dashboardUsesExternalAssets),"Dashboard HTML uses same-origin external CSS and JavaScript with no inline script or style blocks."),
    addCheck("worker-policy","Security","Worker headers, read-only methods and throttled refresh",Boolean(workerPolicyValid),"Worker source includes restrictive response policies, GET-only routing, throttling and history persistence."),
    addCheck("manual-refresh-limit","Abuse resistance","Manual refresh throttle",workerSource && workerSource.ok && workerSource.text.includes("expirationTtl: 300"),"Manual report refreshes are limited to one per five minutes; scheduled checks continue every fifteen minutes."),
    addCheck("runtime-config","Runtime","KV binding and 15-minute Cron config",Boolean(runtimeConfigValid),"Wrangler configuration declares the dedicated HISTORY namespace and quarter-hour schedule."),
    addCheck("observability-config","Observability","Logs, sampled traces and query-string redaction",Boolean(observabilityConfigValid),"Wrangler config enables Workers Logs, 10% traces, disables invocation log details and redacts query strings."),


    addCheck("history-persistence","Observability","Persistent observation history",workerSource && workerSource.ok && workerSource.text.includes("HISTORY.put") && workerSource.text.includes("HISTORY.list") && workerSource.text.includes("expirationTtl"),"Worker stores latest and historical reports in Cloudflare KV with bounded retention."),
    addCheck("live-probe-engine","Live systems","Live endpoint probe engine",Boolean(liveProbeSourceValid),"Six service-specific endpoints are probed in parallel with a 4.5 second timeout and redirects rejected."),
    addCheck("internal-observer","Observability","Internal Cloudflare service observer",Boolean(internalObserver),"Service Binding diagnostics " + (internalObserver ? "were retrieved from the five production Workers." : "are currently unavailable or stale; public route probes remain visible.")),
    addCheck("legacy-actions","Delivery","Legacy GitHub Actions retired",retired,retired ? "All five retired workflow paths return HTTP 404." : "One or more legacy workflow paths remain or could not be verified."),
    addCheck("page-csp","Security","Engineering page CSP declaration",page && page.ok && /Content-Security-Policy/i.test(pageText),"Public Engineering OS source contains a CSP declaration."),
    addCheck("csp-directives","Security","Restrictive CSP directives declared",pageText.includes("form-action 'none'") && pageText.includes("frame-ancestors 'none'"),"Source declares form-action none and frame-ancestors none. Meta CSP cannot enforce frame-ancestors; response headers must do so."),
    addCheck("https-links","Security","No insecure HTTP profile links",safeLinks,"README Markdown links and founder-page href/src references are checked."),
    addCheck("terminal-safety","Accessibility","Terminal reduced-motion and safe text handling",Boolean(terminalSafe),"Terminal honors reduced-motion preferences and inserts dynamic text using textContent."),
    addCheck("contact-gate","Security","Contact policy self-test present",Boolean(contactGate),"Repository retains an explicit runnable self-test for the contact policy."),
    addCheck("registry-contract","Architecture","System registry JSON and HTTPS contracts",Boolean(registryValid),registryValid ? systems.length + " systems have valid HTTPS entries." : "Registry JSON or one or more system contracts are invalid."),
    addCheck("topology-contract","Architecture","Dependency topology references",Boolean(topologyValid),topologyValid ? nodes.length + " nodes and " + edges.length + " valid edges." : "Topology JSON is invalid or contains dangling dependency edges."),
    addCheck("health-regressions","Testing","Health-contract regression cases present",Boolean(contractCoverage),"Static evidence confirms positive and negative service-readiness tests are present."),
    addCheck("observer-regressions","Testing","Observer path policy regression cases present",Boolean(observerCoverage),"Static evidence confirms path allowlist and traversal rejection tests are present."),
    addCheck("profile-validator","Testing","Profile integrity policy rules present",Boolean(validatorRules),"Profile validator contains registry uniqueness and public remediation restrictions."),
    addCheck("live-systems-summary","Live systems","Six production service readiness contracts",liveSystemsPassed === LIVE_SYSTEMS.length,liveSystemsPassed + " / " + LIVE_SYSTEMS.length + " registered services passed live endpoint contracts. The store remains excluded by policy."),
    ...liveSystems.map(signal => addCheck("live-" + signal.id,"Live systems",signal.name,signal.ok,signal.detail + " · " + signal.latencyMs + " ms"))
  ];
  const passed = checks.filter(check => check.ok).length;
  const total = checks.length;
  return {
    service: "GARHY Engineering Control Center",
    engine: "Cloudflare Workers",
    repository: REPO,
    branch: BRANCH,
    generatedAt: generatedAt,
    durationMs: Date.now() - start,
    score: Math.round(passed / total * 100),
    passed: passed,
    failed: total - passed,
    total: total,
    ok: passed === total,
    checks: checks,
    liveSystems: liveSystems,
    internalObserver: internalObserver ? {
      generatedAt: internalObserver.generatedAt,
      durationMs: internalObserver.durationMs,
      passed: internalObserver.passed,
      failed: internalObserver.failed,
      total: internalObserver.total,
      checks: internalObserver.checks
    } : null,
    files: REQUIRED.map(path => ({ path: path, ok: Boolean(files[path] && files[path].ok), status: files[path] ? files[path].status : 0 })),
    retiredWorkflowPaths: RETIRED.map(path => ({ path: path, retired: Boolean(retiredMap[path] && retiredMap[path].status === 404), status: retiredMap[path] ? retiredMap[path].status : 0 })),
    architecture: {
      registeredSystems: systems.length,
      topologyNodes: nodes.length,
      topologyEdges: edges.length,
      historyRetentionDays: 45,
      schedule: "*/15 * * * *",
      executionMode: "read-only"
    }
  };
}
async function latestReport(env) {
  if (!env.HISTORY) return null;
  const raw = await env.HISTORY.get("latest");
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (_) { return null; }
}
async function saveReport(env, report) {
  if (!env.HISTORY) return report;
  const id = Date.now().toString().padStart(13, "0") + "-" + crypto.randomUUID().slice(0, 8);
  const stored = { ...report, id: id };
  await Promise.all([
    env.HISTORY.put("latest", JSON.stringify(stored)),
    env.HISTORY.put("run:" + id, JSON.stringify(stored), { expirationTtl: HISTORY_TTL })
  ]);
  return stored;
}
async function readHistory(env) {
  if (!env.HISTORY) return [];
  const listing = await env.HISTORY.list({ prefix: "run:", limit: HISTORY_LIMIT });
  const keys = (listing.keys || []).map(item => item.name).sort().reverse();
  const values = await Promise.all(keys.map(async key => {
    const raw = await env.HISTORY.get(key);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (_) { return null; }
  }));
  return values.filter(Boolean);
}
async function serveAsset(path, contentType) {
  try {
    const response = await fetch(RAW + path, { redirect: "manual", cache: "no-store", headers: { "user-agent": "GARHY-Control-Center/2.0" }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) return json({ error: "dashboard_asset_unavailable", path: path }, 503);
    return new Response(await response.text(), {
      headers: secureHeaders({
        "content-type": contentType + "; charset=utf-8",
        "cache-control": "public, max-age=60",
        "content-security-policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
      })
    });
  } catch (_) { return json({ error: "dashboard_asset_unavailable", path: path }, 503); }
}
async function handle(request, env) {
  const url = new URL(request.url);
  if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "method_not_allowed" }, 405);
  if (url.pathname === "/" || url.pathname === "/dashboard") {
    try {
      const response = await fetch(RAW + "cloudflare/profile-quality-gate/dashboard.html", { redirect: "manual", cache: "no-store", headers: { "user-agent": "GARHY-Control-Center/2.0" } });
      if (!response.ok) return json({ error: "dashboard_html_unavailable" }, 503);
      return new Response(await response.text(), {
        headers: secureHeaders({
          "content-type": "text/html; charset=utf-8",
          "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
          "x-robots-tag": "noindex, nofollow"
        })
      });
    } catch (_) { return json({ error: "dashboard_unavailable" }, 503); }
  }
  if (url.pathname === "/dashboard.css") return serveAsset("cloudflare/profile-quality-gate/dashboard.css", "text/css");
  if (url.pathname === "/dashboard.js") return serveAsset("cloudflare/profile-quality-gate/dashboard.js", "application/javascript");
  if (url.pathname === "/health" || url.pathname === "/api/health") {
    return json({ status: "healthy", service: "GARHY Engineering Control Center", platform: "Cloudflare Workers", history: Boolean(env.HISTORY), schedule: "*/15 * * * *" });
  }
  if (url.pathname === "/api/history") {
    return json({ service: "GARHY Engineering Control Center", runs: await readHistory(env) });
  }
  if (url.pathname === "/api/report" || url.pathname === "/report") {
    let report = await latestReport(env);
    if (url.searchParams.get("refresh") === "1") {
      const lock = env.HISTORY ? await env.HISTORY.get("refresh-lock") : null;
      if (lock) {
        report = report || await runChecks(env);
        return json({ ...report, refreshThrottled: true });
      }
      if (env.HISTORY) await env.HISTORY.put("refresh-lock", new Date().toISOString(), { expirationTtl: 300 });
      report = await saveReport(env, await runChecks(env));
    } else if (!report) {
      report = await saveReport(env, await runChecks(env));
    }
    return json(report);
  }
  return json({ error: "not_found" }, 404);
}
export default {
  async fetch(request, env) {
    try { return await handle(request, env); }
    catch (error) {
      console.error("Control Center request failed", error && error.message || error);
      return json({ error: "service_temporarily_unavailable" }, 503);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      try {
        const result = await saveReport(env, await runChecks(env));
        console.log(JSON.stringify({ event: "scheduled_quality_observation", id: result.id, score: result.score, passed: result.passed, total: result.total, ok: result.ok, durationMs: result.durationMs }));
      } catch (error) { console.error("Scheduled observation failed", error && error.message || error); }
    })());
  }
};