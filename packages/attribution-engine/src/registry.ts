import type { AttributionAlgorithm, AlgorithmInfo } from './algorithms/interface';
import { FirstTouchAlgorithm } from './algorithms/first-touch';
import { EventAccumulatorAlgorithm } from './algorithms/event-accumulator';

export class AlgorithmRegistry {
  private algorithms = new Map<string, AttributionAlgorithm>();

  constructor() {
    // Register built-in algorithms
    this.register(new FirstTouchAlgorithm());
    this.register(new EventAccumulatorAlgorithm());
  }

  register(algorithm: AttributionAlgorithm): void {
    this.algorithms.set(algorithm.info.name, algorithm);
  }

  get(name: string): AttributionAlgorithm | undefined {
    return this.algorithms.get(name);
  }

  getAll(): AttributionAlgorithm[] {
    return Array.from(this.algorithms.values());
  }

  getAllInfo(): AlgorithmInfo[] {
    return this.getAll().map(a => a.info);
  }
}

// Singleton
export const algorithmRegistry = new AlgorithmRegistry();
