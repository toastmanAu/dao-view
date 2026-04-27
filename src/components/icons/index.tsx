import { useId, type ReactNode } from "react";

/**
 * Cyberpunk-neon line icons. Stroke uses a linear gradient (teal → magenta)
 * matching the Vecteezy cyberpunk-neon-icons set in spirit, hand-rolled so
 * each icon maps cleanly to a dao-view action and themes via CSS.
 *
 * Each icon embeds its own gradient with a `useId()`-derived id so multiple
 * instances on a page don't collide.
 */

interface IconProps {
  className?: string;
  size?: number;
  /** When set, the icon becomes accessible as an image with this label. */
  "aria-label"?: string;
}

interface IconShellProps extends IconProps {
  name: string;
  paths: (gradId: string) => ReactNode;
}

function IconShell({ name, paths, size = 16, className, ...rest }: IconShellProps) {
  const id = useId();
  const gradId = `${name}-${id}`;
  const ariaLabel = rest["aria-label"];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      className={className}
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#40cdcd" />
          <stop offset="100%" stopColor="#df00d3" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${gradId})`}>{paths(gradId)}</g>
    </svg>
  );
}

/** Padlock with circuit leads — Connect / wallet auth. */
export function PadlockIcon(props: IconProps) {
  return (
    <IconShell
      {...props}
      name="padlock"
      paths={() => (
        <>
          <rect x="5" y="11" width="14" height="9" rx="1.5" />
          <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
          <circle cx="12" cy="15" r="1" />
          <path d="M12 16v1.5" />
          {/* circuit leads */}
          <path d="M2.5 15h2.5" />
          <circle cx="2.5" cy="15" r="0.6" />
          <path d="M19 15h2.5" />
          <circle cx="21.5" cy="15" r="0.6" />
        </>
      )}
    />
  );
}

/** Concentric radar arcs with a center pulse — Detect / auto-scan. */
export function RadarIcon(props: IconProps) {
  return (
    <IconShell
      {...props}
      name="radar"
      paths={() => (
        <>
          <circle cx="12" cy="12" r="1.5" />
          <path d="M7.5 12a4.5 4.5 0 0 1 4.5-4.5" />
          <path d="M4 12a8 8 0 0 1 8-8" />
          <path d="M12 20a8 8 0 0 0 8-8" strokeDasharray="2 2" />
          {/* directional sweep */}
          <path d="M12 12 18 6" />
          <circle cx="18" cy="6" r="0.8" />
        </>
      )}
    />
  );
}

/** Magnifying glass with a hex-circuit handle node — Lookup / search by hash. */
export function SearchIcon(props: IconProps) {
  return (
    <IconShell
      {...props}
      name="search"
      paths={() => (
        <>
          <circle cx="10" cy="10" r="6" />
          <path d="m14.5 14.5 5 5" />
          <circle cx="20" cy="20" r="0.8" />
          {/* inner crosshair */}
          <path d="M10 7v1.5" />
          <path d="M10 11.5V13" />
          <path d="M7 10h1.5" />
          <path d="M11.5 10H13" />
        </>
      )}
    />
  );
}

/** Hex gear with circuit accents — Settings. */
export function GearIcon(props: IconProps) {
  return (
    <IconShell
      {...props}
      name="gear"
      paths={() => (
        <>
          {/* hex outer with spokes */}
          <path d="M12 3v2.5" />
          <path d="M12 18.5V21" />
          <path d="m4.5 7 2.2 1.3" />
          <path d="m17.3 15.7 2.2 1.3" />
          <path d="m4.5 17 2.2-1.3" />
          <path d="m17.3 8.3 2.2-1.3" />
          {/* inner ring */}
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="12" cy="12" r="1.5" />
          {/* circuit accent dot */}
          <circle cx="20" cy="4" r="0.6" />
          <path d="M19 5l-2 2" />
        </>
      )}
    />
  );
}

/** Trash bin with subtle data-line accents — Remove / delete entry. */
export function TrashIcon(props: IconProps) {
  return (
    <IconShell
      {...props}
      name="trash"
      paths={() => (
        <>
          <path d="M4 7h16" />
          <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          <path d="M6 7v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
          {/* circuit lead */}
          <circle cx="3" cy="11" r="0.5" />
          <path d="M3.5 11H5" />
        </>
      )}
    />
  );
}

/** Inbox-with-arrow — Save / import to registry. */
export function SaveIcon(props: IconProps) {
  return (
    <IconShell
      {...props}
      name="save"
      paths={() => (
        <>
          <path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
          <path d="M8 11l4 4 4-4" />
          <path d="M12 4v11" />
          {/* circuit accent */}
          <circle cx="20" cy="4" r="0.6" />
          <path d="M18 4h1.5" />
        </>
      )}
    />
  );
}
