/**
 * Animation Manager
 * -----------------
 * A tiny time-based tween engine. Every animation is a function of a
 * normalized progress value t in [0,1]; the render loop calls `update(dt)`
 * each frame and finished tweens resolve their Promise. This keeps all the
 * smooth motion (piece moves, captures, promotion pop-in) decoupled from the
 * scene logic.
 */

type Easing = (t: number) => number;

export const easeInOutCubic: Easing = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export const easeOutBack: Easing = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export const easeOutCubic: Easing = (t) => 1 - Math.pow(1 - t, 3);

interface TweenOptions {
  duration: number; // seconds
  onUpdate: (t: number) => void;
  onComplete?: () => void;
  ease?: Easing;
}

interface ActiveTween extends Required<Omit<TweenOptions, "onComplete">> {
  elapsed: number;
  onComplete?: () => void;
  resolve: () => void;
}

export class AnimationManager {
  private tweens: ActiveTween[] = [];

  /** Queue a tween and resolve when it finishes — `await` it for sequencing. */
  tween(options: TweenOptions): Promise<void> {
    return new Promise<void>((resolve) => {
      this.tweens.push({
        elapsed: 0,
        duration: Math.max(options.duration, 0.0001),
        onUpdate: options.onUpdate,
        onComplete: options.onComplete,
        ease: options.ease ?? easeInOutCubic,
        resolve,
      });
    });
  }

  /** Advance every active tween by `dt` seconds (called from the render loop). */
  update(dt: number): void {
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      tw.elapsed += dt;
      const raw = Math.min(tw.elapsed / tw.duration, 1);
      tw.onUpdate(tw.ease(raw));
      if (raw >= 1) {
        tw.onComplete?.();
        tw.resolve();
        this.tweens.splice(i, 1);
      }
    }
  }

  /** Are any tweens currently running? Used to gate input during moves. */
  get isBusy(): boolean {
    return this.tweens.length > 0;
  }

  clear(): void {
    this.tweens = [];
  }
}
