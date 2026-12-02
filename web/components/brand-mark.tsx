import type { SVGProps } from "react"

export function BrandMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <rect width="40" height="40" rx="11" fill="#071B2F" />
      <rect
        x="0.5"
        y="0.5"
        width="39"
        height="39"
        rx="10.5"
        stroke="white"
        strokeOpacity="0.08"
      />
      <rect x="10.5" y="7.5" width="19" height="20" rx="5.5" fill="#F7FAFD" />
      <rect
        x="13.75"
        y="10.75"
        width="12.5"
        height="5.5"
        rx="2"
        fill="#071B2F"
      />
      <path
        d="M13.75 19.75h12.5"
        stroke="#071B2F"
        strokeOpacity="0.2"
        strokeWidth="1.4"
      />
      <circle cx="15.75" cy="23.25" r="1.1" fill="#F0AD3A" />
      <circle cx="24.25" cy="23.25" r="1.1" fill="#F0AD3A" />
      <path
        d="M15.5 30.5 13.5 34M24.5 30.5 26.5 34"
        stroke="white"
        strokeOpacity="0.28"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}
