import { Metadata } from "next";
import CodeBlock from "@/components/ui/api_docs/CodeBlock";
import { Code, DocLink, Endpoint, H2, H3, List, Note, P, ParamList } from "@/components/ui/api_docs/DocContent";
import { API_BASE_URL, API_DOCS_ROOT } from "@/components/ui/api_docs/apiDocsConfig";

export const metadata: Metadata = {
  title: "API Info: Captures | Transparency Hub",
  description: "List archived policy captures and their download links with the Transparency Hub API.",
};

export default function ApiCaptures() {
  return (
    <>
      <Endpoint path="/api/v1/captures">
        <P>
          Lists the archived captures of one platform&apos;s policies, newest first by default. Each capture is a
          snapshot of a policy on a given date, with links to download it in every format it was saved in.
        </P>
      </Endpoint>

      <H2>When to use it</H2>
      <List>
        <li>Building a dataset of policy versions: list the captures, then download the <Code>txt</Code> files for text analysis or the <Code>html</Code> files to do your own text extraction.</li>
        <li>Getting web archive files (WARC/WACZ) to replay a policy page exactly as it appeared, for example to study its layout and presentation.</li>
        <li>Building a timeline of when a platform&apos;s policies were captured within a study period.</li>
      </List>

      <H2>Parameters</H2>
      <ParamList params={[
        {
          name: "platform",
          type: "text",
          required: true,
          description: "The platform's name, in any letter case.",
        },
        {
          name: "policy",
          type: "comma-separated policy types",
          required: false,
          description: "Only return captures of these policy types. Leave it out for every policy of the platform.",
          useWhen: "You only need some documents, such as the privacy policy and terms of service.",
        },
        {
          name: "since",
          type: "date",
          required: false,
          description: "Only return captures made on or after this date.",
          useWhen: "Limiting results to a study period, or fetching only captures added since your last download.",
        },
        {
          name: "until",
          type: "date",
          required: false,
          description: "Only return captures made on or before this date.",
          useWhen: "Ending a study period, for example at the date a law took effect.",
        },
        {
          name: "format",
          type: "text",
          required: false,
          description: <>
            Only return captures saved in this format. Formats are <Code>txt</Code>, <Code>html</Code>, <Code>pdf</Code>,
            {" "}<Code>warc</Code> (also matched by its file extension, <Code>wacz</Code>) and <Code>warc.json</Code>. Older
            captures may not have every format.
          </>,
          useWhen: <>You need one kind of file for every capture, such as <Code>format=txt</Code> for text analysis.</>,
        },
        {
          name: "order",
          type: "asc or desc",
          required: false,
          defaultValue: "desc",
          description: "Sort by capture date: desc for newest first, asc for oldest first.",
          useWhen: <>Processing versions in chronological order, with <Code>order=asc</Code>.</>,
        },
        {
          name: "limit",
          type: "integer, 1 to 500",
          required: false,
          defaultValue: "100",
          description: <>Page size. See <DocLink href={`${API_DOCS_ROOT}/conventions`}>pagination</DocLink>.</>,
        },
        {
          name: "offset",
          type: "integer",
          required: false,
          defaultValue: "0",
          description: "Number of results to skip.",
        },
      ]} />

      <H2>Examples</H2>
      <CodeBlock
        title="Captures of chosen policies within a date range"
        code={`
curl -G "${API_BASE_URL}/captures" \\
  --data-urlencode "platform={{platform}}" \\
  --data-urlencode "policy={{policies}}" \\
  --data-urlencode "since={{since}}" \\
  --data-urlencode "until={{until}}" \\
  --data-urlencode "order={{order}}"
`}
      />
      <CodeBlock
        title="Only captures that have a web archive file"
        code={`
curl -G "${API_BASE_URL}/captures" \\
  --data-urlencode "platform={{platform}}" \\
  --data-urlencode "format={{capture_format}}" \\
  --data-urlencode "limit={{limit}}"
`}
      />
      <CodeBlock
        title="Response (shortened)"
        language="json"
        code={`
{
  "total": 10,
  "limit": 100,
  "offset": 0,
  "results": [
    {
      "id": "69a0b5907a3fb2ee4d827d58",
      "platform": "Signal",
      "policy": "Privacy Policy",
      "policy_key": "privacy_policy",
      "date": "2026-02-26",
      "date_fetched": "2026-02-26T20:02:48.000Z",
      "wayback_url": "https://web.archive.org/web/20260226000000/https://signal.org/legal/#privacy-policy",
      "formats": {
        "txt": {
          "download_url": "https://storage.googleapis.com/transparency_hub_documents/6772ca874b443c7c16d5b238/privacy_policy/1772136168.txt",
          "original_urls": ["https://signal.org/legal/#privacy-policy"]
        },
        "html": { ... },
        "pdf": { ... },
        "warc": {
          "download_url": "https://storage.googleapis.com/transparency_hub_documents/6772ca874b443c7c16d5b238/privacy_policy/1772136168.wacz",
          "original_urls": ["https://signal.org/legal/#privacy-policy"]
        },
        "warc.json": { ... }
      }
    },
    ...
  ]
}
`}
      />

      <H2>Response fields</H2>
      <P>Each item in <Code>results</Code> has:</P>
      <ParamList params={[
        { name: "id", type: "text", description: "A unique id for the capture." },
        { name: "platform", type: "text", description: "The platform's name." },
        { name: "policy", type: "text", description: "The policy's display name." },
        { name: "policy_key", type: "text", description: "The policy type key." },
        { name: "date", type: "date", description: "The day the capture was made, in UTC." },
        { name: "date_fetched", type: "timestamp", description: "The exact time of the capture, in ISO 8601 format." },
        {
          name: "wayback_url",
          type: "text or null",
          description: "A link to the captured page on the Internet Archive's Wayback Machine for the capture date, which opens the Wayback Machine's nearest snapshot. For captures recovered from the Wayback Machine, this is the snapshot itself. Null when the original page URL is unknown.",
        },
        {
          name: "formats",
          type: "object",
          description: <>
            The files saved for this capture, keyed by format. Each has a <Code>download_url</Code> for
            the file and the <Code>original_urls</Code> it was captured from. If a capture&apos;s file
            information is missing, the capture is still listed, with an empty <Code>formats</Code> object and
            a <Code>wayback_url</Code> of null.
          </>,
        },
      ]} />

      <H3>Downloading files</H3>
      <P>
        Download links point straight to public cloud storage and need no API call. WARC/WACZ files are
        standard web archives, so any compatible replay tool can open them; for example, you can load one
        into <DocLink href="https://replayweb.page/">ReplayWeb.page</DocLink> in your browser.
      </P>
      <Note>
        To read a single version&apos;s text without handling files, <DocLink href={`${API_DOCS_ROOT}/content`}>/content</DocLink> returns
        it in the response.
      </Note>
    </>
  );
}
