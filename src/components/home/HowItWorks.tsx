"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HOW_IT_WORKS } from "@/lib/site";
import { ServiceIcon } from "@/components/ServiceIcon";

export function HowItWorks() {
  const [i, setI] = useState(0);
  const step = HOW_IT_WORKS[i];

  return (
    <>
      <div className="steps" role="tablist" aria-label="How it works">
        {HOW_IT_WORKS.map((s, idx) => (
          <button key={s.title} className="step" role="tab" type="button" aria-selected={idx === i} onClick={() => setI(idx)}>
            <span className="ring">
              <ServiceIcon name={s.icon} size={24} />
            </span>
            <small>Step {idx + 1}</small>
            <h3>{s.title}</h3>
            <p>{s.blurb}</p>
          </button>
        ))}
      </div>
      <div className="step-detail" role="tabpanel">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={step.image} alt="" />
        <div className="body">
          <small>
            Step {i + 1} of {HOW_IT_WORKS.length}
          </small>
          <h3>{step.title}</h3>
          <p>{step.blurb}</p>
          <div className="row">
            <Link className="btn primary" href={step.cta.href}>
              {step.cta.label}
            </Link>
            <div className="arrows">
              <button className="arrow-btn" type="button" aria-label="Previous step" onClick={() => setI((v) => (v - 1 + HOW_IT_WORKS.length) % HOW_IT_WORKS.length)}>
                <ChevronLeft size={20} />
              </button>
              <button className="arrow-btn" type="button" aria-label="Next step" onClick={() => setI((v) => (v + 1) % HOW_IT_WORKS.length)}>
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
