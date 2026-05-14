import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';

type CuidModule = {
  createId: () => string;
};

const requireModule = createRequire(import.meta.url);

function loadCreateId(): (() => string) | null {
  try {
    const module = requireModule('@paralleldrive/cuid2') as CuidModule;
    return module.createId;
  } catch {
    return null;
  }
}

const createId = loadCreateId();

export function generateId(): string {
  return createId?.() ?? randomUUID().replaceAll('-', '');
}
