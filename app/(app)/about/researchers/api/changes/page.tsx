import { Metadata } from "next";
import CodeBlock from "@/components/ui/api_docs/CodeBlock";
import { Code, DocLink, Endpoint, H2, H3, List, Note, P, ParamList } from "@/components/ui/api_docs/DocContent";
import { API_BASE_URL, API_DOCS_ROOT } from "@/components/ui/api_docs/apiDocsConfig";

export const metadata: Metadata = {
  title: "API Info: Change Feed | Transparency Hub",
  description: "List changes between consecutive policy captures with the Transparency Hub API.",
};

export default function ApiChanges() {
  return (
    <>
      <Endpoint path="/api/v1/changes">
        <P>
          A feed of changes, newest first by default. Each change pairs a capture of a policy with the capture
          of the same policy just before it. Ask for one platform, or leave the platform out to get a feed
          across the whole archive.
        </P>
      </Endpoint>

      <H2>When to use it</H2>
      <List>
        <li>Monitoring the archive: poll with <Code>since</Code> set to your last check to see every policy that has been recaptured since.</li>
        <li>Building a revision history for a policy, version by version, to analyze with <DocLink href={`${API_DOCS_ROOT}/diff`}>/diff</DocLink>.</li>
        <li>Counting how often platforms revise a type of policy over a period, such as terms of service across the archive in a given year.</li>
      </List>

      <H2>Parameters</H2>
      <ParamList params={[
        {
          name: "platform",
          type: "text",
          required: false,
          description: "Only return changes for this platform, in any letter case. Leave it out for changes across every platform.",
          useWhen: "Following a single platform. Leave it out for an archive-wide feed.",
        },
        {
          name: "policy",
          type: "comma-separated policy types",
          required: false,
          description: "Only return changes to these policy types.",
          useWhen: <>Focusing on one kind of document, for example every <Code>terms_of_service</Code> change across the archive.</>,
        },
        {
          name: "since",
          type: "date",
          required: false,
          description: <>
            Only return changes whose newer capture was made on or after this date. The first change in range still
            compares against the capture just before <Code>since</Code>, so no change is cut off at the start of a period.
          </>,
          useWhen: "Polling for changes since your last check, or starting a study period.",
        },
        {
          name: "until",
          type: "date",
          required: false,
          description: "Only return changes whose newer capture was made on or before this date.",
          useWhen: "Ending a study period.",
        },
        {
          name: "order",
          type: "asc or desc",
          required: false,
          defaultValue: "desc",
          description: "Sort by the newer capture's date: desc for newest first, asc for oldest first.",
          useWhen: <>Replaying a policy&apos;s history in chronological order, with <Code>order=asc</Code>.</>,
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
        title="A policy's revision history, oldest first"
        code={`
curl -G "${API_BASE_URL}/changes" \\
  --data-urlencode "platform={{platform}}" \\
  --data-urlencode "policy={{policy}}" \\
  --data-urlencode "order={{order}}"
`}
      />
      <CodeBlock
        title="Every change across the archive since a date"
        code={`
curl -G "${API_BASE_URL}/changes" \\
  --data-urlencode "since={{since}}" \\
  --data-urlencode "limit={{limit}}"
`}
      />
      <CodeBlock
        title="Response (shortened)"
        language="json"
        code={`
{
  "total": 9,
  "limit": 100,
  "offset": 0,
  "results": [
    {
      "id": "6a206759dfe42d7fbcaf4fdf",
      "platform": "Signal",
      "policy": "Privacy Policy",
      "policy_key": "privacy_policy",
      "from_date": "2018-06-22",
      "to_date": "2019-04-01",
      "diff_url": "https://storage.googleapis.com/transparency_hub_documents/changes/6772ca874b443c7c16d5b238/privacy_policy/1529667005-1554092249.CHANGES.json"
    },
    ...
  ]
}
`}
      />

      <H2>Response fields</H2>
      <P>Each item in <Code>results</Code> has:</P>
      <ParamList params={[
        {
          name: "id",
          type: "text or null",
          description: <>Pass this to <DocLink href={`${API_DOCS_ROOT}/diff`}>/diff?id=</DocLink> to see what changed. It is null in the rare case that no diff was computed for this pair of captures.</>,
        },
        { name: "platform", type: "text", description: "The platform's name." },
        { name: "policy", type: "text", description: "The policy's display name." },
        { name: "policy_key", type: "text", description: "The policy type key." },
        { name: "from_date", type: "date", description: "Date of the older capture." },
        { name: "to_date", type: "date", description: "Date of the newer capture." },
        { name: "diff_url", type: "text or null", description: "Direct link to the stored diff file, in the archive's internal format. Most uses are better served by /diff." },
      ]} />

      <H3>Not every change is a revision</H3>
      <Note>
        A change is listed for every pair of consecutive captures, including captures where the policy text
        stayed the same. To find real revisions, call /diff for each change
        with <Code>include_diff=false</Code> and keep those where <Code>words_added</Code> or <Code>words_removed</Code> is
        above zero, or above a threshold that ignores minor edits such as an updated date.
      </Note>
    </>
  );
}
