'use client';
import Link from "next/link";
import { useEffect, useState } from "react";
import { API_BANNER_DISMISSED_CLASS, API_BANNER_STORAGE_KEY } from "./apiBannerConfig";

export default function ApiAnnouncementBanner() {
  const [dismissed, setDismissed] = useState(false);

  // The pre-paint script and CSS already hide the banner for visitors who closed
  // it; checking here as well keeps it hidden if that CSS is missing or stale
  useEffect(() => {
    try {
      if (localStorage.getItem(API_BANNER_STORAGE_KEY)) setDismissed(true);
    } catch {
      // Storage blocked: show the banner
    }
  }, []);

  // Visitors who open the docs from the banner have seen the announcement,
  // so following the link dismisses it too
  function dismiss() {
    setDismissed(true);
    document.documentElement.classList.add(API_BANNER_DISMISSED_CLASS);
    try {
      localStorage.setItem(API_BANNER_STORAGE_KEY, "1");
    } catch {
      // Storage can be blocked; the banner then stays hidden for this page view only
    }
  }

  if (dismissed) return null;

  return (
    <div
      id="api-announcement"
      role="region"
      aria-label="Announcement"
      className="relative z-20 w-full text-white bg-gradient-to-r from-[#0B4A61] to-[#2C6A80] border-b border-[#FFFFFF26] shadow-[0_2px_6px_rgba(0,0,0,0.3)]"
    >
      <div className="flex flex-row items-start sm:items-center gap-4 pl-6 pr-3 py-3">
        <p className="ASML_Text Paragraph flex-1 sm:text-center">
          <span className="font-bold">The Transparency Hub API is now open and public.</span>{" "}
          Query archived policies and their changes, free with no key required.{" "}
          <Link
            href="/about/researchers/api"
            onClick={dismiss}
            className="font-bold underline whitespace-nowrap hover:text-[#FFFFFFCC]"
          >
            Explore the API
            <img className="w-[6px] inline ml-1 mb-1" src="/Arrow_right_logomark.png" alt="" />
          </Link>
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss announcement"
          title="Dismiss"
          className="shrink-0 p-2 rounded-[4px] cursor-pointer hover:bg-[#FFFFFF33] focus-visible:outline-2 focus-visible:outline-white"
        >
          <img width={14} height={14} src="/close.svg" alt="" />
        </button>
      </div>
    </div>
  );
}
