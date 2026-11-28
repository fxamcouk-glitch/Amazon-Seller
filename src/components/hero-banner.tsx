"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { HeroOption } from "@/lib/storefront";

const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";

// The home page banner: a slowly zooming cable photo with colour swatches. Each swatch is a real
// link to that colour (so it works without JavaScript and search engines see it); with JavaScript,
// the first tap shows the colour in the banner and a tap on the shown colour opens its page.
export function HeroBanner({
  options,
  copy,
  allHref,
  allLabel,
}: {
  options: HeroOption[];
  copy: React.ReactNode; // eyebrow, heading and intro, rendered on the server
  allHref: string;
  allLabel: string;
}) {
  const [shown, setShown] = useState(0);
  const current = options[shown];

  return (
    <section aria-labelledby="hero-h" className="grid overflow-hidden rounded-[20px] bg-[#16181d] text-white max-sm:grid-rows-[200px_auto]">
      <div className="relative col-start-1 row-start-1 overflow-hidden sm:min-h-[440px]">
        {options.map((o, i) => (
          <picture key={o.key}>
            <source media="(max-width: 639px)" srcSet={o.photoPhone} />
            { }
            <img
              src={o.photo}
              alt={i === shown ? `${o.name} braided fabric lighting cable` : ""}
              width={976}
              height={600}
              fetchPriority={i === 0 ? "high" : "low"}
              decoding="async"
              className={`hero-zoom absolute inset-0 size-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${
                i === shown ? "opacity-100" : "opacity-0"
              }`}
            />
          </picture>
        ))}
      </div>
      <div className="relative col-start-1 row-start-2 flex flex-col justify-center px-5 pb-6 pt-5 sm:row-start-1 sm:bg-[linear-gradient(90deg,rgba(12,12,14,.86)_0,rgba(12,12,14,.86)_480px,rgba(12,12,14,0)_900px)] sm:p-12 lg:p-14">
        {copy}
        <div className="mt-6 flex flex-wrap gap-3">
          {current && (
            <Link
              href={current.href}
              className={`inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[10px] bg-[#b4382f] px-6 font-semibold text-white hover:brightness-90 max-sm:flex-1 max-sm:basis-full ${focusRing}`}
            >
              Shop {current.short} <ArrowRight className="size-[18px]" aria-hidden />
            </Link>
          )}
          <Link
            href={allHref}
            className={`inline-flex min-h-[50px] items-center justify-center rounded-[10px] border border-white/70 bg-[rgba(12,12,14,.55)] px-5 font-semibold text-white hover:bg-[rgba(12,12,14,.75)] max-sm:flex-1 max-sm:basis-full ${focusRing}`}
          >
            {allLabel}
          </Link>
        </div>
        {options.length > 1 && (
          <div className="mt-6">
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em]">
              Colour <span aria-hidden>·</span> <span className="font-normal normal-case tracking-normal text-[#f0f0f2]">{current.name}</span>
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-3">
              {options.map((o, i) => (
                <li key={o.key}>
                  <a
                    href={o.href}
                    aria-label={`${o.name} fabric cable`}
                    aria-current={i === shown ? "true" : undefined}
                    title={o.name}
                    onClick={(e) => {
                      if (i !== shown) {
                        e.preventDefault();
                        setShown(i);
                      }
                    }}
                    className={`block size-12 overflow-hidden rounded-full border-2 bg-white ${
                      i === shown ? "border-white shadow-[0_0_0_3px_#16181d,0_0_0_5px_#ffffff]" : "border-white/60 hover:border-white"
                    } ${focusRing}`}
                  >
                    {o.swatch && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={o.swatch} alt="" width={48} height={48} loading="lazy" className="size-full scale-[1.6] object-cover" />
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
