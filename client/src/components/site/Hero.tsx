import { useEffect, useState } from "react";
import campus from "@/assets/DJI_0595.JPG";
import students from "@/assets/hero-students.jpg";
import service from "@/assets/hero-service.jpg";
import seminar from "@/assets/hero-seminar.jpg";
import { resolveHeroFocusPosition } from "@/utils/heroFocalPoints";

const images = { campus, students, service, seminar } as const;

export type HeroImage = keyof typeof images;

export function Hero({
  title,
  subtitle,
  image = "campus",
  eyebrow,
  priority = false,
}: {
  title: string;
  subtitle: string;
  image?: HeroImage | string;
  eyebrow?: string;
  priority?: boolean;
}) {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    setTyped("");
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setTyped(title.slice(0, i));
      if (i >= title.length) window.clearInterval(id);
    }, 65);
    return () => window.clearInterval(id);
  }, [title]);

  const imgSrc =
    typeof image === "string" &&
    (image.startsWith("/") || image.startsWith("http") || image.startsWith("data:"))
      ? image
      : images[image as HeroImage] ?? images.campus;

  const focusPosition = resolveHeroFocusPosition(
    typeof image === "string" ? `${image} ${imgSrc}` : imgSrc
  );

  return (
    <header className="relative isolate flex min-h-[240px] sm:min-h-[320px] md:min-h-[52vh] lg:min-h-[72vh] items-center justify-center overflow-hidden">
      <img
        src={imgSrc}
        alt=""
        aria-hidden="true"
        width={1920}
        height={1080}
        {...(priority ? {} : { loading: "lazy" as const })}
        className="kenburns absolute inset-0 -z-20 h-full w-full object-cover"
        style={{ objectPosition: focusPosition }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in oklab, var(--ink) 74%, transparent), color-mix(in oklab, var(--ink) 56%, transparent) 45%, color-mix(in oklab, var(--ink) 82%, transparent))",
        }}
      />
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 pt-10 pb-16 sm:pt-16 sm:pb-24 lg:py-28 text-center">
        {eyebrow ? (
          <p
            style={{
              fontSize: "11px",
              letterSpacing: "0.36em",
              textTransform: "uppercase",
              fontWeight: 500,
              marginBottom: "16px",
              color: "var(--gold-soft)",
            }}
          >
            {eyebrow}
          </p>
        ) : null}
        <h1
          style={{
            display: "flex",
            alignItems: "stretch",
            justifyContent: "center",
            fontSize: "clamp(28px, 6vw, 72px)",
            lineHeight: 1.12,
            fontWeight: 700,
          }}
        >
          <span
            style={{
              color: "var(--gold)",
              textShadow: "0 18px 40px color-mix(in oklab, var(--ink) 55%, transparent)",
            }}
          >
            {typed || "\u00a0"}
          </span>
          <span className="caret" aria-hidden="true" />
        </h1>
        <p
          style={{
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            lineHeight: 1.75,
            fontSize: "clamp(11.5px, 1.2vw, 15px)",
            color: "color-mix(in oklab, var(--onlight) 92%, transparent)",
            maxWidth: "48rem",
            margin: "18px auto 0",
          }}
        >
          {subtitle}
        </p>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-12 md:h-24"
        style={{ background: "linear-gradient(to top, var(--background), transparent)" }}
      />
    </header>
  );
}
