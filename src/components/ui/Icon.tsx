// Line icons (24×24, drawn with the current text colour). One set for the shop and the admin portal.
import type { SVGProps } from "react";

const P: Record<string, React.ReactNode> = {
  menu: <path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>,
  bag: <><path d="M5.5 7.5h13l-1.1 11.6a2 2 0 0 1-2 1.9H8.6a2 2 0 0 1-2-1.9z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" /></>,
  user: <><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20.5c.6-4 3.7-6.2 7.5-6.2s6.9 2.2 7.5 6.2" /></>,
  heart: <path d="M12 19.5s-7.5-4.4-8.9-9.1C2 6.9 4.3 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.8 1.3-1.7 2.9-2.8 4.9-2.8 2.8 0 5.1 2.4 4 5.9-1.4 4.7-8.9 9.1-8.9 9.1z" />,
  compare: <><path d="M8 4v16M16 4v16" /><path d="M4 8l4-4 4 4M12 16l4 4 4-4" /></>,
  pin: <><path d="M12 21s-6.5-5.9-6.5-11a6.5 6.5 0 0 1 13 0c0 5.1-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
  box: <><path d="M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4z" /><path d="M3.5 7.5L12 11.5l8.5-4M12 11.5v9" /></>,
  truck: <><path d="M2.5 6.5h11v9.5h-11zM13.5 9.5h4l3 3.2v3.3h-7" /><circle cx="6.5" cy="17.5" r="1.7" /><circle cx="17" cy="17.5" r="1.7" /></>,
  cash: <><rect x="3" y="6.5" width="18" height="11" rx="1.5" /><circle cx="12" cy="12" r="2.4" /></>,
  shield: <><path d="M12 3.5l7 2.7v5.4c0 4.3-2.9 7.6-7 8.9-4.1-1.3-7-4.6-7-8.9V6.2z" /><path d="M9 12l2 2 4-4" /></>,
  store: <><path d="M4 9.5V20h16V9.5" /><path d="M3 9.5l1.6-5h14.8L21 9.5c0 1.4-1.2 2.5-2.6 2.5S15.7 10.9 15.7 9.5c0 1.4-1.2 2.5-2.6 2.5h-.2c-1.4 0-2.6-1.1-2.6-2.5 0 1.4-1.2 2.5-2.6 2.5S5 10.9 5 9.5z" /></>,
  gift: <><rect x="3.5" y="8.5" width="17" height="4" rx="1" /><path d="M5 12.5v8h14v-8M12 8.5v12" /><path d="M12 8.5c-1.8-3.8-6.4-3.4-5.2-.6.6 1.2 3.2.6 5.2.6zM12 8.5c1.8-3.8 6.4-3.4 5.2-.6-.6 1.2-3.2.6-5.2.6z" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  phone: <path d="M6.6 3.5H9l1.4 4-2 1.3a11 11 0 0 0 6.3 6.3l1.3-2 4 1.4v2.4a2 2 0 0 1-2.2 2C10.6 18.4 5.6 13.4 4.6 5.7a2 2 0 0 1 2-2.2z" />,
  mail: <><rect x="3" y="5.5" width="18" height="13" rx="1.5" /><path d="M3.5 6.5l8.5 6.5 8.5-6.5" /></>,
  chevL: <path d="M14.5 5.5L8 12l6.5 6.5" />,
  chevR: <path d="M9.5 5.5L16 12l-6.5 6.5" />,
  chevD: <path d="M5.5 9.5L12 16l6.5-6.5" />,
  chevU: <path d="M5.5 14.5L12 8l6.5 6.5" />,
  arrowR: <path d="M4.5 12h15M13.5 6l6 6-6 6" />,
  arrowL: <path d="M19.5 12h-15M10.5 6l-6 6 6 6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M4.5 12.5l5 5 10-11" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  filter: <path d="M4 6.5h16M7 12h10M10 17.5h4" />,
  sliders: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8h.01" /></>,
  alert: <><path d="M12 4l9 15.5H3z" /><path d="M12 10v4M12 17h.01" /></>,
  star: <path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z" />,
  zoom: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2M11 8.5v5M8.5 11h5" /></>,
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="1.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
  card: <><rect x="3" y="5.5" width="18" height="13" rx="1.5" /><path d="M3 10h18M7 15h3" /></>,
  bank: <><path d="M3.5 9.5L12 4.5l8.5 5M5 9.5v8M9.5 9.5v8M14.5 9.5v8M19 9.5v8M3.5 20h17" /></>,
  upload: <><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4.5 16v3.5h15V16" /></>,
  download: <><path d="M12 4v12M7 11l5 5 5-5" /><path d="M4.5 16v3.5h15V16" /></>,
  logout: <><path d="M14 4.5H6v15h8" /><path d="M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5" /></>,
  sparkle: <path d="M12 3.5l1.7 5.1 5.3 1.7-5.3 1.7L12 17.1l-1.7-5.1L5 10.3l5.3-1.7z" />,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" /></>,
  chart: <><path d="M4 19.5h16" /><path d="M7 16v-5M12 16V7M17 16v-8" /></>,
  receipt: <><path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
  tag: <><path d="M3.5 12.5V4h8.5l8.5 8.5-8.5 8.5z" /><circle cx="8" cy="8.5" r="1.3" /></>,
  layers: <><path d="M12 4l8.5 4.5L12 13 3.5 8.5z" /><path d="M3.5 13L12 17.5l8.5-4.5" /></>,
  image: <><rect x="3.5" y="4.5" width="17" height="15" rx="1.5" /><circle cx="9" cy="10" r="1.8" /><path d="M4 18l5.5-5.5 4 4 2.5-2.5 4 4" /></>,
  users: <><circle cx="9" cy="8.5" r="3.3" /><path d="M3 19.5c.5-3.4 3-5.3 6-5.3s5.5 1.9 6 5.3" /><path d="M15.5 5.5a3.2 3.2 0 0 1 0 6.3M17.5 14.5c1.9.6 3.2 2.3 3.5 5" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6" /></>,
  history: <><path d="M4 12a8 8 0 1 0 2.3-5.7" /><path d="M4 4v4h4M12 8v4.5l3 1.8" /></>,
  file: <><path d="M6 3.5h8l4.5 4.5v12.5H6z" /><path d="M13.5 3.5V8h5" /></>,
  message: <path d="M4 5h16v11H9l-5 4z" />,
  megaphone: <><path d="M4 10v4h3l7 4V6L7 10z" /><path d="M18 9a4 4 0 0 1 0 6" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  edit: <><path d="M4 20l1-4.5L15.5 5a2 2 0 0 1 3 3L8 18.5z" /><path d="M13.5 7l3 3" /></>,
  trash: <><path d="M4.5 6.5h15M9.5 6.5V4h5v2.5" /><path d="M6.5 6.5l1 13.5h9l1-13.5" /></>,
  more: <><circle cx="5.5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18.5" cy="12" r="1.2" /></>,
  external: <><path d="M13.5 4.5h6v6M19.5 4.5l-9 9" /><path d="M18 14v5.5H4.5V6H10" /></>,
  refresh: <><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" /><path d="M19.5 4.5v4h-4" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="1.5" /><path d="M16 8V4H4v12h4" /></>,
  wa: <><path d="M4 20l1.2-4.1A8.3 8.3 0 1 1 8.4 19z" /><path d="M9 8.5c0 3.3 3.2 6.5 6.5 6.5l1-1.8-2-1-1 1c-1-.4-2.4-1.8-2.8-2.8l1-1-1-2z" /></>,
  ig: <><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="3.8" /><circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" /></>,
  fb: <path d="M14 21v-7.5h2.6l.4-3H14V8.7c0-.9.3-1.5 1.6-1.5h1.6V4.5c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8.4v3H11V21" />,
  tt: <path d="M15.5 3.5c.4 2.3 1.7 3.6 4 3.8v2.6c-1.4.1-2.6-.3-4-1.1v5.9c0 3.3-2.3 5.6-5.4 5.6-3 0-5.2-2.3-5.2-5.1 0-3.3 2.9-5.5 6.2-5v2.9c-1.5-.4-3.2.4-3.2 2.1 0 1.3 1 2.3 2.3 2.3 1.4 0 2.3-.9 2.3-2.6V3.5z" />,
  yt: <><rect x="2.5" y="5.5" width="19" height="13" rx="3.5" /><path d="M10 9.5v5l4.5-2.5z" /></>,
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 20, weight = 1.6, ...rest }: { name: string; size?: number; weight?: number } & Omit<SVGProps<SVGSVGElement>, "stroke">) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={weight}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      {P[name]}
    </svg>
  );
}
