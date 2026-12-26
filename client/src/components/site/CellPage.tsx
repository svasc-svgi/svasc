import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { pages, type Block } from "@/data/site";
import { Hero } from "./Hero";
import { BlockRenderer } from "./BlockRenderer";
import { Reveal } from "./Reveal";
import campus from "@/assets/DJI_0595.JPG";
import students from "@/assets/hero-students.jpg";
import service from "@/assets/hero-service.jpg";
import seminar from "@/assets/hero-seminar.jpg";
import { resolveHeroFocusPosition } from "@/utils/heroFocalPoints";

const imgMap = { campus, students, service, seminar };

export function CellPage({ page }: { page: any }) {
  if (!page) return null;
  const allPages = Array.isArray(pages) ? pages : [];
  const idx = allPages.findIndex((p) => p.slug === page.slug);
  const next = allPages.length > 0 ? (allPages[(idx + 1) % allPages.length] ?? page) : page;
  const pageImg =
    page.customImage ||
    (typeof page.image === "string" && (page.image.startsWith("/") || page.image.startsWith("http"))
      ? page.image
      : imgMap[page.image as keyof typeof imgMap] || students);
  const nextImg =
    next?.customImage ||
    (typeof next?.image === "string" && (next.image.startsWith("/") || next.image.startsWith("http"))
      ? next.image
      : imgMap[next?.image as keyof typeof imgMap] || campus);
  
  const introImg = page.introImage || pageImg;

  const cleanSubtitle = typeof page.intro === "string"
    ? (page.intro.includes("<") && page.intro.includes(">")
        ? page.intro.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
        : page.intro)
    : "";

  return (
    <div style={{ fontSize: "16px", fontFamily: "'Jost', system-ui, sans-serif" }}>
      {page.isDraftPreview && (
        <div
          role="status"
          style={{
            background: "#fef3c7",
            color: "#92400e",
            borderBottom: "1px solid #f59e0b",
            padding: "10px 16px",
            textAlign: "center",
            fontSize: "13px",
            fontWeight: 700,
            letterSpacing: "0.04em",
          }}
        >
          DRAFT PREVIEW — This page is not visible to public visitors until published in Admin.
        </div>
      )}
      <main>
        <Hero
          title={page.hero}
          subtitle={cleanSubtitle}
          image={pageImg}
          eyebrow={`SVASC · ${page.nav}`}
        />

        {/* ── Marquee motto band ────────────────────────────────── */}
        {page.motto ? (
          <div className="overflow-hidden border-y border-border py-5" style={{ background: "var(--ink)" }}>
            <div className="marquee-track">
              {[0, 1].map((k) => (
                <div key={k} className="flex shrink-0">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span
                      key={i}
                      style={{
                        padding: "0 32px",
                        fontSize: "17px",
                        fontFamily: "'Playfair Display', Georgia, serif",
                        whiteSpace: "nowrap",
                        fontStyle: "italic",
                        color: "var(--gold)",
                      }}
                    >
                      {page.motto}{" "}
                      <img src="/SVCAS-Logo.png" alt="SVASC Logo" style={{ height: "18px", display: "inline-block", verticalAlign: "middle", margin: "0 10px" }} />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* ── Page title intro section with side image ──────────── */}
        <section
          style={{
            position: "relative",
            overflow: "hidden",
            padding: "80px 0",
            background: "var(--ink)",
          }}
        >
          {/* Large faint bg watermark */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: `url(${pageImg})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              opacity: 0.07,
              zIndex: 0,
              pointerEvents: "none",
            }}
          />
          {/* Gold diagonal accent */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: "40%",
              height: "100%",
              background: "linear-gradient(135deg, transparent 60%, color-mix(in oklab, var(--gold) 8%, transparent))",
              zIndex: 0,
              pointerEvents: "none",
            }}
          />

          <div
            className="mx-auto max-w-6xl px-6"
            style={{
              position: "relative",
              zIndex: 1,
              display: "flex",
              gap: "clamp(32px, 5vw, 64px)",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            {/* Text */}
            <div style={{ flex: "2 1 400px" }}>
              <Reveal>
                <p
                  style={{
                    fontSize: "11px",
                    letterSpacing: "0.42em",
                    textTransform: "uppercase",
                    fontWeight: 500,
                    color: "var(--gold)",
                    marginBottom: "16px",
                  }}
                >
                  {page.nav}
                </p>
                <h2
                  style={{
                    fontSize: "clamp(28px, 4.5vw, 54px)",
                    lineHeight: 1.1,
                    fontWeight: 700,
                    fontFamily: "'Playfair Display', Georgia, serif",
                    color: "white",
                    maxWidth: "22ch",
                  }}
                >
                  {page.title}
                </h2>
                <div
                  style={{
                    marginTop: "20px",
                    height: "3px",
                    width: "80px",
                    background: "var(--gradient-gold)",
                    borderRadius: "2px",
                  }}
                />
                <p
                  style={{
                    marginTop: "20px",
                    fontSize: "15px",
                    lineHeight: 1.8,
                    color: "color-mix(in oklab, white 72%, transparent)",
                    maxWidth: "48ch",
                    textAlign: "justify",
                  }}
                >
                  {cleanSubtitle}
                </p>
              </Reveal>
            </div>

            {/* Side image — overlapping frame effect */}
            <Reveal style={{ flex: "1 1 260px", maxWidth: "420px" }}>
              <div style={{ position: "relative", width: "100%" }}>
                <div
                  style={{
                    borderRadius: "4px",
                    overflow: "hidden",
                    height: "clamp(220px, 50vw, 300px)",
                    boxShadow: "0 40px 100px -30px rgba(0,0,0,0.6)",
                  }}
                >
                  <img
                    src={introImg}
                    alt={page.title}
                    loading="lazy"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: resolveHeroFocusPosition(introImg),
                    }}
                  />
                </div>
                {/* Gold frame offset */}
                <div
                  style={{
                    position: "absolute",
                    bottom: "-14px",
                    right: "-14px",
                    width: "60%",
                    height: "60%",
                    border: "2px solid var(--gold)",
                    borderRadius: "4px",
                    opacity: 0.5,
                    zIndex: -1,
                  }}
                />
                {/* Gold stat badge */}
                <div
                  style={{
                    position: "absolute",
                    top: "-16px",
                    left: "-16px",
                    background: "var(--gradient-gold)",
                    padding: "12px 18px",
                    borderRadius: "4px",
                    boxShadow: "0 12px 30px -8px color-mix(in oklab, var(--gold-deep) 60%, transparent)",
                  }}
                >
                  <p
                    style={{
                      fontSize: "10px",
                      letterSpacing: "0.24em",
                      textTransform: "uppercase",
                      fontWeight: 700,
                      color: "var(--ink)",
                    }}
                  >
                    SVASC
                  </p>
                  <p
                    style={{
                      fontSize: "22px",
                      fontWeight: 700,
                      fontFamily: "'Playfair Display', Georgia, serif",
                      color: "var(--ink)",
                      lineHeight: 1.1,
                    }}
                  >
                    {page.nav}
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Content blocks ────────────────────────────────────── */}
        {(page.blocks || []).map((b: Block, i: number) => (
          <BlockRenderer key={i} block={b} index={i} variant={idx} />
        ))}

        {/* ── Optional Rich Full Description (from CMS) ─────────── */}
        {page.fullDescriptionHtml ? (
          <section style={{ padding: "56px 0", background: "var(--cream, #f8fafc)" }}>
            <div className="mx-auto max-w-6xl px-6">
              <Reveal>
                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid var(--border, #e2e8f0)",
                    borderRadius: "8px",
                    padding: "clamp(24px, 4vw, 40px)",
                    fontSize: "16px",
                    lineHeight: 1.85,
                    color: "var(--ink-soft, #334155)",
                    boxShadow: "0 10px 30px -18px rgba(11, 28, 45, 0.18)",
                  }}
                  dangerouslySetInnerHTML={{ __html: page.fullDescriptionHtml }}
                />
              </Reveal>
            </div>
          </section>
        ) : null}

        {/* ── Optional Contact & Relevant Links (from CMS) ──────── */}
        {((Array.isArray(page.links) && page.links.length > 0) ||
          page.contact?.email ||
          page.contact?.phone ||
          page.contact?.websiteUrl) ? (
          <section style={{ padding: "48px 0", background: "#ffffff", borderTop: "1px solid var(--border, #e2e8f0)" }}>
            <div className="mx-auto max-w-6xl px-6">
              <Reveal>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "24px",
                  }}
                >
                  {(page.contact?.email || page.contact?.phone || page.contact?.websiteUrl) ? (
                    <div
                      style={{
                        border: "1px solid var(--border, #e2e8f0)",
                        borderRadius: "8px",
                        padding: "24px",
                        background: "var(--cream, #f8fafc)",
                      }}
                    >
                      <p style={{ fontSize: "11px", letterSpacing: "0.24em", textTransform: "uppercase", fontWeight: 700, color: "var(--gold-deep, #b45309)", marginBottom: "10px" }}>
                        Contact Information
                      </p>
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "15px", color: "var(--ink, #0b1c2d)" }}>
                        {page.contact.phone ? (
                          <a href={`tel:${page.contact.phone}`} style={{ color: "var(--ink, #0b1c2d)", textDecoration: "none" }}>
                            Phone: <strong>{page.contact.phone}</strong>
                          </a>
                        ) : null}
                        {page.contact.email ? (
                          <a href={`mailto:${page.contact.email}`} style={{ color: "var(--ink, #0b1c2d)", textDecoration: "none", wordBreak: "break-all" }}>
                            Email: <strong>{page.contact.email}</strong>
                          </a>
                        ) : null}
                        {page.contact.websiteUrl ? (
                          <a href={page.contact.websiteUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--gold-deep, #b45309)", fontWeight: 600 }}>
                            Visit Website ↗
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {Array.isArray(page.links) && page.links.length > 0 ? (
                    <div
                      style={{
                        border: "1px solid var(--border, #e2e8f0)",
                        borderRadius: "8px",
                        padding: "24px",
                        background: "var(--cream, #f8fafc)",
                      }}
                    >
                      <p style={{ fontSize: "11px", letterSpacing: "0.24em", textTransform: "uppercase", fontWeight: 700, color: "var(--gold-deep, #b45309)", marginBottom: "10px" }}>
                        Relevant Links
                      </p>
                      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "10px" }}>
                        {page.links.map((item: { label?: string; url: string }, lIdx: number) => (
                          <li key={lIdx}>
                            {item.url.startsWith("/") ? (
                              <Link to={item.url} style={{ color: "var(--ink, #0b1c2d)", fontWeight: 600, fontSize: "15px", textDecoration: "underline", textUnderlineOffset: "3px" }}>
                                {item.label || item.url}
                              </Link>
                            ) : (
                              <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ink, #0b1c2d)", fontWeight: 600, fontSize: "15px", textDecoration: "underline", textUnderlineOffset: "3px" }}>
                                {item.label || item.url} ↗
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </Reveal>
            </div>
          </section>
        ) : null}


        {/* ── Next page CTA ─────────────────────────────────────── */}
        <section style={{ padding: "80px 0", position: "relative", overflow: "hidden" }}>
          {/* Transparent BG image */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: `url(${nextImg})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              opacity: 0.05,
              zIndex: 0,
              pointerEvents: "none",
            }}
          />
          <div className="mx-auto max-w-6xl px-6" style={{ position: "relative", zIndex: 1 }}>
            <Reveal>
              <Link
                to={next.slug}
                className="group"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  borderRadius: "4px",
                  border: "1px solid var(--border)",
                  padding: "clamp(28px, 4vw, 48px)",
                  background: "var(--cream)",
                  textDecoration: "none",
                  transition: "border-color 0.3s, box-shadow 0.3s",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                {/* Hover gold shimmer */}
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "linear-gradient(135deg, transparent 60%, color-mix(in oklab, var(--gold) 6%, transparent))",
                    pointerEvents: "none",
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "24px",
                    flexWrap: "wrap",
                  }}
                >
                  <span>
                    <span
                      style={{
                        fontSize: "11px",
                        letterSpacing: "0.34em",
                        textTransform: "uppercase",
                        color: "var(--gold-deep)",
                        fontWeight: 500,
                      }}
                    >
                      Explore Next
                    </span>
                    <span
                      style={{
                        display: "block",
                        marginTop: "8px",
                        fontFamily: "'Playfair Display', Georgia, serif",
                        fontSize: "clamp(22px, 3vw, 34px)",
                        fontWeight: 700,
                        color: "var(--ink)",
                        lineHeight: 1.2,
                      }}
                    >
                      {next.title}
                    </span>
                  </span>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "52px",
                      height: "52px",
                      borderRadius: "50%",
                      background: "var(--gradient-gold)",
                      flexShrink: 0,
                      boxShadow: "0 8px 24px -6px color-mix(in oklab, var(--gold-deep) 55%, transparent)",
                    }}
                  >
                    <ArrowRight
                      size={22}
                      style={{ color: "var(--ink)", transition: "transform 0.4s ease" }}
                      className="group-hover:translate-x-1"
                    />
                  </div>
                </div>
              </Link>
            </Reveal>
          </div>
        </section>
      </main>
    </div>
  );
}
