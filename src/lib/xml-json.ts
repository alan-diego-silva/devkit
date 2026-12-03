import { XMLBuilder, XMLParser, XMLValidator } from 'fast-xml-parser';

export interface XmlToJsonOptions {
  /** Keep attributes as "@_name" keys. */
  attributes: boolean;
  /** Turn "42" and "true" into numbers and booleans. */
  parseValues: boolean;
}

export function xmlToJson(xml: string, o: XmlToJsonOptions): unknown {
  const check = XMLValidator.validate(xml);
  if (check !== true) throw new Error(`Line ${check.err.line}, column ${check.err.col}: ${check.err.msg}`);
  const parser = new XMLParser({
    ignoreAttributes: !o.attributes,
    attributeNamePrefix: '@_',
    textNodeName: '#text',
    parseTagValue: o.parseValues,
    parseAttributeValue: o.parseValues,
    trimValues: true,
    ignoreDeclaration: true,
    commentPropName: false,
  });
  return parser.parse(xml);
}

const NAME_START = /^[A-Za-z_]/;

/** Build XML from JSON. Several top-level keys or a top-level array get wrapped in `root`. */
export function jsonToXml(value: unknown, root = 'root'): string {
  if (value === null || typeof value !== 'object') throw new Error('Top level must be an object or array');
  const needsRoot = Array.isArray(value) || Object.keys(value).length !== 1;
  const data = needsRoot ? { [root]: Array.isArray(value) ? { item: value } : value } : value;
  const badKey = findBadKey(data);
  if (badKey !== null) throw new Error(`"${badKey}" is not a valid XML element name`);
  const builder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    textNodeName: '#text',
    format: true,
    indentBy: '  ',
    suppressEmptyNode: true,
    // Write paid="true", not a bare `paid`, which is not valid XML.
    suppressBooleanAttributes: false,
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n${String(builder.build(data)).trim()}\n`;
}

function findBadKey(v: unknown): string | null {
  if (Array.isArray(v)) {
    for (const item of v) {
      const bad = findBadKey(item);
      if (bad !== null) return bad;
    }
    return null;
  }
  if (v && typeof v === 'object') {
    for (const [k, child] of Object.entries(v)) {
      if (!k.startsWith('@_') && k !== '#text' && (!NAME_START.test(k) || /[\s<>&"']/.test(k))) return k;
      const bad = findBadKey(child);
      if (bad !== null) return bad;
    }
  }
  return null;
}
