import type { FormComponent } from '#app/types/forms';
import { isFileComponent } from './utils';

export interface DocumentReference {
  id: string;
  checksum: string;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function readPair(value: Record<string, unknown>, field: string): DocumentReference | undefined {
  const { id, checksum } = value;
  if (id === undefined && checksum === undefined) {
    return undefined;
  }
  if (typeof id !== 'string' || !id.trim() || typeof checksum !== 'string' || !checksum.trim()) {
    throw new Error(`Invalid document reference in ${field}`);
  }
  return { id, checksum };
}

/** Collects references from the submitted data before Form.io can discard or transform values. */
export function collectDocumentReferences(
  components: FormComponent[],
  data: Record<string, unknown>,
): DocumentReference[] {
  const references: DocumentReference[] = [];

  function visit(definitions: FormComponent[], scope: Record<string, unknown>) {
    for (const component of definitions) {
      const { key, type, components: children, columns, rows } = component;
      const value = Object.hasOwn(scope, key) ? scope[key] : undefined;
      if (
        isFileComponent(type) &&
        (component.storageProvider === 'digital-document-service' ||
          component.url === '/documents' ||
          component.url === '/documents/')
      ) {
        if (value === undefined || value === null || value === '') {
          continue;
        }
        for (const entry of Array.isArray(value) ? value : [value]) {
          const file = asRecord(entry);
          if (!file) {
            throw new Error(`Invalid document reference in ${key}`);
          }
          const outer = readPair(file, key);
          const metadata = asRecord(file.data);
          if (file.data != null && !metadata) {
            throw new Error(`Invalid document reference in ${key}`);
          }
          const inner = metadata && readPair(metadata, key);
          if (outer && inner && (outer.id !== inner.id || outer.checksum !== inner.checksum)) {
            throw new Error(`Conflicting document references in ${key}`);
          }
          const reference = outer ?? inner;
          if (!reference) {
            throw new Error(`Invalid document reference in ${key}`);
          }
          references.push(reference);
        }
      }

      for (const column of columns ?? []) {
        visit(column.components, scope);
      }
      if (Array.isArray(rows)) {
        for (const cell of rows.flat()) {
          visit(cell.components, scope);
        }
      }
      if (children?.length) {
        // Layout components share their parent scope. The existing validator also accepts
        // flattened child keys, so inspect both that representation and grouped form data.
        visit(children, scope);
        for (const row of Array.isArray(value) ? value : [value]) {
          const nested = asRecord(row);
          if (nested) {
            visit(children, nested);
          }
        }
      }
    }
  }

  visit(components, data);
  return references;
}
