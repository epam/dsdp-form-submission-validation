import { describe, expect, it } from '@jest/globals';

import { collectDocumentReferences } from './document-references';

const defaults = { label: '', tableView: false };
const file = { ...defaults, key: 'attachment', type: 'fileLatest', url: '/documents' };
const valid = { id: 'document', checksum: 'checksum' };
const other = { id: 'other-document', checksum: 'other-checksum' };

describe('collectDocumentReferences', () => {
  it('checks every file in nested rows and accepts the supported reference shapes', () => {
    const schema = [{ ...defaults, key: 'rows', type: 'datagrid', components: [file] }];
    const data = {
      rows: [{ attachment: [valid, { data: other }] }, { attachment: [{ ...valid, data: valid }] }],
    };
    expect(collectDocumentReferences(schema, data)).toEqual([valid, other, valid]);
  });

  it('rejects an unchecked nested ID that could override the outer ID in BPMN', () => {
    expect(() =>
      collectDocumentReferences([file], {
        attachment: [valid, { ...valid, data: other }],
      }),
    ).toThrow('Conflicting document references');
  });

  it('rejects a malformed later file even when the first one is valid', () => {
    expect(() =>
      collectDocumentReferences([file], {
        attachment: [valid, { id: 'missing-checksum' }],
      }),
    ).toThrow('Invalid document reference');
  });

  it('accepts an empty optional attachment and ignores other storage types', () => {
    const base64 = { ...defaults, key: 'inline', type: 'file', storage: 'base64' };
    expect(
      collectDocumentReferences([file, base64], {
        attachment: [],
        inline: [{ url: 'data:text/plain;base64,YQ==' }],
      }),
    ).toEqual([]);
  });
});
