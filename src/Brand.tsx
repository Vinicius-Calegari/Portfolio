import { useId, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  COXINHA,
  CRUMBS,
  DOUGH,
  DOUGH_LINE,
  LETTERS,
  TAGLINE,
  TAGLINE_X,
} from "./logo-data";

gsap.registerPlugin(useGSAP);

/* The official logo. Letters take currentColor, the coxinha keeps its gold.
   With `animate` it is written once: the name, then the strip of dough that
   leaves the last "e" and rolls up, then the coxinha lands on the "i". */
export function Logo({
  animate = false,
  className,
}: {
  animate?: boolean;
  className?: string;
}) {
  const id = useId();
  const root = useRef<SVGSVGElement>(null);
  useGSAP(
    () => {
      if (!animate) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline()
          .from(".logo__wipe", {
            attr: { width: 0 },
            duration: 0.95,
            ease: "power2.inOut",
          })
          .from(
            ".logo__line",
            { strokeDashoffset: 1, duration: 1.05, ease: "power2.inOut" },
            0.7,
          )
          .from(".logo__drop", { y: -560, duration: 0.85, ease: "bounce.out" }, 1.05)
          .from(".logo__tagline", { opacity: 0, duration: 0.4, ease: "power1.out" }, 1.55);
      });
    },
    { scope: root },
  );
  return (
    <svg
      ref={root}
      className={`logo ${className || ""}`}
      viewBox="-30 -262 1150 472"
      role="img"
      aria-label="Rosilene Salgados e Massas"
    >
      {animate && (
        <defs>
          <clipPath id={`${id}w`}>
            <rect className="logo__wipe" x="-60" y="-260" width="1220" height="420" />
          </clipPath>
          <mask
            id={`${id}d`}
            maskUnits="userSpaceOnUse"
            x="-60"
            y="-260"
            width="1240"
            height="520"
          >
            <path
              className="logo__line"
              d={DOUGH_LINE}
              fill="none"
              stroke="#fff"
              strokeWidth="44"
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={0}
            />
          </mask>
        </defs>
      )}
      <g transform="rotate(-5 540 0)">
        <g fill="currentColor">
          <g clipPath={animate ? `url(#${id}w)` : undefined}>
            {LETTERS.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <path d={DOUGH} mask={animate ? `url(#${id}d)` : undefined} />
          <path
            className="logo__tagline"
            transform={`translate(${TAGLINE_X} 164)`}
            d={TAGLINE}
          />
        </g>
        <g className="logo__drop">
          <g transform="translate(519.6 -126) rotate(11)">
            <path fill="#ee9a1c" d={COXINHA} />
            <path
              fill="none"
              stroke="#a34a0c"
              strokeWidth="3.4"
              strokeLinecap="round"
              d={CRUMBS}
            />
          </g>
        </g>
      </g>
    </svg>
  );
}

function readTheme(): "light" | "dark" {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}
export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    typeof document === "undefined" ? "light" : readTheme(),
  );
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("tema", next);
    } catch {
      /* private mode: the choice lasts for this visit only */
    }
    setTheme(next);
  };
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label={theme === "dark" ? "Usar tema claro" : "Usar tema escuro"}
    >
      {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
