import { unstable_cache } from 'next/cache';
import { connectToDatabase } from './mongodb';
import { DocumentFormat, Platform, Document as PolicyDocument } from '@/components/src/types';

const WAYBACK_URL = 'https://web.archive.org/web/';
// A capture's formats can carry different original_urls (e.g. a linked PDF vs. the
// page itself); prefer the webpage snapshot over binary/derived formats when picking
// the one URL to send a viewer to on Wayback.
const DOMINANT_FORMAT_ORDER = ['html', 'txt', 'warc.json', 'warc.gz', 'wacz', 'pdf'];

type DocumentIndex = Record<string, Record<string, Record<string, string>>>;
type WaybackIndex = Record<string, Record<string, string>>;

// The engine stores original_url as a list since multi-URL doc types; older records
// still hold a plain string. Either way, the first URL is the one to link to.
function firstUrl(url: string | string[] | undefined): string | undefined {
  return Array.isArray(url) ? url[0] : url;
}

// Records are written by an external engine, so don't trust their shape: a
// missing or malformed formats field becomes {} and non-object entries are
// skipped, rather than failing the whole page or API response
export function safeFormats(formats: unknown): Record<string, Partial<DocumentFormat>> {
  if (!formats || typeof formats !== 'object' || Array.isArray(formats)) return {};
  return Object.fromEntries(
    Object.entries(formats as Record<string, unknown>)
      .filter((entry): entry is [string, Partial<DocumentFormat>] => typeof entry[1] === 'object' && entry[1] !== null),
  );
}

// Files are stored as <public_url>.<extension>; if an entry has no extension,
// its format name is the extension (they match for every format in use)
export function formatExtension(format: string, entry: Partial<DocumentFormat>): string {
  return typeof entry.extension === 'string' && entry.extension ? entry.extension : format;
}

function formatDate(date: Date): string {
  const d = new Date(date);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;
}

function buildDocumentIndex(documents: PolicyDocument[], typeMapping: Record<string, string>): DocumentIndex {
  return documents.reduce<DocumentIndex>((index, doc) => {
    const { date_fetched, public_url, formats } = doc;
    const type = typeMapping[doc.type] || doc.type;
    const date = formatDate(date_fetched);

    if (!index[type]) index[type] = {};
    if (!index[type][date]) index[type][date] = {};

    Object.entries(safeFormats(formats)).forEach(([format, entry]) => {
      index[type][date][format] = `${public_url}.${formatExtension(format, entry)}`;
    });

    return index;
  }, {});
}

// The Wayback Machine link for a capture, built from its dominant format's original_url
export function getWaybackUrl(doc: Pick<PolicyDocument, 'date_fetched' | 'formats'>): string | undefined {
  // Older or partial records may lack formats entirely; treat that as no URL
  const formats = safeFormats(doc.formats);
  // UTC, so the Wayback timestamp matches the capture's date everywhere else
  const date_fetched = new Date(doc.date_fetched);
  const url_date = `${date_fetched.getUTCFullYear()}${String(date_fetched.getUTCMonth() + 1).padStart(2, '0')}${String(date_fetched.getUTCDate()).padStart(2, '0')}000000`;

  const dominantFormat = DOMINANT_FORMAT_ORDER.find((format) => firstUrl(formats[format]?.original_url))
    ?? Object.keys(formats).find((format) => firstUrl(formats[format]?.original_url));
  const original_url = dominantFormat ? firstUrl(formats[dominantFormat]?.original_url) : undefined;
  if (!original_url) return undefined;

  const isWaybackUrl = original_url.match(/web\.archive\.org/);
  return isWaybackUrl ? original_url : `${WAYBACK_URL}${url_date}/${original_url}`;
}

function buildWaybackIndex(documents: PolicyDocument[], typeMapping: Record<string, string>): WaybackIndex {
  return documents.reduce<WaybackIndex>((index, doc) => {
    const waybackUrl = getWaybackUrl(doc);
    if (!waybackUrl) return index;

    const type = typeMapping[doc.type] || doc.type;
    if (!index[type]) index[type] = {};
    index[type][formatDate(doc.date_fetched)] = waybackUrl;
    return index;
  }, {});
}

export async function getPlatformData(platformName: string): Promise<{
  company: Platform;
  index: DocumentIndex;
  waybackIndex: WaybackIndex;
} | null> {
  const dbConnection = await connectToDatabase();
  if (!dbConnection?.database) return null;

  const { database } = dbConnection;
  const company = await database
  .collection<Platform>('companies')
  .findOne({ name: platformName });
  
  if (!company) return null;

  const documents = await database
    .collection<PolicyDocument>('documents_v2')
    .find({ company_id: company._id.toString() })
    .toArray();

  const typeMapping: Record<string, string> = {};
  Object.keys(company.doc_urls).forEach(displayName => {
    typeMapping[displayName.toLowerCase().replace(/\s+/g, '_')] = displayName;
  });

  return {
    company,
    index: buildDocumentIndex(documents, typeMapping),
    waybackIndex: buildWaybackIndex(documents, typeMapping),
  };
}

// Shared by the platform and policy document pages so they hit the same cache entry
export const getCachedPlatformData = unstable_cache(
  async (platformName: string) => getPlatformData(platformName),
  ['platform-data'],
  { revalidate: 300 } // same as your old s-maxage=300
);