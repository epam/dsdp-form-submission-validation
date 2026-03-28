import type { FormioCoreInput, FormioCoreResult } from '../core/formio-core';

export interface ValidationPool {
  validate(payload: FormioCoreInput): Promise<FormioCoreResult>;
  onModuleDestroy?(): Promise<void> | void;
}
