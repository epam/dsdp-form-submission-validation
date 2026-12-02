import { Injectable, OnModuleDestroy, ServiceUnavailableException } from '@nestjs/common';
import { availableParallelism } from 'node:os';
import * as path from 'path';
import Piscina from 'piscina';
import type { FormioCoreInput, FormioCoreResult } from '../core/formio-core';
import type { ValidationPool } from '#app/services/form-validation/types/pools';

const DEFAULT_MAX_POOL_SIZE = 4;
const DEFAULT_MIN_POOL_SIZE = 1;
const DEFAULT_MAX_QUEUE_SIZE = 100;
const DEFAULT_WORKER_TIMEOUT_MS = 61_000;
const DEFAULT_WORKER_IDLE_TIMEOUT_MS = 30_000;

function readInteger(name: string, fallback: number): number {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

@Injectable()
export class ValidationPiscinaPool implements OnModuleDestroy, ValidationPool {
  private readonly pool: Piscina;
  private readonly maxQueue: number;
  private readonly timeoutMs: number;

  constructor() {
    const workerPath = path.resolve(__dirname, 'validation.worker.js');
    const maxThreads = readInteger('WORKER_MAX_POOL_SIZE', Math.min(DEFAULT_MAX_POOL_SIZE, availableParallelism()));
    const minThreads = readInteger('WORKER_MIN_POOL_SIZE', DEFAULT_MIN_POOL_SIZE);
    this.maxQueue = readInteger('WORKER_MAX_QUEUE_SIZE', DEFAULT_MAX_QUEUE_SIZE);
    this.timeoutMs = readInteger('WORKER_TIMEOUT_MS', DEFAULT_WORKER_TIMEOUT_MS);
    const idleTimeout = readInteger('WORKER_IDLE_TIMEOUT_MS', DEFAULT_WORKER_IDLE_TIMEOUT_MS);
    if (minThreads > maxThreads) {
      throw new Error('WORKER_MIN_POOL_SIZE must not exceed WORKER_MAX_POOL_SIZE');
    }

    this.pool = new Piscina({
      filename: workerPath,
      minThreads,
      maxThreads,
      maxQueue: this.maxQueue,
      idleTimeout,
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.destroy();
  }

  async validate(payload: FormioCoreInput): Promise<FormioCoreResult> {
    if (this.pool.queueSize >= this.maxQueue) {
      throw new ServiceUnavailableException('Validation capacity exhausted; retry later');
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    timeout.unref();
    try {
      return (await this.pool.run(payload, { signal: controller.signal })) as FormioCoreResult;
    } finally {
      clearTimeout(timeout);
    }
  }
}
