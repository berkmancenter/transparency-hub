import { Metadata } from "next";
import CodeBlock from "@/components/ui/api_docs/CodeBlock";
import { Code, DocLink, Endpoint, H2, List, P, ParamList } from "@/components/ui/api_docs/DocContent";
import { API_BASE_URL, API_DOCS_ROOT } from "@/components/ui/api_docs/apiDocsConfig";

export const metadata: Metadata = {
  title: "API Info: Platform Details | Transparency Hub",
  description: "Get one platform's policies, capture counts and date coverage from the Transparency Hub API.",
};

export default function ApiPlatform() {
  return (
    <>
      <Endpoint path="/api/v1/platform">
        <P>
          One platform&apos;s metadata, with a summary of every policy type archived for it: how many captures
          exist and the dates of the first and last.
        </P>
      </Endpoint>

      <H2>When to use it</H2>
      <List>
        <li>Checking what is available for a platform before downloading anything: which policies, how many versions and over what period.</li>
        <li>Picking a study window that every policy you compare is covered for, using each policy&apos;s first and last capture dates.</li>
        <li>Finding policies that were archived in the past but are no longer tracked, which /platforms does not list.</li>
      </List>

      <H2>Parameters</H2>
      <ParamList params={[
        {
          name: "name",
          type: "text",
          required: true,
          description: <>The platform&apos;s name, in any letter case. Use <DocLink href={`${API_DOCS_ROOT}/platforms`}>/platforms</DocLink> to find it if unsure.</>,
        },
      ]} />

      <H2>Example</H2>
      <CodeBlock
        title="Get a platform's policy summary"
        code={`
curl -G "${API_BASE_URL}/platform" \\
  --data-urlencode "name={{platform}}"
`}
      />
      <CodeBlock
        title="Response (shortened)"
        language="json"
        code={`
{
  "name": "Signal",
  "url": "https://signal.org/",
  "metadata": { "sns_type": "messaging", "year_launched": 2014, "provider": "signal technology foundation", "status": "Active" },
  "capture_count": 24,
  "first_capture": "2018-06-22",
  "last_capture": "2026-11-07",
  "policies": [
    {
      "name": "Privacy Policy",
      "key": "privacy_policy",
      "tracked": true,
      "sources": [
        { "name": "Privacy Policy", "urls": ["https://signal.org/legal/#privacy-policy"] }
      ],
      "capture_count": 10,
      "first_capture": "2018-06-22",
      "last_capture": "2026-02-26"
    },
    ...
  ]
}
`}
      />

      <H2>Response fields</H2>
      <P>
        The response has the same <Code>name</Code>, <Code>url</Code> and <Code>metadata</Code> as
        a <DocLink href={`${API_DOCS_ROOT}/platforms`}>/platforms</DocLink> result, plus:
      </P>
      <ParamList params={[
        { name: "capture_count", type: "integer", description: "Total captures across all of the platform's policies." },
        { name: "first_capture", type: "date or null", description: "Date of the platform's oldest capture, or null if it has none yet." },
        { name: "last_capture", type: "date or null", description: "Date of the platform's newest capture." },
        {
          name: "policies",
          type: "array",
          description: <>
            One entry per policy type, currently tracked policies first. Each has
            a <Code>name</Code>, <Code>key</Code>, <Code>sources</Code>, its
            own <Code>capture_count</Code>, <Code>first_capture</Code> and <Code>last_capture</Code>,
            and <Code>tracked</Code>.
          </>,
        },
        {
          name: "policies[].tracked",
          type: "boolean",
          description: <>
            <Code>false</Code> for policy types that have captures in the archive but are no longer collected,
            for example because the platform retired the document. Their captures are still available
            through <DocLink href={`${API_DOCS_ROOT}/captures`}>/captures</DocLink>. A tracked policy
            with a <Code>capture_count</Code> of 0 has been added but not captured yet.
          </>,
        },
      ]} />
    </>
  );
}
