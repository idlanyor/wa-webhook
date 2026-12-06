import WebhookService from '../src/services/WebhookService.js';

describe('WebhookService', () => {
  const realFetch = global.fetch;
  afterEach(() => { global.fetch = realFetch; });

  it('aborts a webhook request that never answers and moves on to the retry', async () => {
    const signals = [];
    global.fetch = (url, opts) => {
      signals.push(opts.signal);
      if (signals.length > 1) return Promise.resolve({ ok: true });
      // first endpoint accepts the connection but never responds
      return new Promise((_, reject) => {
        opts.signal?.addEventListener('abort', () => reject(opts.signal.reason));
      });
    };
    const svc = new WebhookService(async () => ({ url: 'http://example.test/hook', secret: 's' }), { timeoutMs: 20 });

    await svc._send('message', { id: 1 });

    expect(signals).toHaveLength(2);
    expect(signals[0]).toBeInstanceOf(AbortSignal);
    expect(signals[0].aborted).toBe(true);
  }, 5000);
});
