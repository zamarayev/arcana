import type { JsonSchemaNode } from '../domain/schemas/knowledgeSchemas';

export interface SchemaValidationError {
  path: string;
  message: string;
}

export interface SchemaValidationResult {
  valid: boolean;
  errors: SchemaValidationError[];
}

function getJsonType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function resolveRef(ref: string, root: JsonSchemaNode): JsonSchemaNode | undefined {
  if (!ref.startsWith('#/$defs/')) return undefined;
  const key = ref.slice('#/$defs/'.length);
  return root.$defs?.[key];
}

function validateNode(
  value: unknown,
  schema: JsonSchemaNode,
  root: JsonSchemaNode,
  path: string,
  errors: SchemaValidationError[]
): void {
  if (schema.$ref) {
    const resolved = resolveRef(schema.$ref, root);
    if (!resolved) {
      errors.push({ path, message: `Unresolved schema $ref: ${schema.$ref}` });
      return;
    }
    validateNode(value, resolved, root, path, errors);
    return;
  }

  if (schema.const !== undefined && value !== schema.const) {
    errors.push({
      path,
      message: `Expected constant ${JSON.stringify(schema.const)}, got ${JSON.stringify(value)}`,
    });
  }

  if (schema.enum !== undefined && !schema.enum.includes(value)) {
    errors.push({
      path,
      message: `Value ${JSON.stringify(value)} is not in enum [${schema.enum.join(', ')}]`,
    });
  }

  if (schema.type !== undefined) {
    const allowed = Array.isArray(schema.type) ? schema.type : [schema.type];
    const actual = getJsonType(value);
    const typeMatches = allowed.some((expected) => {
      if (expected === 'integer') return typeof value === 'number' && Number.isInteger(value);
      return actual === expected;
    });
    if (!typeMatches) {
      errors.push({
        path,
        message: `Expected type ${allowed.join('|')}, got ${actual}`,
      });
      return;
    }
  }

  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push({
        path,
        message: `String length ${value.length} is less than minLength ${schema.minLength}`,
      });
    }
    if (schema.pattern !== undefined) {
      const regex = new RegExp(schema.pattern);
      if (!regex.test(value)) {
        errors.push({
          path,
          message: `String "${value}" does not match pattern ${schema.pattern}`,
        });
      }
    }
  }

  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push({ path, message: `Number ${value} < minimum ${schema.minimum}` });
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push({ path, message: `Number ${value} > maximum ${schema.maximum}` });
    }
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push({
        path,
        message: `Array length ${value.length} < minItems ${schema.minItems}`,
      });
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      errors.push({
        path,
        message: `Array length ${value.length} > maxItems ${schema.maxItems}`,
      });
    }
    if (schema.items) {
      value.forEach((item, idx) => {
        validateNode(item, schema.items!, root, `${path}[${idx}]`, errors);
      });
    }
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;

    if (schema.required) {
      for (const reqKey of schema.required) {
        if (record[reqKey] === undefined) {
          errors.push({ path: `${path}.${reqKey}`, message: `Missing required property "${reqKey}"` });
        }
      }
    }

    if (schema.properties) {
      for (const [propKey, propSchema] of Object.entries(schema.properties)) {
        if (record[propKey] !== undefined) {
          validateNode(record[propKey], propSchema, root, `${path}.${propKey}`, errors);
        }
      }
    }

    if (schema.additionalProperties !== undefined) {
      const knownKeys = new Set(Object.keys(schema.properties ?? {}));
      for (const [k, v] of Object.entries(record)) {
        if (knownKeys.has(k)) continue;
        if (schema.additionalProperties === false) {
          errors.push({ path: `${path}.${k}`, message: `Additional property "${k}" is disallowed` });
        } else if (typeof schema.additionalProperties === 'object') {
          validateNode(v, schema.additionalProperties, root, `${path}.${k}`, errors);
        }
      }
    }
  }

  if (schema.if) {
    const ifErrors: SchemaValidationError[] = [];
    validateNode(value, schema.if, root, path, ifErrors);
    if (ifErrors.length === 0 && schema.then) {
      validateNode(value, schema.then, root, path, errors);
    } else if (ifErrors.length > 0 && schema.else) {
      validateNode(value, schema.else, root, path, errors);
    }
  }

  if (schema.oneOf && schema.oneOf.length > 0) {
    let matchedCount = 0;
    for (const branch of schema.oneOf) {
      const branchErrors: SchemaValidationError[] = [];
      validateNode(value, branch, root, path, branchErrors);
      if (branchErrors.length === 0) {
        matchedCount += 1;
      }
    }
    if (matchedCount !== 1) {
      errors.push({
        path,
        message: `Expected value to match exactly 1 oneOf branch, matched ${matchedCount}`,
      });
    }
  }
}

export function validateAgainstSchema(
  value: unknown,
  schema: JsonSchemaNode,
  rootLabel = schema.title ?? 'root'
): SchemaValidationResult {
  const errors: SchemaValidationError[] = [];
  validateNode(value, schema, schema, rootLabel, errors);
  return {
    valid: errors.length === 0,
    errors,
  };
}
