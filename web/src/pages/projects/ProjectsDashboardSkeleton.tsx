import "@/pages/naskah-projects.css";

const ROW_WIDTHS = ["62%", "48%", "71%", "39%", "56%", "44%"];

/**
 * Placeholder in the shape of the project dashboard, shown while the project
 * list (or the page code) is still loading, so the layout does not jump when
 * the real table arrives.
 */
export function ProjectsDashboardSkeleton({ label }: { label: string }) {
  return (
    <section className="naskah-dashboard naskah-dashboard--loading" role="status" aria-label={label} aria-busy="true">
      <div className="naskah-dashboard-sidebar" aria-hidden>
        <span className="naskah-skeleton naskah-skeleton--button" />
        <div className="naskah-dashboard-filters">
          {[0, 1, 2, 3, 4].map((index) => (
            <span key={index} className="naskah-skeleton naskah-skeleton--filter" />
          ))}
        </div>
      </div>
      <div className="naskah-dashboard-main" aria-hidden>
        <div className="naskah-dashboard-header">
          <span className="naskah-skeleton naskah-skeleton--heading" />
          <span className="naskah-skeleton naskah-skeleton--search" />
        </div>
        <div className="naskah-skeleton-table">
          <div className="naskah-skeleton-row naskah-skeleton-row--head">
            <span className="naskah-skeleton" style={{ width: "18%" }} />
            <span className="naskah-skeleton" style={{ width: "60%" }} />
            <span className="naskah-skeleton" style={{ width: "70%" }} />
          </div>
          {ROW_WIDTHS.map((width, index) => (
            <div key={index} className="naskah-skeleton-row">
              <span className="naskah-skeleton" style={{ width }} />
              <span className="naskah-skeleton" style={{ width: "45%" }} />
              <span className="naskah-skeleton" style={{ width: "62%" }} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
