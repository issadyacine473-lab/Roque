/** Anything that speaks UCI by lines: a Web Worker in the app, a child process in Node. */
export interface Transport {
  send(line: string): void;
  listen(onLine: (line: string) => void, onError: (error: Error) => void): void;
  close(): void;
}

/** Side-to-move perspective, as engines report it. */
export type Score = { type: 'cp'; value: number } | { type: 'mate'; value: number };

export interface PvLine {
  rank: number;
  depth: number;
  score: Score;
  pv: string[];
  nodes: number;
  nps: number;
}

export interface SearchRequest {
  fen: string;
  moves?: readonly string[];
  depth?: number;
  nodes?: number;
  movetime?: number;
  multiPv?: number;
  chess960?: boolean;
  searchMoves?: readonly string[];
  /** Strength cap on Stockfish's own Elo scale; used to calibrate opponents. */
  elo?: number;
}

export interface SearchResult {
  best: string | null;
  lines: PvLine[];
  depth: number;
  /** False when the search was stopped before its limit. */
  complete: boolean;
}

export interface Search {
  result: Promise<SearchResult>;
  stop(): void;
}

export function parseInfo(line: string): PvLine | null {
  if (!line.startsWith('info ') || !line.includes(' pv ') || / (?:lower|upper)bound /.test(line)) return null;
  const words = line.split(' ');
  const number = (key: string, fallback = 0) => {
    const at = words.indexOf(key);
    return at === -1 ? fallback : Number(words[at + 1]);
  };
  const score = words.indexOf('score');
  const type = words[score + 1];
  if (score === -1 || (type !== 'cp' && type !== 'mate')) return null;
  return {
    rank: number('multipv', 1), depth: number('depth'), nodes: number('nodes'), nps: number('nps'),
    score: { type, value: Number(words[score + 2]) }, pv: words.slice(words.indexOf('pv') + 1),
  };
}

interface Job {
  request: SearchRequest;
  onUpdate?: (lines: PvLine[], depth: number) => void;
  resolve: (result: SearchResult) => void;
  reject: (error: Error) => void;
  cancelled: boolean;
}

/** Seconds without a word before an engine is given up: while it loads, then during a search nobody is watching. */
const PATIENCE = { start: 45, search: 60 };

/**
 * Serialises searches on one engine process. Starting a search never interrupts
 * another: callers stop what they no longer need.
 */
export class Engine {
  private readonly queue: Job[] = [];
  private active: Job | null = null;
  private lines = new Map<number, PvLine>();
  private options = new Map<string, string>();
  private booted = false;
  private failure: Error | null = null;
  private silence = 0;
  // Counted in ticks, not by the clock: a phone that slept for an hour has not been waiting for an hour.
  private readonly watch = setInterval(() => {
    if (this.booted && (!this.active || this.active.onUpdate)) { this.silence = 0; return; }
    this.silence += 5;
    if (this.silence >= (this.booted ? PATIENCE.search : PATIENCE.start)) this.fail(new Error('the engine does not answer'));
  }, 5000);

  constructor(private readonly transport: Transport, private readonly hash = 16) {
    transport.listen((line) => this.receive(line), (error) => this.fail(error));
    transport.send('uci');
    (this.watch as { unref?: () => void }).unref?.();
  }

  /** An engine that failed stays failed: start another one. */
  get failed(): boolean { return this.failure !== null; }

  private receive(raw: string): void {
    if (this.failure) return;
    this.silence = 0;
    for (const line of raw.split('\n')) {
      if (line === 'uciok') {
        this.option('Hash', String(this.hash));
        this.transport.send('isready');
      } else if (line === 'readyok') {
        this.booted = true;
        this.next();
      } else if (line.startsWith('bestmove')) this.finish(line.split(' ')[1] ?? null);
      else if (this.active) {
        const info = parseInfo(line);
        if (!info) continue;
        this.lines.set(info.rank, info);
        // Report once per completed depth, when the last ranked line arrives.
        if (this.active.onUpdate && !this.active.cancelled) this.active.onUpdate(this.ranked(), info.depth);
      }
    }
  }

  private ranked(): PvLine[] {
    return [...this.lines.values()].sort((a, b) => a.rank - b.rank);
  }

  private option(name: string, value: string): void {
    if (this.options.get(name) === value) return;
    this.options.set(name, value);
    this.transport.send(`setoption name ${name} value ${value}`);
  }

  private finish(best: string | null): void {
    const job = this.active;
    this.active = null;
    if (job) {
      const lines = this.ranked();
      job.resolve({ best: best === '(none)' ? null : best, lines, depth: lines[0]?.depth ?? 0, complete: !job.cancelled });
    }
    this.next();
  }

  private fail(error: Error): void {
    this.failure = error;
    clearInterval(this.watch);
    this.active?.reject(error);
    this.active = null;
    for (const job of this.queue.splice(0)) job.reject(error);
  }

  private next(): void {
    if (!this.booted || this.active) return;
    const job = this.queue.shift();
    if (!job) return;
    if (job.cancelled) {
      job.resolve({ best: null, lines: [], depth: 0, complete: false });
      return this.next();
    }
    this.active = job;
    this.lines = new Map();
    const { request } = job;
    this.option('MultiPV', String(request.multiPv ?? 1));
    this.option('UCI_Chess960', String(request.chess960 ?? false));
    this.option('UCI_LimitStrength', String(request.elo !== undefined));
    if (request.elo !== undefined) this.option('UCI_Elo', String(request.elo));
    this.transport.send(`position fen ${request.fen}${request.moves?.length ? ` moves ${request.moves.join(' ')}` : ''}`);
    const limits = [
      request.depth !== undefined && `depth ${request.depth}`, request.nodes !== undefined && `nodes ${request.nodes}`,
      request.movetime !== undefined && `movetime ${request.movetime}`,
    ].filter(Boolean);
    const only = request.searchMoves?.length ? ` searchmoves ${request.searchMoves.join(' ')}` : '';
    this.transport.send(`go ${limits.length ? limits.join(' ') : 'infinite'}${only}`);
  }

  search(request: SearchRequest, onUpdate?: (lines: PvLine[], depth: number) => void): Search {
    let job!: Job;
    const result = new Promise<SearchResult>((resolve, reject) => {
      job = { request, onUpdate, resolve, reject, cancelled: false };
      if (this.failure) return reject(this.failure);
      this.queue.push(job);
      this.next();
    });
    return {
      result,
      stop: () => {
        if (job.cancelled) return;
        job.cancelled = true;
        if (this.active === job) this.transport.send('stop');
      },
    };
  }

  /** Forgets the previous game. */
  newGame(): void {
    this.transport.send('ucinewgame');
  }

  close(): void {
    this.fail(new Error('engine closed'));
    this.transport.close();
  }
}
