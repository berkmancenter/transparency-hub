import { Metadata } from "next";
import CodeBlock from "@/components/ui/api_docs/CodeBlock";
import { Code, DocLink, H2, H3, List, P, ParamList } from "@/components/ui/api_docs/DocContent";
import { API_BASE_URL, API_DOCS_ROOT } from "@/components/ui/api_docs/apiDocsConfig";

export const metadata: Metadata = {
  title: "API Conventions & Errors | Transparency Hub",
  description: "Naming, date, pagination and error conventions shared by every Transparency Hub API endpoint.",
};

export default function ApiConventions() {
  return (
    <>
      <H2>Responses</H2>
      <P>
        Every endpoint returns JSON with <Code>Content-Type: application/json</Code>, except
        /content with <Code>raw=true</Code>, which returns plain text. Responses allow cross-origin requests
        (<Code>Access-Control-Allow-Origin: *</Code>), so you can call the API directly from a web page or notebook.
        Successful responses are cached at the edge for five minutes, so a capture or change added to the
        archive can take a few minutes to appear.
      </P>

      <H2 id="rate-limits">Rate limits</H2>
      <P>
        To keep the API available for everyone, requests are rate limited per client. The limit is relatively
        lax and ordinary research use, including paging through every result with the largest <Code>limit</Code>,
        should stay well under it. If you send requests too quickly you will get a <Code>429 Too Many Requests</Code> response;
        wait a little and retry, adding a short pause between requests if it keeps happening. Because successful
        responses are cached, repeating an identical request is cheap and the best way to re-read data you have
        already fetched.
      </P>

      <H2>Platform names</H2>
      <P>
        Platforms are identified by their name as shown in the Policy Index, such as <Code>Signal</Code> or <Code>ChatGPT</Code>.
        Matching is case-insensitive but otherwise exact, so <Code>signal</Code> works and <Code>Sig</Code> does
        not. If you are not sure of a name, search for it with <DocLink href={`${API_DOCS_ROOT}/platforms`}>/platforms?q=</DocLink>.
      </P>

      <H2>Policy types</H2>
      <P>
        Each policy type has a display name (<Code>Privacy Policy</Code>) and a key
        (<Code>privacy_policy</Code>). Anywhere a policy is accepted you can pass either: input is lowercased and
        spaces become underscores, so <Code>Privacy Policy</Code> and <Code>privacy_policy</Code> are equivalent.
        Responses include both, as <Code>policy</Code> and <Code>policy_key</Code>.
      </P>
      <P>
        Hyphens are part of the name and are kept as they are. A policy displayed as <Code>Anti-Spam Policy</Code> has
        the key <Code>anti-spam_policy</Code>, so <Code>anti_spam_policy</Code> will not find it. When in doubt, copy
        the <Code>key</Code> listed for the platform by <DocLink href={`${API_DOCS_ROOT}/platform`}>/platform</DocLink>.
      </P>
      <P>
        Parameters that accept several policies take a comma-separated list, for
        example <Code>policy=privacy_policy,terms_of_service</Code>. To see every policy type in the archive,
        call <DocLink href={`${API_DOCS_ROOT}/stats`}>/stats</DocLink>.
      </P>

      <H2>Dates</H2>
      <P>
        Dates are written as <Code>YYYY-MM-DD</Code> and read as whole days in UTC. Range filters include both
        ends: <Code>since=2024-01-01&amp;until=2024-12-31</Code> covers every capture made during 2024. Dates that
        do not exist, such as <Code>2024-02-31</Code>, are rejected rather than rolled over, and <Code>since</Code> must
        be on or before <Code>until</Code>.
      </P>
      <P>
        Responses give capture dates in the same format. Captures also include a
        full <Code>date_fetched</Code> timestamp for when you need the exact time.
      </P>

      <H2>Pagination</H2>
      <P>
        The list endpoints (/platforms, /captures and /changes) return results one page at a time, wrapped
        in the same envelope:
      </P>
      <CodeBlock
        title="Paginated response envelope"
        language="json"
        code={`
{
  "total": 40,
  "limit": 10,
  "offset": 0,
  "results": [ ... ]
}
`}
      />
      <ParamList params={[
        {
          name: "limit",
          type: "integer, 1 to 500",
          defaultValue: "100",
          description: "How many results to return in this page.",
          useWhen: "You want a small sample while exploring (a low limit), or fewer requests when downloading everything (500).",
        },
        {
          name: "offset",
          type: "integer, 0 or more",
          defaultValue: "0",
          description: "How many results to skip before this page starts.",
          useWhen: <>Fetching the next page: add the <Code>limit</Code> to the <Code>offset</Code> until it reaches <Code>total</Code>.</>,
        },
      ]} />
      <CodeBlock
        title="Python: download every page of results"
        language="python"
        code={`
import requests

BASE = "${API_BASE_URL}"
params = {"platform": "{{platform}}", "limit": 500, "offset": 0}
captures = []

while True:
    response = requests.get(f"{BASE}/captures", params=params)
    response.raise_for_status()
    page = response.json()
    captures.extend(page["results"])
    params["offset"] += page["limit"]
    if params["offset"] >= page["total"]:
        break

print(len(captures), "captures")
`}
      />
      <P>
        Results are sorted in a stable order, so paging through a result set gives every item once, provided
        the archive does not change while you are paging.
      </P>

      <H2>Other parameter types</H2>
      <List>
        <li>
          <span className="font-bold">True or false values</span> accept <Code>true</Code>, <Code>1</Code> or <Code>yes</Code>,
          and <Code>false</Code>, <Code>0</Code> or <Code>no</Code>, in any letter case.
        </li>
        <li>
          <span className="font-bold">Fixed choices</span>, such as <Code>order=asc</Code> or <Code>format=html</Code>, are
          case-insensitive. Any other value is rejected with a message listing the allowed choices.
        </li>
        <li>
          <span className="font-bold">Empty parameters</span>, such as <Code>since=</Code>, are treated as if they were
          left out.
        </li>
      </List>

      <H2>Errors</H2>
      <P>
        When a request fails, the response has an error status code and a JSON body with a message that
        explains what went wrong:
      </P>
      <CodeBlock
        title="Error response"
        language="json"
        code={`
{
  "error": "Parameter since must be a date in YYYY-MM-DD format"
}
`}
      />
      <H3>Status codes</H3>
      <ParamList params={[
        {
          name: "400",
          type: "Bad Request",
          description: "A parameter is missing or invalid, such as a required platform that was left out, a malformed date or a limit above 500. The message names the parameter.",
        },
        {
          name: "404",
          type: "Not Found",
          description: "The platform, change or capture you asked for does not exist, for example a misspelled platform name or a policy that has never been captured in the requested format.",
        },
        {
          name: "429",
          type: "Too Many Requests",
          description: "You have sent requests faster than the rate limit allows. Wait a little before retrying, and space out later requests.",
        },
        {
          name: "500",
          type: "Internal Server Error",
          description: "Something went wrong on our side. Retrying after a short wait usually helps. One exception: /diff returns a 500 with the message \"The stored diff file for this change is malformed\" when the change's diff file exists but cannot be read; retrying will not help, so try a neighboring change or let us know.",
        },
        {
          name: "502",
          type: "Bad Gateway",
          description: "The archive record exists, but its file could not be fetched from cloud storage (affects /content and /diff). Retry after a short wait.",
        },
      ]} />
    </>
  );
}
