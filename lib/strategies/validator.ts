import { createRequire } from 'node:module';
import schema from './schema.json';

export interface ValidationResult {
  valid: boolean;
  errors: Array<{ path: string; message: string }>;
}

interface AjvError {
  instancePath?: string;
  keyword?: string;
  message?: string;
  params?: {
    additionalProperty?: string;
    missingProperty?: string;
  };
}

interface CompiledValidator {
  (json: unknown): boolean;
  errors?: AjvError[] | null;
}

interface AjvInstance {
  compile(schemaJson: unknown): CompiledValidator;
}

type AjvConstructor = new (opts: { allErrors: boolean; strict: boolean }) => AjvInstance;
type AddFormats = (ajv: AjvInstance) => void;

const requireModule = createRequire(import.meta.url);

function loadAjvValidator(): CompiledValidator | null {
  try {
    const Ajv = requireModule('ajv') as AjvConstructor;
    const addFormats = requireModule('ajv-formats') as AddFormats;
    const ajv = new Ajv({ allErrors: true, strict: false });
    addFormats(ajv);
    return ajv.compile(schema);
  } catch {
    return null;
  }
}

const compiledValidator = loadAjvValidator();

function formatPath(error: AjvError): string {
  if (error.keyword === 'required' && error.params?.missingProperty) {
    const parent = error.instancePath?.replace(/^\//, '').replaceAll('/', '.') ?? '';
    return parent ? `${parent}.${error.params.missingProperty}` : error.params.missingProperty;
  }
  if (error.keyword === 'additionalProperties' && error.params?.additionalProperty) {
    const parent = error.instancePath?.replace(/^\//, '').replaceAll('/', '.') ?? '';
    return parent ? `${parent}.${error.params.additionalProperty}` : error.params.additionalProperty;
  }
  return error.instancePath?.replace(/^\//, '').replaceAll('/', '.') ?? '';
}

function fromAjv(json: unknown, validator: CompiledValidator): ValidationResult {
  const valid = validator(json);
  if (valid) {
    return { valid: true, errors: [] };
  }
  return {
    valid: false,
    errors: (validator.errors ?? []).map((error) => ({
      path: formatPath(error),
      message: error.message ?? 'Invalid value',
    })),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fallbackValidate(json: unknown): ValidationResult {
  const errors: Array<{ path: string; message: string }> = [];
  if (!isRecord(json)) {
    return { valid: false, errors: [{ path: '', message: 'must be object' }] };
  }

  const allowed = new Set([
    'id',
    'name',
    'version',
    'domain',
    'is_archived',
    'parent_version_id',
    'loop_steps',
    'parameters',
    'metadata',
  ]);
  for (const key of Object.keys(json)) {
    if (!allowed.has(key)) {
      errors.push({ path: key, message: 'must NOT have additional properties' });
    }
  }
  for (const key of ['id', 'name', 'version', 'domain', 'loop_steps', 'parameters', 'metadata']) {
    if (json[key] === undefined) {
      errors.push({ path: key, message: 'is required' });
    }
  }
  if (typeof json.name !== 'string' || json.name.length < 3 || json.name.length > 100) {
    errors.push({ path: 'name', message: 'must be a string with length 3-100' });
  }
  if (typeof json.version !== 'string' || !/^[0-9]+\.[0-9]+\.[0-9]+$/.test(json.version)) {
    errors.push({ path: 'version', message: 'must match semver pattern' });
  }
  if (!Array.isArray(json.loop_steps) || json.loop_steps.length < 1) {
    errors.push({ path: 'loop_steps', message: 'must contain at least one step' });
  } else {
    const stepNames = new Set(['observe', 'decompose', 'generate', 'score', 'execute', 'evaluate', 'adapt']);
    json.loop_steps.forEach((step, index) => {
      if (!isRecord(step) || typeof step.name !== 'string' || !stepNames.has(step.name)) {
        errors.push({ path: `loop_steps.${index}.name`, message: 'must be a valid step name' });
      }
    });
  }
  if (!isRecord(json.metadata)) {
    errors.push({ path: 'metadata', message: 'must be object' });
  }
  return { valid: errors.length === 0, errors };
}

export function validateStrategy(json: unknown): ValidationResult {
  if (compiledValidator) {
    return fromAjv(json, compiledValidator);
  }
  return fallbackValidate(json);
}
