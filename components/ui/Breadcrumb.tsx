import Link from "next/link";

export default function Breadcrumb({
  current_page,
  previous_page,
  link,
  trail = [],
  collapseTrailOnMobile = false,
  trnslt
} : {
  current_page: string,
  previous_page: string,
  link: string,
  // Extra linked levels between previous_page and current_page
  trail?: { label: string, link: string, trnslt?: "yes" | "no" }[],
  // On small screens, show the trail as a single "..." link to its last level
  collapseTrailOnMobile?: boolean,
  trnslt?: "yes" | "no"
}) {
  const lastCrumb = trail[trail.length - 1];
  return (
    <div className="flex flex-row flex-wrap gap-1 ASML_Text Paragraph">
      <Link className="!font-bold !underline" href={link}>{previous_page}</Link>
      /
      {collapseTrailOnMobile && lastCrumb && (
        <span className="contents sm:hidden">
          <Link className="!font-bold !underline" href={lastCrumb.link} aria-label={lastCrumb.label}>...</Link>
          /
        </span>
      )}
      {trail.map((crumb) => (
        <span key={crumb.link} className={collapseTrailOnMobile ? "hidden sm:contents" : "contents"}>
          <Link className="!font-bold !underline" href={crumb.link} translate={crumb.trnslt}>{crumb.label}</Link>
          /
        </span>
      ))}
      <span translate={trnslt}>{current_page}</span>
    </div>
  );
}
