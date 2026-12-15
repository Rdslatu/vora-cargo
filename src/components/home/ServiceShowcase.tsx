"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SERVICES } from "@/lib/site";
import { ServiceIcon } from "@/components/ServiceIcon";

/** "What do you need to move?" — six tiles + a large photo feature for the selected one. */
export function ServiceShowcase() {
  const [i, setI] = useState(0);
  const s = SERVICES[i];
  const prev = () => setI((v) => (v - 1 + SERVICES.length) % SERVICES.length);
  const next = () => setI((v) => (v + 1) % SERVICES.length);

  return (
    <>
      <div className="tiles" role="tablist" aria-label="Services">
        {SERVICES.map((svc, idx) => (
          <button key={svc.key} className="tile" role="tab" type="button" aria-selected={idx === i} onClick={() => setI(idx)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={svc.image} alt="" loading="lazy" />
            <span className="tile-body">
              <strong>
                <ServiceIcon name={svc.icon} size={18} /> {svc.name}
              </strong>
              <small>{svc.short}</small>
            </span>
          </button>
        ))}
      </div>

      <div className="feature" role="tabpanel">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.image} alt={`${s.name} at work in Timor-Leste`} />
        <span className="counter">
          {i + 1} of {SERVICES.length}
        </span>
        <div className="inner">
          <ServiceIcon name={s.icon} size={28} style={{ margin: "0 auto" }} />
          <h3>{s.name}</h3>
          <p>{s.blurb}</p>
          <div className="actions">
            <Link className="btn primary" href={s.quoteMode ? `/quote?mode=${s.quoteMode}` : "/quote"}>
              Get a quote
            </Link>
            <Link className="btn white" href={`/services#${s.key}`}>
              Learn more
            </Link>
          </div>
        </div>
        <div className="arrows">
          <button className="arrow-btn" type="button" onClick={prev} aria-label="Previous service">
            <ChevronLeft size={20} />
          </button>
          <button className="arrow-btn" type="button" onClick={next} aria-label="Next service">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </>
  );
}
