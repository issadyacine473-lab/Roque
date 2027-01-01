import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { PlayerView } from '@roque/shared';

/** Guests carry a signed token: nothing is stored about them, and nobody can claim another guest's games. */
export class Guests {
  constructor(private readonly secret: string) {}

  create(): { user: PlayerView; token: string } {
    const id = `g_${randomBytes(12).toString('base64url')}`;
    return { user: this.view(id), token: `${id}.${this.sign(id)}` };
  }

  verify(token: string): PlayerView | null {
    const [id, signature, extra] = token.split('.');
    if (!id || !signature || extra !== undefined || !/^g_[A-Za-z0-9_-]{16}$/.test(id)) return null;
    const expected = Buffer.from(this.sign(id)), given = Buffer.from(signature);
    return expected.length === given.length && timingSafeEqual(expected, given) ? this.view(id) : null;
  }

  private sign(id: string): string {
    return createHmac('sha256', this.secret).update(id).digest('base64url');
  }

  /** A number rather than a chosen name: guests cannot pass for someone. Clients add the word "guest" in their language. */
  private view(id: string): PlayerView {
    const number = createHmac('sha256', 'roque-guest-number').update(id).digest().readUInt32BE(0) % 90_000 + 10_000;
    return { id, name: String(number), guest: true };
  }
}
