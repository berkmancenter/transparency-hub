import { Metadata } from "next";
import CodeBlock from "@/components/ui/api_docs/CodeBlock";
import { Code, DocLink, Endpoint, H2, List, P, ParamList } from "@/components/ui/api_docs/DocContent";
import { API_BASE_URL, API_DOCS_ROOT } from "@/components/ui/api_docs/apiDocsConfig";

export const metadata: Metadata = {
  title: "API Info: Archive Stats | Transparency Hub",
  description: "Get archive-wide totals and the list of policy types from the Transparency Hub API.",
};

export default function ApiStats() {
  return (
    <>
      <Endpoint path="/api/v1/stats">
        <P>Totals for the whole archive, plus every policy type it contains.</P>
      </Endpoint>

      <H2>When to use it</H2>
      <List>
        <li>Finding the exact policy type keys to pass to other endpoints, such as <Code>cookie_policy</Code> or <Code>ai_principles</Code>.</li>
        <li>Seeing which policy types are widely tracked, and so suit comparisons across many platforms, and which are rare.</li>
        <li>Reporting the size and date coverage of the archive, for example in the methods section of a paper.</li>
      </List>

      <H2>Parameters</H2>
      <P>This endpoint takes no parameters.</P>

      <H2>Example</H2>
      <CodeBlock title="Get archive stats" code={`curl "${API_BASE_URL}/stats"`} />
      <CodeBlock
        title="Response (shortened)"
        language="json"
        code={`
{
  "platform_count": 671,
  "capture_count": 8120,
  "first_capture": "2002-06-21",
  "last_capture": "2026-12-01",
  "policy_types": [
    { "key": "privacy_policy", "capture_count": 3404, "platform_count": 655 },
    { "key": "terms_of_service", "capture_count": 2519, "platform_count": 538 },
    { "key": "community_guidelines", "capture_count": 894, "platform_count": 123 },
    ...
  ]
}
`}
      />

      <H2>Response fields</H2>
      <ParamList params={[
        { name: "platform_count", type: "integer", description: "Number of platforms in the archive." },
        { name: "capture_count", type: "integer", description: "Number of policy captures across all platforms." },
        {
          name: "first_capture",
          type: "date or null",
          description: "Date of the oldest capture. Captures recovered from the Internet Archive's Wayback Machine can predate the project itself.",
        },
        { name: "last_capture", type: "date or null", description: "Date of the most recent capture." },
        {
          name: "policy_types",
          type: "array",
          description: <>
            One entry per policy type, most widely tracked first. Each has a <Code>key</Code>, the
            number of captures of that type (<Code>capture_count</Code>) and the number of platforms with at least
            one capture of it (<Code>platform_count</Code>). Pass a key to the <Code>policy</Code> parameter
            of <DocLink href={`${API_DOCS_ROOT}/platforms`}>/platforms</DocLink>, <DocLink href={`${API_DOCS_ROOT}/captures`}>/captures</DocLink> or <DocLink href={`${API_DOCS_ROOT}/changes`}>/changes</DocLink>.
          </>,
        },
      ]} />
    </>
  );
}
