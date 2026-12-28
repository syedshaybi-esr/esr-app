import type { ReactNode } from "react";

export function SectionHead({ kicker, title, action }: { kicker: string; title: ReactNode; action?: ReactNode }) {
  return (
    <div className="sectionhead">
      <div>
        <span className="label">{kicker}</span>
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}
