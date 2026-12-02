import { Column, TableComponent, FormComponent, FormSubmission } from '#app/types/forms';
import * as _ from 'lodash';
import type { DeepReadonly } from '#app/types/utils';

export const isFileComponent = (type: string): boolean =>
  type === 'file' || type === 'fileLatest' || type === 'fileLegacy' || type === 'dataImport';

export const isTableComponent = (type: string): boolean =>
  type === 'table' || type === 'tableLatest' || type === 'tableLegacy';

export const isFieldsetComponent = (type: string): boolean => (
  type === 'fieldset' || type === 'fieldsetLatest' || type === 'fieldsetLegacy'
);

export const isColumnsComponent = (type: string): boolean => (
  type === 'columns' || type === 'columnsLatest' || type === 'columnsLegacy'
);

export const findComponents = <T = FormComponent>(
  formComponents: FormComponent[],
  cb: (value: T) => boolean,
): T[] | undefined => {
  const fc = (components: FormComponent[], predicate: (value: T) => boolean): T[] => {
    return _.flatMapDeep(components, (component: FormComponent) => {
      if (predicate(component as unknown as T)) {
        return component;
      }

      if ('columns' in component) {
        return _.flatMapDeep(component.columns, (column: Column) => {
          return column.components.map((columnComponent) => {
            if (predicate(columnComponent as unknown as T)) {
              return columnComponent;
            }

            if ('columns' in columnComponent) {
              return fc([columnComponent], predicate);
            }

            const nestedColumnComponents = _.get(columnComponent, 'components', []);
            if (nestedColumnComponents.length) {
              return fc(nestedColumnComponents, predicate);
            }

            return [];
          });
        });
      }

      if (isTableComponent(component.type)) {
        return _.flatMapDeep((component as unknown as TableComponent).rows, (rows) => {
          return rows.map((rowsComponents) => {
            return rowsComponents.components.map((columns) => {
              if (predicate(columns as unknown as T)) {
                return columns;
              }

              if ('rows' in columns) {
                return fc([columns], predicate);
              }

              const nestedTableComponents = _.get(columns, 'components', []);
              if (nestedTableComponents.length) {
                return fc(nestedTableComponents, predicate);
              }

              return [];
            });
          });
        });
      }

      const nestedComponents = _.get(component, 'components', []);
      if (nestedComponents.length) {
        return fc(nestedComponents, predicate);
      }

      return [];
    }) as unknown as T[];
  };

  const result = fc(formComponents, cb);
  return result.length ? result : undefined;
};

type Converter = (value: unknown, component: FormComponent) => unknown;

const addMissingKeys = (lookup: Map<string, FormComponent>, components: ReadonlyArray<FormComponent>): void => {
  components.forEach((component) => {
    if (!lookup.has(component.key)) {
      lookup.set(component.key, component);
    }
  });
};

// Resolution order: first level, then fieldsets (they have no data of their own), then tables, then columns.
const buildComponentLookup = (components: ReadonlyArray<FormComponent>): ReadonlyMap<string, FormComponent> => {
  const lookup = new Map<string, FormComponent>();
  addMissingKeys(lookup, components);
  addMissingKeys(
    lookup,
    components
      .filter((component) => isFieldsetComponent(component.type))
      .flatMap((fieldset) => _.get(fieldset, 'components', [])),
  );
  addMissingKeys(
    lookup,
    components
      .filter((component) => isTableComponent(component.type))
      .flatMap((table) => _.get(table, 'rows', []) as Array<FormComponent[]>)
      .flatMap((row) => row)
      .flatMap((cell) => _.get(cell, 'components', [])),
  );
  addMissingKeys(
    lookup,
    components
      .filter((component) => isColumnsComponent(component.type))
      .flatMap((columns) => _.get(columns, 'columns', []))
      .flatMap((column) => _.get(column, 'components', [])),
  );
  return lookup;
};

const convertWithLookup = (
  lookup: ReadonlyMap<string, FormComponent>,
  data: Readonly<Record<string, unknown>>,
  converter: Converter,
): Record<string, unknown> => {
  return _.mapValues(data, (value, key) => {
    const componentDefinition = lookup.get(key);
    if (!componentDefinition) {
      return value;
    }

    const convertedValue = converter(value, componentDefinition);
    const nestedComponents = _.get(componentDefinition, 'components', []) as Array<FormComponent>;
    if (nestedComponents.length && _.isArray(convertedValue)) {
      const nestedLookup = buildComponentLookup(nestedComponents);
      return convertedValue.map((nestedValue) => convertWithLookup(nestedLookup, nestedValue, converter));
    }

    return convertedValue;
  });
};

export const convertSubmissionData = (
  components: ReadonlyArray<FormComponent>,
  data: Readonly<Record<string, unknown>>,
  converter: Converter,
): Record<string, unknown> => convertWithLookup(buildComponentLookup(components), data, converter);

/** Returns a new submission; the input is never mutated, so callers need not clone it. */
export const convertSubmission = (
  components: ReadonlyArray<FormComponent>,
  formSubmission: DeepReadonly<FormSubmission>,
  converter: Converter,
): FormSubmission => {
  return {
    ...formSubmission,
    data: convertSubmissionData(components, formSubmission.data ?? {}, converter),
  };
};
