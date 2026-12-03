import ApiDocsSideNav from "@/components/ui/api_docs/ApiDocsSideNav";
import ApiDocsHeader from "@/components/ui/api_docs/ApiDocsHeader";
import { CodeVariablesProvider } from "@/components/ui/api_docs/CodeVariables";

export default function ApiDocsLayout({ children }: { children: React.ReactNode }) {
  return (
    // The side nav hangs off the left edge outside the flow, so the content can
    // be centered on the page like the rest of the site (see .api-docs-content)
    <div className="relative bg-background flex-1">
      <aside className="hidden lg:block absolute inset-y-0 left-0 w-[min(25%,320px)] border-r border-[#FFFFFF80]">
        <ApiDocsSideNav />
      </aside>
      <div className="api-docs-content min-w-0 px-5 sm:px-6 lg:px-0 pt-6 lg:pt-12 flex flex-col gap-6">
        <ApiDocsHeader />
        <CodeVariablesProvider>
          <article className="flex flex-col gap-6">
            {children}
          </article>
        </CodeVariablesProvider>
      </div>
    </div>
  );
}
