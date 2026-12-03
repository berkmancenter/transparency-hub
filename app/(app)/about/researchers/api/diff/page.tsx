import { Metadata } from "next";
import CodeBlock from "@/components/ui/api_docs/CodeBlock";
import { Code, DocLink, Endpoint, H2, H3, List, Note, P, ParamList } from "@/components/ui/api_docs/DocContent";
import { API_BASE_URL, API_DOCS_ROOT } from "@/components/ui/api_docs/apiDocsConfig";

export const metadata: Metadata = {
  title: "API Info: Diffs | Transparency Hub",
  description: "Get word counts, topic changes and the text diff between two policy captures with the Transparency Hub API.",
};

export default function ApiDiff() {
  return (
    <>
      <Endpoint path="/api/v1/diff">
        <P>
          What changed between two captures of a policy: how many words were added and removed, which privacy
          topics appeared or disappeared, and the full text diff. This is the data behind
          the <DocLink href="/comparison_tool">Comparison Tool</DocLink>.
        </P>
      </Endpoint>

      <H2>When to use it</H2>
      <List>
        <li>Measuring the size of each revision in a policy&apos;s history, using the word counts.</li>
        <li>Tracking when topics such as data sharing or cookie usage were added to or removed from a policy.</li>
        <li>Comparing a policy at the start and end of a study period, even when there were several captures in between.</li>
        <li>Showing exactly which text changed, for close reading or to present in your own tool.</li>
      </List>

      <H2>Choosing a change</H2>
      <P>There are two ways to pick the change you want.</P>
      <H3>By id</H3>
      <P>
        Pass the <Code>id</Code> of a change from <DocLink href={`${API_DOCS_ROOT}/changes`}>/changes</DocLink>. This
        is the most precise option and the natural next step after listing changes.
      </P>
      <H3>By platform, policy and dates</H3>
      <P>
        Pass a platform and policy, and optionally the dates to compare. The archive stores a diff for nearly
        every pair of captures of a policy, not only consecutive ones, and the API returns the pair that best
        matches your dates:
      </P>
      <List>
        <li><span className="font-bold">No dates:</span> the most recent change between consecutive captures.</li>
        <li><span className="font-bold">from and to:</span> the pair whose older capture is closest to <Code>from</Code> and whose newer capture is closest to <Code>to</Code>.</li>
        <li><span className="font-bold">from only:</span> the change from the capture closest to <Code>from</Code> to the capture right after it.</li>
        <li><span className="font-bold">to only:</span> the change into the capture closest to <Code>to</Code> from the capture right before it.</li>
      </List>
      <P>
        Captures rarely fall exactly on the dates you ask for, so check <Code>from_date</Code> and <Code>to_date</Code> in
        the response to see which captures were compared.
      </P>

      <H2>Parameters</H2>
      <ParamList params={[
        {
          name: "id",
          type: "text",
          required: false,
          description: <>A change id from /changes. When given, <Code>platform</Code>, <Code>policy</Code>, <Code>from</Code> and <Code>to</Code> are ignored.</>,
          useWhen: "You already have the change from /changes.",
        },
        {
          name: "platform",
          type: "text",
          required: false,
          description: <>The platform&apos;s name, in any letter case. Required when <Code>id</Code> is not given.</>,
        },
        {
          name: "policy",
          type: "policy type",
          required: false,
          description: <>A single policy type, as a key or display name. Required when <Code>id</Code> is not given.</>,
        },
        {
          name: "from",
          type: "date",
          required: false,
          description: "The date of the older version to compare.",
          useWhen: "Comparing from the start of a study period, or from just before an event.",
        },
        {
          name: "to",
          type: "date",
          required: false,
          description: "The date of the newer version to compare.",
          useWhen: "Comparing up to the end of a study period, or to just after an event.",
        },
        {
          name: "include_diff",
          type: "true or false",
          required: false,
          defaultValue: "true",
          description: <>Set to false to leave out the <Code>diff</Code> array and return only the summary. Diffs of long policies can run to thousands of segments.</>,
          useWhen: "You only need word counts and topics, for example when measuring every change in a revision history.",
        },
      ]} />

      <H2>Examples</H2>
      <CodeBlock
        title="Summary of a change from /changes"
        code={`
curl -G "${API_BASE_URL}/diff" \\
  --data-urlencode "id={{change_id}}" \\
  --data-urlencode "include_diff={{include_diff}}"
`}
      />
      <CodeBlock
        title="Compare a policy between two dates"
        code={`
curl -G "${API_BASE_URL}/diff" \\
  --data-urlencode "platform={{platform}}" \\
  --data-urlencode "policy={{policy}}" \\
  --data-urlencode "from={{from}}" \\
  --data-urlencode "to={{to}}"
`}
      />
      <CodeBlock
        title="Python: measure every change in a policy's history"
        language="python"
        code={`
import requests

BASE = "${API_BASE_URL}"

changes = requests.get(f"{BASE}/changes", params={
    "platform": "{{platform}}",
    "policy": "{{policy}}",
    "order": "asc",
    "limit": 500,
}).json()["results"]

for change in changes:
    if change["id"] is None:
        continue
    diff = requests.get(f"{BASE}/diff", params={
        "id": change["id"],
        "include_diff": "false",
    }).json()
    print(diff["from_date"], "->", diff["to_date"],
          "+" + str(diff["words_added"]), "-" + str(diff["words_removed"]))
`}
      />
      <CodeBlock
        title="Response (shortened)"
        language="json"
        code={`
{
  "id": "6a206760dfe42d7fbcaf4ff9",
  "platform": "Signal",
  "policy": "Privacy Policy",
  "policy_key": "privacy_policy",
  "from_date": "2023-04-02",
  "to_date": "2025-01-03",
  "diff_url": "https://storage.googleapis.com/transparency_hub_documents/changes/6772ca874b443c7c16d5b238/privacy_policy/1680447227-1735934760.CHANGES.json",
  "words_added": 133,
  "words_removed": 48,
  "topics_added": ["Data Sharing"],
  "topics_removed": [],
  "diff": [
    { "text": "Signal >> Terms of Service & Privacy Policy ", "status": "added" },
    { "text": "Get Signal Help Blog Developers Careers Donate ", "status": "unchanged" },
    { "text": "____ ", "status": "removed" },
    ...
  ]
}
`}
      />

      <H2>Response fields</H2>
      <ParamList params={[
        { name: "id", type: "text", description: "The change's id." },
        { name: "platform, policy, policy_key", type: "text", description: "Which platform and policy were compared." },
        { name: "from_date", type: "date", description: "Date of the older capture compared." },
        { name: "to_date", type: "date", description: "Date of the newer capture compared." },
        { name: "diff_url", type: "text", description: "Direct link to the stored diff file." },
        { name: "words_added", type: "integer", description: "Number of words in text present only in the newer capture." },
        { name: "words_removed", type: "integer", description: "Number of words in text present only in the older capture." },
        {
          name: "topics_added",
          type: "array of text",
          description: "Privacy topics, such as Data Sharing or Cookie Usage, flagged as added in the newer version.",
        },
        {
          name: "topics_removed",
          type: "array of text",
          description: "Privacy topics flagged as removed from the older version. A topic can appear in both lists when the passages about it were rewritten.",
        },
        {
          name: "diff",
          type: "array",
          description: <>
            The text of both versions as segments in document order, each with its <Code>text</Code> and
            a <Code>status</Code> of <Code>added</Code>, <Code>removed</Code> or <Code>unchanged</Code>. Joining the unchanged
            and added segments gives the newer text; joining the unchanged and removed segments gives the older text.
            Left out when <Code>include_diff=false</Code>.
          </>,
        },
      ]} />
      <Note>
        Word counts include every text difference between the captures, including page navigation and differences
        in how text was extracted. Large counts are worth confirming by reading the diff or viewing the change in
        the <DocLink href="/comparison_tool">Comparison Tool</DocLink>.
      </Note>
    </>
  );
}
