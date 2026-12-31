import { randomUUID } from 'node:crypto';

// Operation labels are static source-code names, never request URLs, IDs, or query parameters.
// Explicit API contract, shared by dispatch validation and sanitized logging.
const readActions = new Set([
 'appointments','appointment-availability','appointment-reminder-policy','patient-portal-releases','database-maintenance','database-storage','gateway-live-config','gateway-payment-review',
 'gateway-preview-config','gateway-setup-status','google-drive-monitoring','history','medical-archive-list',
 'medical-archive-policy','offline-booking-key','offline-devices','patient-record-directory','patients',
 'payment-config','payment-emergency-stop','payment-notifications','review-moderation','reviews',
 'secondary-storage-maintenance','session','staff-recovery-enrollment-status','staff-recovery-status',
 'staff-mfa-status','storage-drive-signal','storage-overflow-policy','storage-overflow-public-status','visit-record-directory'
]);
const writeActions = new Set([
 'appointment-archive','appointment-status','appointment-change-request','appointment-change-review','appointment-reminder-preference','appointment-reminder-policy','appointment-video-link','patient-portal-release','patient-portal-revoke','patient-portal-view','patient-portal-otp-start','patient-portal-otp-verify','approve','book','book-resilient','chat','complete','database-maintenance',
 'gateway-jazzcash-sandbox-checkout','gateway-jazzcash-sandbox-inquiry','gateway-live-config','gateway-preview-config',
 'gateway-sandbox-test','history','link','login','logout','medical-archive-move','medical-archive-policy',
 'medical-archive-prepare','medical-archive-restore','medical-archive-view','offline-book','offline-history-sync',
 'offline-register','offline-renew','offline-revoke','patient','patient-edit','patient-record-archive',
 'payment-emergency-stop','payment-submit','payment-verify','review-moderation','reviews','secondary-storage-maintenance',
 'staff-mfa-start','staff-mfa-enable','staff-mfa-disable','staff-email-test','staff-invitation-activate','staff-recovery-enroll-finish','staff-recovery-enroll-start',
 'staff-recovery-reset','staff-recovery-start','storage-overflow-policy','storage-overflow-reconcile',
 'storage-overflow-review','storage-recovery-test','surgery-quote'
]);
const infrastructure = new Set(['system-health','clinic-replica-cron','google-drive-setup']);
export function clinicMethods(action){
 return [...(readActions.has(action)?['GET']:[]),...(writeActions.has(action)?['POST']:[])];
}
export function clinicOperation(action) {
  return clinicMethods(action).length||infrastructure.has(action)?action:'unknown';
}
export function clinicCronResponse(replica,overflow,reminders=null){
 const a=replica.status==='fulfilled'?replica.value:{status:'unavailable'};
 const b=overflow.status==='fulfilled'?overflow.value:{status:'unavailable'};
 // Disabled/not configured is intentional. An actual failed job or unavailable
 // provider is degraded, even if the worker returned a fulfilled promise.
 const c=reminders?(reminders.status==='fulfilled'?reminders.value:{status:'unavailable'}):null;
 const degraded=(c?.status==='unavailable'||Number(c?.failed||0)>0||Number(c?.unconfirmed||0)>0)||replica.status==='rejected'||overflow.status==='rejected'||a.status==='unavailable'||b.status==='unavailable'||Number(a.failed||0)>0||Number(b.unavailable||0)>0||b.status==='primary_capacity_critical';
 return Response.json({...a,overflow:b,...(c?{reminders:c}:{})},{status:degraded?503:200,headers:{'Cache-Control':'no-store'}});
}

export async function observeClinicRequest(request, operation, handler, log = console.info) {
  const requestId = randomUUID();
  const method = ['GET', 'POST', 'PATCH', 'HEAD'].includes(request.method) ? request.method : 'OTHER';
  const start = performance.now();
  let response;
  try {
    response = await handler();
  } catch {
    response = Response.json({ error: 'Clinic service unavailable. Please try again or contact the clinic.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
  // The clinic handlers return mutable Response objects; preserve cookies, status and body.
  response.headers.set('x-request-id', requestId);
  response.headers.set('x-correlation-id', requestId);
  const entry = { event: 'clinic_request', requestId,
    operation: clinicOperation(operation),
    method, status: response.status, durationMs: Math.round(performance.now() - start) };
  // No error object, body, cookie, patient name, IP, URL or caller-provided ID is logged.
  try { log(JSON.stringify(entry)); } catch { /* Logging must never break clinical requests. */ }
  return response;
}

// Deduplicate probes per runtime instance; cache only the non-sensitive result briefly.
// A timed-out operation is not re-started until the original settles.
export function createClinicHealthProbe(probe, { ttlMs = 30_000, timeoutMs = 5000, now = Date.now } = {}) {
  let cached, active;
  return async function health() {
    if (cached && now() - cached.checkedAt < ttlMs) return cached;
    if (active) return active.result;
    let timer;
    const work = Promise.resolve().then(probe).then(() => true, () => false);
    const state = {};
    state.result = Promise.race([
      work,
      new Promise(resolve => { timer = setTimeout(() => resolve(false), timeoutMs); }),
    ]).then(healthy => {
      clearTimeout(timer);
      cached = { healthy, checkedAt: now() };
      return cached;
    });
    active = state;
    // Keep a timed-out database operation shared until it settles.
    void Promise.all([work, state.result]).then(() => { if (active === state) active = undefined; });
    return state.result;
  };
}

export function clinicHealthResponse(result) {
  return Response.json({
    status: result.healthy ? 'healthy' : 'unavailable',
    timestamp: new Date(result.checkedAt).toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    dependencies: { database: result.healthy ? 'up' : 'down' },
  }, { status: result.healthy ? 200 : 503, headers: { 'Cache-Control': 'no-store, max-age=0' } });
}
