import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CAREERS, COMPANY } from "@/lib/site";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = { title: "Careers", description: "Open roles on the Vora Cargo team in Dili." };

export default function CareersPage() {
  return (
    <PublicShell overHero>
      <section className="hero short">
        <div className="hero-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/warehouse.jpg" alt="Vora Cargo warehouse in Dili" />
        </div>
        <div className="rail">
          <h1>Careers</h1>
          <p className="lead">Operations, customs, sales and driving roles in Dili. Safe work, real training and a team that looks after each other.</p>
        </div>
      </section>

      <section className="section">
        <div className="rail">
          <div className="section-head">
            <div>
              <h2>Open roles</h2>
              <p>Send your CV to {COMPANY.email} with the role in the subject line, or use the contact form.</p>
            </div>
          </div>
          <div className="grid-2">
            {CAREERS.map((job) => (
              <Link key={job.title} className="card row" href={`/contact?topic=other&subject=${encodeURIComponent(`Application: ${job.title}`)}`}>
                <span>
                  <small className="muted" style={{ fontWeight: 700, fontSize: 14 }}>
                    {job.team} · {job.type}
                  </small>
                  <h3>{job.title}</h3>
                  <p>{job.blurb}</p>
                </span>
                <ChevronRight size={20} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section grey">
        <div className="rail grid-3">
          <div className="card white">
            <h3>Safe work</h3>
            <p>PPE, training and procedures for every yard, port and road job — no shortcuts.</p>
          </div>
          <div className="card white">
            <h3>Learn the trade</h3>
            <p>Customs, shipping documents and operations training on the job, with paid certification.</p>
          </div>
          <div className="card white">
            <h3>Local team</h3>
            <p>Built in Dili, run by people from Timor-Leste, serving businesses across all 13 municipalities.</p>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
