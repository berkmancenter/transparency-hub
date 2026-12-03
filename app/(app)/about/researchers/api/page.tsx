import { Metadata } from "next";
import CodeBlock from "@/components/ui/api_docs/CodeBlock";
import { Code, DocLink, H2, H3, List, Note, P } from "@/components/ui/api_docs/DocContent";
import { API_BASE_URL, API_DOCS_ROOT } from "@/components/ui/api_docs/apiDocsConfig";

export const metadata: Metadata = {
  title: "API Info | Transparency Hub",
  description: "Use the Transparency Hub public API to query archived privacy policies, terms of service and other platform policies, and how they change over time.",
};

const ENDPOINTS = [
  { path: "/stats", href: "stats", summary: "Archive-wide totals and every policy type with how many platforms track it." },
  { path: "/platforms", href: "platforms", summary: "Search and filter the tracked platforms by name, category, provider or policy type." },
  { path: "/platform", href: "platform", summary: "One platform's policies with capture counts and the date range covered for each." },
  { path: "/captures", href: "captures", summary: "Every archived capture of a platform's policies, with download links for each file format." },
  { path: "/content", href: "content", summary: "The text or HTML of a single capture, chosen by date." },
  { path: "/changes", href: "changes", summary: "A feed of changes between consecutive captures, for one platform or the whole archive." },
  { path: "/diff", href: "diff", summary: "Word counts, topic changes and the line-by-line diff for one change." },
];

export default function ApiIntroduction() {
  return (
    <>
      <H2>About the API</H2>
      <P>
        The Transparency Hub archives the privacy policies, terms of service, community guidelines and other
        governing documents of hundreds of apps and online platforms, capturing each one repeatedly so that
        changes can be studied over time. The public API gives researchers, journalists and developers
        programmatic, read-only access to the same archive that powers the Policy Index and Comparison Tool.
      </P>
      <P>
        The API is free to use and needs no account or key. Requests are rate limited, though the limit is
        generous enough for ordinary research use (see <DocLink href={`${API_DOCS_ROOT}/conventions#rate-limits`}>rate
        limits</DocLink>). Every endpoint answers a <Code>GET</Code> request
        with JSON, and responses can be fetched from a browser, a script or any HTTP client. All endpoints
        live under one base URL:
      </P>
      <CodeBlock title="Base URL" language="text" code={API_BASE_URL} />

      <H2>Using the code samples</H2>
      <P>
        Values highlighted in code samples are editable. Click a highlighted value, such as a platform name
        or a date, and type to change it. Every sample that uses the same value updates with it, and your
        edits carry over as you move between pages of this documentation. The copy button copies the sample
        exactly as you have edited it, ready to paste into a terminal or script. Use <span className="font-bold">Reset values</span> to
        return a sample to its defaults.
      </P>
      <P>
        Command-line samples can be shown for <span className="font-bold">Linux</span>, <span className="font-bold">Windows</span> or <span className="font-bold">Mac</span>.
        Choosing one switches every command-line sample in this documentation, and your choice is remembered
        for future visits. Windows samples are written for PowerShell, which is built into Windows 10 and 11.
      </P>
      <CodeBlock
        title="Look up a platform"
        code={`
curl -G "${API_BASE_URL}/platform" \\
  --data-urlencode "name={{platform}}"
`}
      />
      <P>
        The samples use <Code>curl -G</Code> with <Code>--data-urlencode</Code>, which builds the query
        string for you and safely encodes spaces and punctuation, so values like <Code>Privacy Policy</Code> work
        as typed.
      </P>

      <H2>Endpoints</H2>
      <List>
        {ENDPOINTS.map((endpoint) => (
          <li key={endpoint.path}>
            <DocLink href={`${API_DOCS_ROOT}/${endpoint.href}`}>{endpoint.path}</DocLink>: {endpoint.summary}
          </li>
        ))}
      </List>
      <P>
        Before you start, read <DocLink href={`${API_DOCS_ROOT}/conventions`}>Conventions &amp; Errors</DocLink>.
        It covers the rules shared by every endpoint: how platforms, policy types and dates are written,
        how pagination works, and what an error looks like.
      </P>

      <H2>Common research workflows</H2>
      <H3>Build a corpus of policy text</H3>
      <P>
        Find the platforms you are interested in with <DocLink href={`${API_DOCS_ROOT}/platforms`}>/platforms</DocLink>,
        check which policies and date ranges are available with <DocLink href={`${API_DOCS_ROOT}/platform`}>/platform</DocLink>,
        then list captures with <DocLink href={`${API_DOCS_ROOT}/captures`}>/captures</DocLink> and download
        the <Code>txt</Code> files, or fetch individual documents with <DocLink href={`${API_DOCS_ROOT}/content`}>/content</DocLink>.
      </P>
      <CodeBlock
        title="Python: fetch a policy's text as of a date"
        language="python"
        code={`
import requests

BASE = "${API_BASE_URL}"

response = requests.get(f"{BASE}/content", params={
    "platform": "{{platform}}",
    "policy": "{{policy}}",
    "date": "{{date}}",
})
response.raise_for_status()
result = response.json()

print("Captured on", result["capture"]["date"])
print(result["content"][:500])
`}
      />
      <H3>Measure how a policy changed</H3>
      <P>
        List the changes to a policy with <DocLink href={`${API_DOCS_ROOT}/changes`}>/changes</DocLink>, then
        pass each change&apos;s <Code>id</Code> to <DocLink href={`${API_DOCS_ROOT}/diff`}>/diff</DocLink> to see how
        many words were added and removed, which privacy topics appeared or disappeared, and the exact text
        that changed. To compare two specific dates, such as the start and end of a study period, call /diff
        with <Code>from</Code> and <Code>to</Code> dates instead.
      </P>
      <H3>Monitor for new changes</H3>
      <P>
        Call <DocLink href={`${API_DOCS_ROOT}/changes`}>/changes</DocLink> without a platform and
        with <Code>since</Code> set to the date of your last check to get every change across the archive since then.
      </P>
      <CodeBlock
        title="JavaScript: changes across the archive since a date"
        language="javascript"
        code={`
const params = new URLSearchParams({
  since: "{{since}}",
  limit: "{{limit}}",
});

const response = await fetch("${API_BASE_URL}/changes?" + params);
const { total, results } = await response.json();

console.log(total + " changes since " + params.get("since"));
results.forEach((change) => {
  console.log(change.platform, change.policy, change.from_date, "->", change.to_date);
});
`}
      />

      <H2>Fair use</H2>
      <P>
        Responses are cached for five minutes, so repeating a request within that window is cheap, but please
        keep automated jobs to a modest request rate and use pagination rather than many parallel requests.
        Large files such as WARC archives are served directly from cloud storage through the download links
        the API returns.
      </P>
      <Note>
        Need bulk access to the full database for a formal research project, or want a platform or policy
        added to the archive? <DocLink href="https://forms.gle/zNYsAqTcJz2iPw3j9">Contact us</DocLink> or <DocLink href="https://docs.google.com/forms/d/e/1FAIpQLSd52zO1B0H5EvNv1P2favczcwV9N7X54eqSlvUxqsEvdkc8nA/viewform">request a new policy</DocLink>.
      </Note>
    </>
  );
}
