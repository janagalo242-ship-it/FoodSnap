interface FoodSnapLogoProps {
  size?: number;
  showText?: boolean;
}

export function FoodSnapLogo({ size = 34, showText = true }: FoodSnapLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="12" fill="#FDF0E8" />
        {/* Viewfinder corner brackets */}
        <path
          d="M11 14V11.5C11 10.6716 11.6716 10 12.5 10H15"
          stroke="#C85B23"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M25 10H27.5C28.3284 10 29 10.6716 29 11.5V14"
          stroke="#C85B23"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M11 26V28.5C11 29.3284 11.6716 30 12.5 30H15"
          stroke="#C85B23"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M25 30H27.5C28.3284 30 29 29.3284 29 28.5V26"
          stroke="#C85B23"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Plate circle */}
        <circle
          cx="20"
          cy="20.5"
          r="6.25"
          fill="#FFFFFF"
          stroke="#4E6F50"
          strokeWidth="2"
        />
        {/* Sage leaf */}
        <path
          d="M20 17.2C22.4 17.2 23.6 18.8 23.6 20.6C23.6 22.3 22 23.7 20 23.7C18 23.7 16.6 22.3 16.6 20.6C16.6 18.8 17.8 17.2 20 17.2Z"
          fill="#587A5A"
        />
        <path
          d="M20 17.6V23.4"
          stroke="#FAF7F2"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
      {showText && (
        <span className="font-display text-xl font-semibold tracking-tight text-[#1E241E] whitespace-nowrap shrink-0">
          FoodSnap
        </span>
      )}
    </span>
  );
}
