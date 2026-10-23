// --- UI Layer: the card's worker ---
// The page computes its card's click, and the judgements of its controls with no effect on the
// attack, in a worker (`pageWorker`, `ui_matrix.js`; the `card` and `judge` requests of
// `ui_matrix_worker.js`), so that an attack whose exact calculation takes long never stops the page.
// One worker is live; while it computes, a spare is loaded beside it. A commit
// (`commitPageState`, `ui_state.js`) supersedes the requests of the commits before it: their
// replies are discarded, and a live worker still busy with one of them after
// CARD_WORKER_GRACE_MS is discarded and the spare takes its waiting requests over.

// How long a superseded request may keep the live worker busy before the worker is replaced, in
// milliseconds. A superseded request that finishes in that time costs its successor no new worker.
const CARD_WORKER_GRACE_MS = 150;

let cardWorkerLive = null;
let cardWorkerSpare = null;
let cardWorkerRequestId = 0;

// A card worker routes each reply to the request whose id it carries (`worker.waiting`), and
// drops the reply of a superseded request. A worker error, or a reply that could not be
// deserialized, fails every request the worker has waiting; a worker error with none waiting is
// thrown. An error of a worker the page has discarded (`pageWorkerDiscard`) is not the page's.
function cardWorker() {
  const worker = pageWorker();
  worker.waiting = new Map();
  const failWaiting = error => {
    const waiting = [...worker.waiting.values()];
    worker.waiting.clear();
    for (const request of waiting) if (!request.superseded) request.reject(error);
  };
  worker.onmessage = event => {
    const request = worker.waiting.get(event.data.id);
    if (!request) return;
    worker.waiting.delete(event.data.id);
    if (request.superseded) return;
    if (event.data.type === 'error') {
      const error = new Error(event.data.message);
      if (event.data.stack) error.workerStack = event.data.stack;
      request.reject(error);
    } else if (event.data.type !== request.expected) {
      request.reject(new Error(`Card worker answered ${request.message.type} with `
        + `${event.data.type}.`));
    } else {
      request.resolve(event.data);
    }
  };
  worker.onerror = event => {
    if (worker.discarded) return;
    const error = new Error(`Card worker error: ${event.message || 'unknown'} at `
      + `${event.filename || 'worker'}:${event.lineno || 0}`);
    if (![...worker.waiting.values()].some(request => !request.superseded)) throw error;
    failWaiting(error);
  };
  worker.onmessageerror = () => failWaiting(new Error('Card worker result could not be deserialized.'));
  return worker;
}

// The live worker, started with its spare the first time the card asks for one. A page opened
// from a file runs its worker on the page's own thread (`matrixInFrame`), where no spare could
// take over a busy one, and has none.
function cardWorkerLiveNow() {
  if (!cardWorkerLive) cardWorkerLive = cardWorker();
  if (!cardWorkerSpare && !matrixInFrame()) cardWorkerSpare = cardWorker();
  return cardWorkerLive;
}

// The reply type that answers each request type (`ui_matrix_worker.js`).
const CARD_WORKER_REPLIES = Object.freeze({ card: 'card', judge: 'judged' });

// Sends `message` to the live worker for the commit `run` (`pageCardRun`, `ui_state.js`) and
// resolves with its reply, or rejects with the worker's error. A request a later commit
// supersedes (`cardWorkerSupersede`) neither resolves nor rejects.
function cardWorkerRequest(message, run) {
  const expected = CARD_WORKER_REPLIES[message.type];
  if (!expected) throw new Error(`Card worker request has an unknown type ${message.type}`);
  const worker = cardWorkerLiveNow();
  const id = ++cardWorkerRequestId;
  return new Promise((resolve, reject) => {
    worker.waiting.set(id, { message, expected, run, superseded: false, resolve, reject });
    try { worker.postMessage({ ...message, id }); }
    catch (error) {
      worker.waiting.delete(id);
      reject(error);
    }
  });
}

// Supersedes every request of a commit before `run`. A live worker that still computes one of them
// after CARD_WORKER_GRACE_MS is discarded: the spare becomes the live worker, the requests of
// later commits waiting on the discarded one are sent to it again, and a new spare is started.
function cardWorkerSupersede(run) {
  const worker = cardWorkerLive;
  if (!worker) return;
  let superseded = false;
  for (const request of worker.waiting.values()) {
    if (request.run < run) {
      request.superseded = true;
      superseded = true;
    }
  }
  if (!superseded || worker.replaceTimer) return;
  worker.replaceTimer = setTimeout(() => {
    worker.replaceTimer = null;
    if (worker !== cardWorkerLive
        || ![...worker.waiting.values()].some(request => request.superseded)) return;
    cardWorkerReplace(worker);
  }, CARD_WORKER_GRACE_MS);
}

function cardWorkerReplace(worker) {
  pageWorkerDiscard(worker);
  cardWorkerLive = cardWorkerSpare || cardWorker();
  cardWorkerSpare = null;
  const next = cardWorkerLiveNow();
  for (const [id, request] of worker.waiting) {
    if (request.superseded) continue;
    next.waiting.set(id, request);
    next.postMessage({ ...request.message, id });
  }
  worker.waiting.clear();
}
