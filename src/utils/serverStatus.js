import { useSyncExternalStore } from 'react';
import { AppConstants } from './constants';

// The server falls asleep when nobody uses it and needs a minute or two to start.
const HEALTH_URL = `${AppConstants.BASE_URL.replace(/\/api\/?$/, '')}/health`;
const ATTEMPT_TIMEOUT = 45000;
const MAX_WAIT = 150000;
const RETRY_DELAY = 2000;
const SHOW_MESSAGE_AFTER = 3000;
const STAYS_AWAKE = 60000;

let wakePromise = null;
let lastAwake = 0;
let isStarting = false;
const listeners = new Set();

function setStarting(value) {
  if (isStarting === value) return;
  isStarting = value;
  listeners.forEach((listener) => listener());
}

async function isAwake() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT);
  try {
    const response = await fetch(HEALTH_URL, { signal: controller.signal, cache: 'no-store' });
    return response.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function waitUntilAwake() {
  const messageTimer = setTimeout(() => setStarting(true), SHOW_MESSAGE_AFTER);
  const deadline = Date.now() + MAX_WAIT;
  try {
    while (Date.now() < deadline) {
      if (await isAwake()) {
        lastAwake = Date.now();
        return true;
      }
      if (navigator.onLine === false) return false;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
    }
    return false;
  } finally {
    clearTimeout(messageTimer);
    setStarting(false);
  }
}

/** Wake the server and wait for it. Resolves to false when it does not answer. */
export function wakeServer({ force = false } = {}) {
  if (!force && !wakePromise && Date.now() - lastAwake < STAYS_AWAKE) return Promise.resolve(true);
  wakePromise ??= waitUntilAwake().finally(() => {
    wakePromise = null;
  });
  return wakePromise;
}

/** Run a request; if the server did not answer, wait until it is awake and try once more. */
export async function withAwakeServer(request) {
  try {
    return await request();
  } catch (error) {
    if (!error?.isNetworkError || !(await wakeServer({ force: true }))) throw error;
    return request();
  }
}

/** True while people should see "Server is starting, please wait". */
export function useServerStarting() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => isStarting
  );
}
