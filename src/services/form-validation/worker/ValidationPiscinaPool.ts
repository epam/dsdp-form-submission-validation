import { Injectable, OnModuleDestroy } from '@nestjs/common';
import * as path from 'path';
import Piscina from 'piscina';
import type { FormioCoreInput, FormioCoreResult } from '../core/formio-core';
import type { ValidationPool } from '#app/services/form-validation/types/pools';

const DEFAULT_POOL_SIZE = 10;
const DEFAULT_WORKER_TIMEOUT = 61_000;

@Injectable()
export class ValidationPiscinaPool implements OnModuleDestroy, ValidationPool {
  private readonly pool: Piscina;

  constructor() {
    const workerPath = path.resolve(__dirname, 'validation.worker.js');

    this.pool = new Piscina({
      filename: workerPath,
      minThreads: Number(process.env.WORKER_MIN_POOL_SIZE) || DEFAULT_POOL_SIZE,
      maxThreads: Number(process.env.WORKER_MAX_POOL_SIZE) || DEFAULT_POOL_SIZE,
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.destroy();
  }

  async validate(payload: FormioCoreInput): Promise<FormioCoreResult> {
    const controller = new AbortController();
    const timeoutMs = Number(process.env.WORKER_TIMEOUT_MS) || DEFAULT_WORKER_TIMEOUT;

    setTimeout(() => {
      controller.abort();
    }, timeoutMs);
    return this.pool.run(payload, { signal: controller.signal }) as Promise<FormioCoreResult>;
  }
}
