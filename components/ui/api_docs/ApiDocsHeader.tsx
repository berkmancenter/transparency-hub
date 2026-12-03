'use client';
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { API_DOCS_ROOT, API_DOC_PAGES } from "./apiDocsConfig";
import { normalizePath } from "./ApiDocsSideNav";
import { useDismiss } from "./useDismiss";

const MENU_SECTIONS = [
  { label: "Guides", pages: API_DOC_PAGES.filter((page) => !page.endpoint) },
  { label: "Endpoints", pages: API_DOC_PAGES.filter((page) => page.endpoint) },
];

// Mobile replacement for the side nav: a button showing the current page that
// opens a list of every page, grouped into guides and endpoints
function MobilePageMenu({ currentHref, currentTitle }: { currentHref: string; currentTitle: string }) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, container, trigger);

  // Close once a new page has loaded
  useEffect(() => close(), [currentHref, close]);

  return (
    <nav ref={container} aria-label="API documentation" className="relative lg:hidden">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full flex-row items-center justify-between gap-3 bg-[#FFFFFF] border border-primary-blue rounded-[8px] pl-4 pr-4 py-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orchid-500"
      >
        <span className="flex flex-col">
          <span className="ASML_Text !text-[12px] !leading-[16px] uppercase tracking-[0.08em] !text-[#4A4A4A]">API docs page</span>
          <span className="ASML_Text Paragraph Bold !text-text-black">{currentTitle}</span>
        </span>
        <svg
          width="12" height="7" viewBox="0 0 12 7" aria-hidden="true"
          className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="M0 0h12L6 7z" fill="#010B13" />
        </svg>
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute left-0 right-0 top-full mt-2 z-30 max-h-[70dvh] overflow-y-auto overscroll-contain rounded-[8px] border border-primary-blue bg-[#FFFFFF] py-2 shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
        >
          {MENU_SECTIONS.map((section, index) => (
            <div key={section.label} className={`py-1 ${index > 0 ? "border-t border-[#E2E2E2] mt-1 pt-2" : ""}`}>
              <p className="px-4 pb-1 ASML_Text !text-[12px] !leading-[16px] uppercase tracking-[0.08em] !text-[#4A4A4A]">
                {section.label}
              </p>
              <ul>
                {section.pages.map((page) => {
                  const current = page.href === currentHref;
                  return (
                    <li key={page.href}>
                      <Link
                        href={page.href}
                        aria-current={current ? "page" : undefined}
                        onClick={close}
                        className={`flex flex-row items-center justify-between gap-4 min-h-[48px] pl-4 pr-4 border-l-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orchid-500 ${current ? "border-primary-blue bg-[#E6EEF1]" : "border-transparent hover:bg-[#F2F2F2]"}`}
                      >
                        <span className={`ASML_Text Paragraph !text-text-black ${current ? "Bold" : ""}`}>{page.title}</span>
                        {page.endpoint && (
                          <span className="ASML_Code !text-[14px] !text-[#4A4A4A]" translate="no">{page.endpoint}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </nav>
  );
}

export default function ApiDocsHeader() {
  const pathname = normalizePath(usePathname());
  const current = API_DOC_PAGES.find((page) => page.href === pathname) ?? API_DOC_PAGES[0];

  return (
    <section className="flex flex-col gap-4">
      <Breadcrumb
        previous_page="For Researchers"
        link="/about/researchers"
        trail={[{ label: "API Info", link: API_DOCS_ROOT }]}
        collapseTrailOnMobile
        current_page={current.title}
      />
      <h1 className="ASML_Heading !text-[45px]/[62px]">API Info</h1>
      <h2 className="sr-only lg:not-sr-only ASML_Text !text-[28px]/[38px]">{current.title}</h2>
      <MobilePageMenu currentHref={current.href} currentTitle={current.title} />
      <div className="w-full h-[6px] bg-gradient-to-r from-ASML-blue via-ASML-purple to-ASML-red" />
    </section>
  );
}
