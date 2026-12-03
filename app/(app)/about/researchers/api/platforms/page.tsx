import { Metadata } from "next";
import CodeBlock from "@/components/ui/api_docs/CodeBlock";
import { Code, DocLink, Endpoint, H2, H3, List, P, ParamList } from "@/components/ui/api_docs/DocContent";
import { API_BASE_URL, API_DOCS_ROOT } from "@/components/ui/api_docs/apiDocsConfig";

export const metadata: Metadata = {
  title: "API Info: List Platforms | Transparency Hub",
  description: "Search and filter the platforms tracked by Transparency Hub through the public API.",
};

export default function ApiPlatforms() {
  return (
    <>
      <Endpoint path="/api/v1/platforms">
        <P>
          Lists the platforms in the archive, sorted by name, with each platform&apos;s metadata and the
          policies it tracks. All filters are optional and can be combined; a platform must match every filter
          you pass.
        </P>
      </Endpoint>

      <H2>When to use it</H2>
      <List>
        <li>Choosing a sample of platforms for a study, such as every dating app or every product from one company.</li>
        <li>Finding the exact name of a platform before calling the other endpoints.</li>
        <li>Finding platforms that track a particular kind of document, such as a children&apos;s privacy policy, for a comparison across platforms.</li>
      </List>

      <H2>Parameters</H2>
      <ParamList params={[
        {
          name: "q",
          type: "text",
          required: false,
          description: "Words to search for in platform names. Each word must appear somewhere in the name, in any letter case, so q=chat matches ChatGPT, Delta Chat and Achat Pro alike.",
          useWhen: "You know roughly what a platform is called but not its exact name in the archive.",
        },
        {
          name: "policy",
          type: "comma-separated policy types",
          required: false,
          description: <>Only return platforms that track every listed policy type. Accepts keys or display names, see <DocLink href={`${API_DOCS_ROOT}/conventions`}>policy types</DocLink>.</>,
          useWhen: <>Building a sample where every platform has the documents you plan to compare, for example <Code>policy=privacy_policy,community_guidelines</Code>.</>,
        },
        {
          name: "sns_type",
          type: "text",
          required: false,
          description: <>Only return platforms in this category. Must match the whole category name, in any letter case. Categories include <Code>socialization</Code>, <Code>ai chat</Code>, <Code>messaging</Code>, <Code>dating</Code>, <Code>health</Code>, <Code>streaming</Code>, <Code>ecommerce</Code> and <Code>gaming</Code>.</>,
          useWhen: "Studying one sector, such as how health apps describe data sharing.",
        },
        {
          name: "provider",
          type: "text",
          required: false,
          description: <>Only return platforms run by this company. Must match the whole provider name as stored in the platform&apos;s metadata, in any letter case, for example <Code>meta platforms</Code> or <Code>match group</Code>.</>,
          useWhen: "Comparing the policies of sibling products owned by the same company.",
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
        title="Search by name and category"
        code={`
curl -G "${API_BASE_URL}/platforms" \\
  --data-urlencode "q={{q}}" \\
  --data-urlencode "sns_type={{sns_type}}"
`}
      />
      <CodeBlock
        title="Platforms from one provider that track given policies"
        code={`
curl -G "${API_BASE_URL}/platforms" \\
  --data-urlencode "provider={{provider}}" \\
  --data-urlencode "policy={{policies}}" \\
  --data-urlencode "limit={{limit}}"
`}
      />
      <CodeBlock
        title="Response (shortened)"
        language="json"
        code={`
{
  "total": 5,
  "limit": 100,
  "offset": 0,
  "results": [
    {
      "name": "ChatGPT",
      "url": "https://chatgpt.com/overview/",
      "metadata": { "sns_type": "ai chat", "provider": "openai", "status": "Active" },
      "policies": [
        {
          "name": "Terms of Service",
          "key": "terms_of_service",
          "sources": [
            { "name": "Terms of Service", "urls": ["https://openai.com/policies/row-terms-of-use/"] }
          ]
        },
        ...
      ]
    },
    ...
  ]
}
`}
      />

      <H2>Response fields</H2>
      <P>Each item in <Code>results</Code> has:</P>
      <ParamList params={[
        { name: "name", type: "text", description: "The platform's name. Pass it as platform or name to the other endpoints." },
        { name: "url", type: "text", description: "The platform's home page." },
        {
          name: "metadata",
          type: "object or null",
          description: <>Descriptive fields when known: <Code>sns_type</Code> (category), <Code>provider</Code> (operating company), <Code>year_launched</Code> and <Code>status</Code>.</>,
        },
        {
          name: "policies",
          type: "array",
          description: <>The policies currently tracked for the platform, each with a display <Code>name</Code>, a <Code>key</Code> and its <Code>sources</Code>: the live URLs the archive captures it from.</>,
        },
      ]} />
      <H3>Next steps</H3>
      <P>
        The policies listed here are the ones currently tracked. To see capture counts and date ranges, and
        policies that were archived in the past but are no longer tracked,
        use <DocLink href={`${API_DOCS_ROOT}/platform`}>/platform</DocLink>.
      </P>
    </>
  );
}
