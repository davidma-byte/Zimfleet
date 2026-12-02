import type { ReactNode } from "react";

type P = { size?: number; color?: string; strokeWidth?: number };

const base = (children: ReactNode, { size = 20, color = "currentColor", strokeWidth = 2 }: P = {}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    style={{ flex: "none" }}
  >
    {children}
  </svg>
);

export const TruckIcon = (p: P) => base(<path d="M3 17V7h11v10M14 10h4l3 3v4h-7M7 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />, p);
export const CheckIcon = (p: P) => base(<path d="M5 12l5 5L20 7" />, { strokeWidth: 3.5, ...p });
export const ArrowRight = (p: P) => base(<path d="M5 12h14M13 6l6 6-6 6" />, { strokeWidth: 2.4, ...p });
export const BackIcon = (p: P) => base(<path d="M15 5l-7 7 7 7" />, { size: 24, strokeWidth: 2.2, ...p });
export const FuelIcon = (p: P) => base(<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M4 21h10M14 10h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0V9l-3-3M6 8h6" />, p);
export const TollIcon = (p: P) => base(<path d="M4 20V9l8-5 8 5v11M9 20v-6h6v6M2 20h20" />, p);
export const ReceiptIcon = (p: P) => base(<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />, { size: 22, ...p });
export const HistoryIcon = (p: P) => base(<path d="M12 7v5l3 2M21 12a9 9 0 1 1-3-6.7M21 4v5h-5" />, { size: 22, ...p });
export const TripIcon = (p: P) => base(<path d="M3 17V7h11v10M14 10h4l3 3v4h-7" />, { size: 22, ...p });
export const NoSignalIcon = (p: P) => base(<path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" />, p);
export const CameraIcon = (p: P) => base(<path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />, { size: 18, ...p });
export const PinIcon = (p: P) => base(<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />, { size: 14, strokeWidth: 2.4, ...p });
export const DownloadIcon = (p: P) => base(<path d="M12 4v11M7 11l5 5 5-5M5 20h14" />, { strokeWidth: 2.2, ...p });
