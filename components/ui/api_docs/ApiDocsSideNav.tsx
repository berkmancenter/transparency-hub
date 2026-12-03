'use client';
import Link from "next/link";
import { usePathname } from "next/navigation";
import { API_DOC_PAGES } from "./apiDocsConfig";

export function normalizePath(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

// Sticks to the top of the viewport and scrolls on its own only when the
// viewport is too short to show every page
export default function ApiDocsSideNav() {
  const pathname = normalizePath(usePathname());

  return (
    <nav
      aria-label="API documentation"
      className="sticky top-0 max-h-[100dvh] overflow-y-auto overscroll-contain custom-scrollbar pt-9 pb-6"
    >
      <ul className="flex flex-col px-11">
        {API_DOC_PAGES.map((page) => {
          const current = pathname === page.href;
          return (
            <li key={page.href} className="flex items-center min-h-[66px]">
              <Link
                href={page.href}
                aria-current={current ? "page" : undefined}
                className={`ASML_Text Paragraph Bold py-1 px-2 -mx-2 hover:bg-[#FFFFFF33] ${current ? "underline" : ""}`}
              >
                {page.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
