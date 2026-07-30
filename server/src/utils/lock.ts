/**
 * Keyed Mutex Lock implementation to prevent race conditions
 * when multiple bids are submitted simultaneously for the same auction.
 */
class MutexLockManager {
  private locks: Map<string, Promise<void>> = new Map();

  async acquire(key: string): Promise<() => void> {
    while (this.locks.has(key)) {
      await this.locks.get(key);
    }

    let releaseNext: () => void;
    const lockPromise = new Promise<void>((resolve) => {
      releaseNext = resolve;
    });

    this.locks.set(key, lockPromise);

    return () => {
      this.locks.delete(key);
      releaseNext();
    };
  }
}

export const auctionLock = new MutexLockManager();
