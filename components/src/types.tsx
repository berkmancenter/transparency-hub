import { ObjectId } from "mongodb";

export type Platform = {
  _id: ObjectId | string;
  id: string;
  name: string;
  url: string;
  metadata?: {
    sns_type?: string;
    year_launched?: number;
    provider?: string;
    relatedCompanies?: string[];
  },
  // Keyed by policy display name. Current records hold a list of named sources;
  // older records may still hold a bare URL or list of URLs.
  doc_urls: {
    [key: string]: string | string[] | DocUrlSource[]
  };
};

export type DocUrlSource = {
  name: string;
  urls: string[];
};

export type UrlData = {
  id: string;
  company_id: string;
  document_name: string;
  url: string;
};

export type DocumentFormat = {
  extension: 'txt' | 'html' | 'pdf' | 'warc.gz' | 'warc.json' | 'wacz';
  original_url: string | string[];
};

export type Document = {
  _id: ObjectId;
  company_id: string;
  path: string;
  type: string;
  date_fetched: Date;
  public_url: string;
  formats: {
    [key: string]: DocumentFormat;
  };
};

// A record in the `changes` collection: a diff between two captures of one
// policy, with the diff JSON itself stored in GCS at public_url
export type PolicyChange = {
  _id: ObjectId;
  company_id: string;
  type: string;
  older_date_fetched: Date;
  newer_date_fetched: Date;
  public_url: string;
};

export type DocumentTableData = {
  id: string;
  type: string;
  formats: string[];
  urls: string[];
  paths: string[];
  archived: Date;
  original_url: string;
};

export type ProjectData = {
  _id: string;
  title: string;
  authors: string;
  description: string;
  link: string;
  image: string;
  img_title: string;
  img_alt: string;
}

export type DocumentIndex = Record<string, Record<string, Record<string, string>>>;
export type WaybackIndex = Record<string, Record<string, string>>;