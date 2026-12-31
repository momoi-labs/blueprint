// CPU contention: one busy loop per argument count.
import { Worker, isMainThread } from 'node:worker_threads';
if (isMainThread) for (let i = 0; i < Number(process.argv[2] ?? 4); i++) new Worker(new URL(import.meta.url));
else for (;;) Math.sqrt(Math.random());
