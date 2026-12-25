import { randomUUID } from 'node:crypto';
import { z } from 'zod';

/* Where the coach's bash commands run: a throwaway machine at Daytona, never this server. Anyone in the chat can talk the
   model into running a command, so the machine has no keys and no internet, and gets only the files it is given.
   It is made when the first command runs and deleted after the reply. https://www.daytona.io/docs/en/tools/api */

const API = 'https://app.daytona.io/api';
const SNAPSHOT = 'daytona-small';
const FOLDER = '/tmp/coach';
const COMMAND_SECONDS = 15;
const START_MS = 20_000;
const POLL_MS = 300;
const REQUEST_MS = 20_000;
const LONGEST_OUTPUT = 8_000;
/** If this server dies before it deletes the machine, Daytona does it after this long. */
const LEFTOVER_MINUTES = 5;

const Machine = z.object({ id: z.string(), state: z.string(), toolboxProxyUrl: z.string().nullish() });
const Result = z.object({ exitCode: z.number(), result: z.string().nullish() });
const Problem = z.object({ message: z.string() });

/** File name to content. */
export type Files = Record<string, string>;

/** The machine for one reply. */
export class Sandbox {
  #name = `overworld-${randomUUID()}`;
  #signal: AbortSignal;
  #address?: Promise<string>;

  constructor(signal: AbortSignal) {
    this.#signal = signal;
  }

  /** Runs a command next to the files, and gives what it printed. The files are only read for the first command. */
  async run(command: string, files: () => Promise<Files>): Promise<string> {
    this.#address ??= this.#start(files);
    const address = await this.#address;

    // Cut inside the machine, so a command that prints without end does not send it all here.
    const encoded = Buffer.from(command).toString('base64');
    const script = `timeout -k 2 ${COMMAND_SECONDS} bash -c "$(echo ${encoded} | base64 -d)" < /dev/null 2>&1 | head -c ${LONGEST_OUTPUT + 1}; exit \${PIPESTATUS[0]}`;
    const res = await this.#request('POST', `${address}/process/execute`, {
      json: { command: `bash -c '${script}'`, cwd: FOLDER, timeout: COMMAND_SECONDS + 4 },
    });
    const { exitCode, result } = Result.parse(await res.json());

    const output = result ?? '';
    return [
      output.slice(0, LONGEST_OUTPUT).trimEnd() || '(printed nothing)',
      output.length > LONGEST_OUTPUT && '[Cut here: the output was too long]',
      exitCode === 124 && `[Stopped after ${COMMAND_SECONDS} seconds]`,
      exitCode !== 0 && output.length <= LONGEST_OUTPUT && `[Exit code ${exitCode}]`,
    ].filter(Boolean).join('\n');
  }

  /** Deletes the machine, with whatever still runs in it. */
  async close() {
    if (!this.#address) return;
    // The reply may have been given up while the machine was being made.
    await this.#address.catch(() => {});
    try {
      await this.#request('DELETE', `${API}/sandbox/${this.#name}`, { signal: AbortSignal.timeout(REQUEST_MS) });
    } catch (error) {
      console.warn(`Coach: ${this.#name} is left for Daytona to delete.`, error instanceof Error ? error.message : error);
    }
  }

  async #start(files: () => Promise<Files>): Promise<string> {
    const started = Date.now();
    let res = await this.#request('POST', `${API}/sandbox`, {
      json: {
        name: this.#name, snapshot: SNAPSHOT, labels: { app: 'overworld' }, public: false, networkBlockAll: true,
        autoStopInterval: LEFTOVER_MINUTES, autoDeleteInterval: 0,
      },
    });
    let machine = Machine.parse(await res.json());
    while (machine.state !== 'started' || !machine.toolboxProxyUrl) {
      if (['error', 'build_failed', 'stopped', 'destroyed'].includes(machine.state)) throw new Error(`The sandbox did not start: ${machine.state}`);
      if (Date.now() - started > START_MS) throw new Error('The sandbox took too long to start');
      await new Promise((done) => setTimeout(done, POLL_MS));
      res = await this.#request('GET', `${API}/sandbox/${this.#name}`);
      machine = Machine.parse(await res.json());
    }

    const address = `${machine.toolboxProxyUrl.replace(/\/$/, '')}/${machine.id}`;
    await Promise.all(Object.entries(await files()).map(([name, content]) => this.#request(
      'POST', `${address}/files/upload-v2?${new URLSearchParams({ path: `${FOLDER}/${name}` })}`, { text: content },
    )));
    console.info(`Coach: sandbox ready in ${Date.now() - started} ms`);
    return address;
  }

  async #request(method: string, url: string, { json, text, signal = this.#signal }: { json?: object; text?: string; signal?: AbortSignal } = {}) {
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${process.env.DAYTONA_API_KEY}`,
        ...(json && { 'Content-Type': 'application/json' }),
        ...(text !== undefined && { 'Content-Type': 'application/octet-stream' }),
      },
      body: json ? JSON.stringify(json) : text,
      cache: 'no-store',
      signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_MS)]),
    });
    if (res.ok) return res;
    const problem = Problem.safeParse(await res.json().catch(() => null));
    throw new Error(`Daytona answered ${res.status}${problem.success ? `: ${problem.data.message.slice(0, 300)}` : ''}`);
  }
}
