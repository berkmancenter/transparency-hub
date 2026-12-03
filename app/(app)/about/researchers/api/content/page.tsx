import { Metadata } from "next";
import CodeBlock from "@/components/ui/api_docs/CodeBlock";
import { Code, DocLink, Endpoint, H2, List, Note, P, ParamList } from "@/components/ui/api_docs/DocContent";
import { API_BASE_URL, API_DOCS_ROOT } from "@/components/ui/api_docs/apiDocsConfig";

export const metadata: Metadata = {
  title: "API Info: Capture Content | Transparency Hub",
  description: "Fetch the text or HTML of an archived policy with the Transparency Hub API.",
};

export default function ApiContent() {
  return (
    <>
      <Endpoint path="/api/v1/content">
        <P>
          Returns the full text or HTML of one capture of a policy: the capture closest to the date you ask
          for, or the latest capture if you give no date.
        </P>
      </Endpoint>

      <H2>When to use it</H2>
      <List>
        <li>Reading what a policy said at a point in time, such as the day a regulation took effect, without first listing captures.</li>
        <li>Feeding policy text into analysis tools: <Code>raw=true</Code> returns only the text, ready to pipe into another program or save to a file.</li>
        <li>Fetching the current version of a policy for display or comparison in your own tool.</li>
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
          type: "policy type",
          required: true,
          description: "A single policy type, as a key or display name.",
        },
        {
          name: "date",
          type: "date",
          required: false,
          defaultValue: "today",
          description: <>
            Return the capture made closest to this date, whether before or after it. Check <Code>capture.date</Code> in
            the response to see which capture you got.
          </>,
          useWhen: "You want the version in force around a specific event. Leave it out for the latest version.",
        },
        {
          name: "format",
          type: "txt or html",
          required: false,
          defaultValue: "txt",
          description: <>
            <Code>txt</Code> returns the extracted policy text. <Code>html</Code> returns the page&apos;s HTML as captured.
            Only captures saved in the requested format are considered, so changing the format can change which capture is closest.
          </>,
          useWhen: <>Use <Code>html</Code> when you need headings, links or layout, or want to run your own text extraction.</>,
        },
        {
          name: "raw",
          type: "true or false",
          required: false,
          defaultValue: "false",
          description: <>
            When true, the response is just the document as plain text, instead of JSON that also describes the capture.
          </>,
          useWhen: "Saving a policy to a file or piping it into another command-line tool.",
        },
      ]} />

      <H2>Examples</H2>
      <CodeBlock
        title="A policy as of a date, with capture details"
        code={`
curl -G "${API_BASE_URL}/content" \\
  --data-urlencode "platform={{platform}}" \\
  --data-urlencode "policy={{policy}}" \\
  --data-urlencode "date={{date}}" \\
  --data-urlencode "format={{content_format}}"
`}
      />
      <CodeBlock
        title="Save the latest version to a file"
        code={`
curl -G "${API_BASE_URL}/content" \\
  --data-urlencode "platform={{platform}}" \\
  --data-urlencode "policy={{policy}}" \\
  --data-urlencode "raw={{raw}}" \\
  -o policy.txt
`}
      />
      <CodeBlock
        title="Response (shortened)"
        language="json"
        code={`
{
  "capture": {
    "id": "69a0b5907a3fb2ee4d827d58",
    "platform": "Signal",
    "policy": "Privacy Policy",
    "policy_key": "privacy_policy",
    "date": "2026-02-26",
    "date_fetched": "2026-02-26T20:02:48.000Z",
    "wayback_url": "https://web.archive.org/web/20260226000000/https://signal.org/legal/#privacy-policy",
    "formats": { ... }
  },
  "format": "txt",
  "content": "... Signal is designed to never collect or store any sensitive information ..."
}
`}
      />

      <H2>Response fields</H2>
      <ParamList params={[
        {
          name: "capture",
          type: "object",
          description: <>The capture the content came from, in the same shape as a <DocLink href={`${API_DOCS_ROOT}/captures`}>/captures</DocLink> result.</>,
        },
        { name: "format", type: "txt or html", description: "The format of content." },
        { name: "content", type: "text", description: "The full document." },
      ]} />
      <Note>
        A <Code>404</Code> means the platform has no capture of that policy in the requested format. Try the
        other format, or check the policy&apos;s captures with <DocLink href={`${API_DOCS_ROOT}/platform`}>/platform</DocLink>.
      </Note>
    </>
  );
}
