import { existsSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

import { Browser, CDP_WEBSOCKET_ENDPOINT_REGEX, detectBrowserPlatform, install, launch } from "@puppeteer/browsers";

import { BrowserError, PageError, TimeoutError } from "../errors.js";

// Pinned so that a laptop and a pipeline print the same PDF. Raised with plugin releases.
const BUILD_ID = "159.0.8154.112";
const TIMEOUT_MS = 30000;
// One call of the protocol: printing a long book takes minutes.
const CALL_TIMEOUT_MS = 300000;
const POLL_MS = 100;

/** The browser that prints: the given one, or a headless Chrome downloaded once into cacheDir. */
export async function browserPath({ chromePath, cacheDir }) {
  const own = chromePath ?? process.env.CHROME;

  if (own && !existsSync(own)) throw new BrowserError(`no browser at ${own}: fix the chromePath option or CHROME`);
  return own || download(cacheDir);
}

export async function waitFor(what, check) {
  const deadline = Date.now() + TIMEOUT_MS;
  let result = await check();

  while (!result && Date.now() < deadline) {
    await sleep(POLL_MS);
    result = await check();
  }
  if (!result) throw new TimeoutError(`timed out waiting for ${what}`);
  return result;
}

/** A headless Chrome tab driven over the DevTools protocol. */
export class Tab {
  #chrome;
  #socket;
  #pending = new Map();
  #lastId = 0;

  static async open({ executable, profile, args }) {
    const tab = new Tab();
    // Chrome refuses to start its sandbox as root, as in most CI containers.
    const root = process.getuid?.() === 0 ? ["--no-sandbox", "--disable-dev-shm-usage"] : [];

    try {
      tab.#chrome = launch({
        executablePath: executable,
        args: [...root, ...args, "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"],
        env: process.env,
      });
      const endpoint = await tab.#chrome.waitForLineOutput(CDP_WEBSOCKET_ENDPOINT_REGEX, TIMEOUT_MS);
      await tab.#connect(new URL(endpoint).port);
    } catch (error) {
      await tab.close();
      const hint = error.message.includes("No usable sandbox") ? 'This host blocks the sandbox: set chromeArgs: ["--no-sandbox"].\n' : "";
      throw new BrowserError(`${executable} did not start. ${hint}${error.message}`, { cause: error });
    }
    return tab;
  }

  async send(method, params = {}) {
    const id = ++this.#lastId;
    const call = Promise.withResolvers();
    const timer = setTimeout(() => call.reject(new TimeoutError(`${method}: no answer from Chrome`)), CALL_TIMEOUT_MS);

    if (this.#socket.readyState === WebSocket.OPEN) {
      this.#pending.set(id, call);
      this.#socket.send(JSON.stringify({ id, method, params }));
    } else {
      call.reject(new BrowserError(`${method}: Chrome is gone`));
    }
    try {
      const { result, error } = await call.promise;
      if (error) throw new BrowserError(`${method}: ${error.message}`);
      return result;
    } finally {
      clearTimeout(timer);
      this.#pending.delete(id);
    }
  }

  /** Runs a self-contained function inside the page with one JSON argument. */
  async run(pageFunction, argument) {
    const { result, exceptionDetails } = await this.send("Runtime.evaluate", {
      expression: `(${pageFunction})(${JSON.stringify(argument)})`,
      returnByValue: true,
      awaitPromise: true,
    });
    if (exceptionDetails) throw new PageError(exceptionDetails.exception.description);
    return result.value;
  }

  async close() {
    this.#socket?.close();
    await this.#chrome?.close();
  }

  async #connect(port) {
    const target = await waitFor("a Chrome tab", async () =>
      (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((entry) => entry.type === "page"),
    );

    this.#socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      this.#socket.onopen = resolve;
      this.#socket.onerror = () => reject(new BrowserError("cannot connect to Chrome"));
    });
    this.#socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      this.#pending.get(message.id)?.resolve(message);
    };
    this.#socket.onclose = () => {
      this.#pending.forEach((call) => call.reject(new BrowserError("Chrome closed the connection")));
    };
    // Tall enough for every lazy image of a long page to load.
    await this.send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 30000, deviceScaleFactor: 1, mobile: false });
    await this.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  }
}

async function download(cacheDir) {
  const platform = detectBrowserPlatform();

  try {
    return (await install({ browser: Browser.CHROMEHEADLESSSHELL, buildId: BUILD_ID, cacheDir, platform })).executablePath;
  } catch (error) {
    throw new BrowserError(`cannot download headless Chrome for ${platform}: set the chromePath option or CHROME`, { cause: error });
  }
}
