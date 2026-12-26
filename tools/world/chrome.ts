// A headless Chrome with a profile of its own, driven over its DevTools
// protocol, so that the tools of the simulator need no library. It runs on
// macOS, Windows and Linux. CHROME may name another Chrome, Edge or Chromium.
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

const places: Readonly<Partial<Record<NodeJS.Platform, readonly string[]>>> = {
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
  win32: [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ],
  linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
};

function findChrome(): string {
  const named = process.env.CHROME;
  const found = named ?? places[process.platform]?.find((place) => existsSync(place));
  if (found === undefined) throw new Error('No Chrome found. Name one with CHROME=<path>.');
  return found;
}

// A tool that stops halfway takes its browser with it, so that none is left in the memory.
const browsers = new Set<ChildProcess>();
process.once('exit', () => {
  for (const chrome of browsers) chrome.kill();
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => process.exit(1));

export interface Screen {
  /** The size of the screen in dp, and how many points each dp has. */
  readonly width?: number;
  readonly height?: number;
  readonly scale?: number;
  /** How many times slower the processor is, so that a computer can stand in for a phone. */
  readonly slow?: number;
  /**
   * True when the pictures do not wait for the screen. A strong graphics chip
   * that waits goes down in speed, and its times then say little.
   */
  readonly free?: boolean;
  /**
   * True when the processor draws in place of the graphics chip. It feels
   * everything that a point of the picture works out, as a weak chip does.
   */
  readonly soft?: boolean;
  /** A script that runs in the page before its own. */
  readonly before?: string;
}

interface Message {
  readonly id?: number;
  readonly method?: string;
  readonly params?: {
    readonly type?: string;
    readonly args?: readonly Logged[];
    readonly exceptionDetails?: Exception;
  };
  readonly result?: unknown;
  readonly error?: { readonly message: string };
}
/** Something that the page wrote in its console. */
interface Logged {
  readonly value?: unknown;
  readonly description?: string;
}
interface Exception {
  readonly text: string;
  readonly exception?: { readonly description?: string };
}

const textOf = ({ value, description }: Logged): string =>
  typeof value === 'string' ? value : (description ?? JSON.stringify(value));

/** The address of the browser, which it writes when it has started. */
function addressOf(chrome: ChildProcess): Promise<string> {
  return new Promise((found, failed) => {
    let said = '';
    chrome.stderr?.on('data', (data: Buffer) => {
      said += data.toString();
      const address = /ws:\/\/([^/\s]+)\S*/.exec(said)?.[1];
      if (address !== undefined) found(address);
    });
    setTimeout(() => {
      failed(new Error(`Chrome did not start: ${said}`));
    }, 20_000).unref();
  });
}

/** A page in the browser. */
export class Page {
  /** The errors and warnings of the page. */
  readonly faults: string[] = [];
  private readonly chrome: ChildProcess;
  private readonly profile: string;
  private readonly socket: WebSocket;
  private readonly waiting = new Map<number, (message: Message) => void>();
  private last = 0;

  private constructor(chrome: ChildProcess, profile: string, socket: WebSocket) {
    this.chrome = chrome;
    this.profile = profile;
    this.socket = socket;
    socket.addEventListener('message', ({ data }) => {
      this.hear(JSON.parse(String(data)) as Message);
    });
  }

  static async open(
    url: string,
    {
      width = 393,
      height = 852,
      scale = 2,
      slow = 1,
      free = false,
      soft = false,
      before,
    }: Screen = {},
  ): Promise<Page> {
    const profile = mkdtempSync(path.join(tmpdir(), 'world-'));
    const chrome = spawn(
      findChrome(),
      [
        '--headless=new',
        ...(soft
          ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
          : process.platform === 'darwin'
            ? ['--use-angle=metal']
            : []),
        '--enable-gpu',
        '--ignore-gpu-blocklist',
        ...(free ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : []),
        '--hide-scrollbars',
        '--no-first-run',
        `--user-data-dir=${profile}`,
        '--remote-debugging-port=0',
        'about:blank',
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    );
    browsers.add(chrome);
    chrome.on('exit', () => browsers.delete(chrome));
    const address = await addressOf(chrome);
    const answer = await fetch(`http://${address}/json/new?about:blank`, { method: 'PUT' });
    const tab = (await answer.json()) as { webSocketDebuggerUrl: string };
    const socket = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((opened) => {
      socket.addEventListener('open', opened, { once: true });
    });
    const page = new Page(chrome, profile, socket);
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: scale,
      mobile: true,
    });
    if (slow > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: slow });
    if (before !== undefined) {
      await page.send('Page.addScriptToEvaluateOnNewDocument', { source: before });
    }
    await page.send('Page.navigate', { url });
    return page;
  }

  private hear({ id, method, params, result, error }: Message): void {
    if (method === 'Runtime.exceptionThrown' && params?.exceptionDetails !== undefined) {
      const { exception, text } = params.exceptionDetails;
      this.faults.push(exception?.description ?? text);
    }
    if (method === 'Runtime.consoleAPICalled' && /error|warning/.test(params?.type ?? '')) {
      this.faults.push((params?.args ?? []).map(textOf).join(' '));
    }
    if (id === undefined) return;
    this.waiting.get(id)?.({ result, ...(error === undefined ? {} : { error }) });
    this.waiting.delete(id);
  }

  private async send(method: string, params: object = {}): Promise<unknown> {
    this.last += 1;
    const id = this.last;
    const answer = new Promise<Message>((heard) => this.waiting.set(id, heard));
    this.socket.send(JSON.stringify({ id, method, params }));
    const { result, error } = await answer;
    if (error !== undefined) throw new Error(`${method}: ${error.message}`);
    return result;
  }

  /** Runs an expression in the page and gives its value. */
  async run(expression: string): Promise<unknown> {
    const { result, exceptionDetails } = (await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })) as { result: { value?: unknown }; exceptionDetails?: Exception };
    if (exceptionDetails !== undefined) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    }
    return result.value;
  }

  /** Waits until an expression is true in the page. */
  async until(expression: string, atMost = 60_000): Promise<void> {
    const from = performance.now();
    while (performance.now() - from < atMost) {
      if ((await this.run(expression)) === true) return;
      await pause(40);
    }
    throw new Error([`Never true: ${expression}`, ...this.faults].join('\n'));
  }

  /** Saves what the page shows as a PNG, so that two pictures can be compared point by point. */
  async picture(file: string): Promise<void> {
    const { data } = (await this.send('Page.captureScreenshot', { format: 'png' })) as {
      data: string;
    };
    writeFileSync(file, Buffer.from(data, 'base64'));
  }

  async close(): Promise<void> {
    this.socket.close();
    const gone = new Promise((left) => this.chrome.once('exit', left));
    this.chrome.kill();
    await gone;
    rmSync(this.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
