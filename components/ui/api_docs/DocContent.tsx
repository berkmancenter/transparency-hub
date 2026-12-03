import Link from "next/link";

// Typography for API docs pages, matching the For Researchers page
export function H2({ id, children }: { id?: string; children: React.ReactNode }) {
  return <h2 id={id} className="ASML_Heading !text-[32px]/[43px] !font-[900] pt-4 scroll-mt-6">{children}</h2>;
}

export function H3({ id, children }: { id?: string; children: React.ReactNode }) {
  return <h3 id={id} className="ASML_Heading !text-[28px]/[38px] !font-[700] pt-2 scroll-mt-6">{children}</h3>;
}

export function H4({ children }: { children: React.ReactNode }) {
  return <h4 className="ASML_Heading !text-[20px]/[32px] !font-bold">{children}</h4>;
}

export function P({ children }: { children: React.ReactNode }) {
  return <p className="ASML_Text Paragraph">{children}</p>;
}

export function List({ children }: { children: React.ReactNode }) {
  return <ul className="ASML_Text Paragraph list-disc pl-6 flex flex-col gap-2">{children}</ul>;
}

export function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="ASML_Code text-[0.9em] bg-[#FFFFFF1F] rounded-[4px] px-1 py-[1px] break-words" translate="no">
      {children}
    </code>
  );
}

export function DocLink({ href, children }: { href: string; children: React.ReactNode }) {
  const external = href.startsWith("http");
  return (
    <Link
      href={href}
      className="font-bold underline"
      {...(external && { target: "_blank", rel: "noopener noreferrer" })}
    >
      {children}
    </Link>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="ASML_Text Paragraph border-l-4 border-orchid-500 bg-[#FFFFFF0D] px-4 py-3 rounded-r-[8px]">
      {children}
    </div>
  );
}

export function Endpoint({ path, children }: { path: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-row flex-wrap items-center gap-3">
        <span className="ASML_Text Paragraph Bold bg-primary-blue rounded-[4px] px-2 py-0.5">GET</span>
        <code className="ASML_Code text-[18px] break-all" translate="no">{path}</code>
      </div>
      {children}
    </div>
  );
}

export type ParamSpec = {
  name: string;
  type: string;
  required?: boolean;
  defaultValue?: string;
  description: React.ReactNode;
  useWhen?: React.ReactNode;
};

// Stacked rather than tabular so long descriptions stay readable on phones
export function ParamList({ params }: { params: ParamSpec[] }) {
  return (
    <dl className="flex flex-col border-t border-[#FFFFFF4D]">
      {params.map((param) => (
        <div key={param.name} className="flex flex-col gap-2 py-4 border-b border-[#FFFFFF4D]">
          <dt className="flex flex-row flex-wrap items-center gap-x-3 gap-y-1">
            <code className="ASML_Code text-[17px] font-semibold" translate="no">{param.name}</code>
            <span className="ASML_Text Paragraph !text-[14px] text-[#FFFFFFB3]">{param.type}</span>
            {param.required !== undefined && (
              <span className={`ASML_Text Paragraph !text-[12px] !leading-[18px] uppercase tracking-wide rounded-[4px] px-2 border ${param.required ? "border-removed-red text-removed-red" : "border-[#FFFFFF80] text-[#FFFFFFB3]"}`}>
                {param.required ? "Required" : "Optional"}
              </span>
            )}
            {param.defaultValue !== undefined && (
              <span className="ASML_Text Paragraph !text-[14px] text-[#FFFFFFB3]">
                Default: <Code>{param.defaultValue}</Code>
              </span>
            )}
          </dt>
          <dd className="ASML_Text Paragraph flex flex-col gap-2">
            <div>{param.description}</div>
            {param.useWhen && (
              <div><span className="font-bold">Useful when: </span>{param.useWhen}</div>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
