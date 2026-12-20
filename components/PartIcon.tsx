const steel = "#acbecc",
  dark = "#475067",
  gold = "#e8a336",
  red = "#dc4939",
  blue = "#49a1ca",
  white = "#fff8db",
  black = "#242537",
  green = "#549c65";
function diploma(color: string) {
  return (
    <>
      <path fill={white} d="M4 4h24v21H4z" />
      <path fill="none" d="M8 9h16M9 13h12M10 17h6" />
      <path fill={red} d="M19 20l-3 10 5-2 4 2-1-9" />
      <circle fill={color} cx="22" cy="20" r="5" />
    </>
  );
}
function brass() {
  return (
    <>
      <path fill={gold} d="M2 15h6l3-3h10l3 3h6v11h-6l-3 2H11l-3-2H2z" />
      <path fill="none" d="M7 15v11m18-11v11" />
      <path stroke={white} d="M11 17h10" />
    </>
  );
}
function nozzle(x: number, y: number, color: string) {
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      <path fill={dark} d="M1 3h10v10H1z" />
      <path fill={color} d="M0 1h12v5H0z" />
      <path d="M4 7v5m4-5v5" />
    </g>
  );
}
const art = {
  Hands: (
    <path
      fill={gold}
      d="M8 27v-5l-5-7 2-3 5 4V7h4v6-10h4v10-8h4v10-6h4v12l-4 6v3H10v-3Z"
    />
  ),
  Inspect: (
    <>
      <path strokeWidth="6" d="m18 18 10 10" />
      <circle cx="13" cy="13" r="10" fill={blue} />
      <path stroke={white} fill="none" d="M7 13q0-6 6-6" />
    </>
  ),
  Screwdriver: (
    <g transform="rotate(42 16 16)">
      <path fill={steel} d="M14 15V6l-1-4h6l-1 4v9Z" />
      <rect x="11" y="14" width="10" height="16" rx="3" fill={red} />
      <path stroke={gold} d="M15 18v8" />
    </g>
  ),
  Cutters: (
    <>
      <path fill={steel} d="M8 4h9v5h-6l-1 4 6 1 8-9-3 13H6L3 10Z" />
      <path fill={red} d="M7 15h13l9 10-3 4-11-10v10H9Z" />
      <circle cx="13" cy="16" r="2" fill={gold} />
    </>
  ),
  Primer: <Can color="#9654d4" />,
  Cement: <Can color={blue} />,
  Brush: (
    <>
      <path fill={gold} d="M4 17h9V5h6v12h9v5H4Z" />
      <path fill={white} d="M5 22h22v7H5Z" />
      <path d="M10 25v4m5-4v4m6-4v4" />
    </>
  ),
  Strippers: (
    <>
      <path fill={steel} d="M9 2h5l2 11 2-11h5l-3 14H11Z" />
      <path stroke={red} strokeWidth="5" d="M15 16 7 29m10-13 8 13" />
      <circle cx="16" cy="16" r="3" fill={gold} />
    </>
  ),
  Socket: (
    <g transform="rotate(35 16 16)">
      <rect x="13" y="11" width="6" height="19" rx="2" fill={steel} />
      <circle cx="16" cy="9" r="7" fill={steel} />
      <path d="M13 6h6v6h-6Z" />
    </g>
  ),
  wrench: (
    <g transform="rotate(31 16 16)">
      <path fill={steel} d="M14 16V2h11v5h-7v10z" />
      <path fill={red} d="M11 10h13v4h-5v14h-6V15h-2z" />
      <path fill={dark} d="M11 15h10v4H11z" />
      <path stroke={white} d="M15 21v5" />
    </g>
  ),
  meter: (
    <>
      <rect fill={gold} x="4" y="2" width="18" height="27" rx="3" />
      <path fill="#a6debb" d="M7 5h12v7H7z" />
      <circle cx="13" cy="19" r="5" fill={dark} />
      <path stroke={white} d="M11 21l4-4" />
      <path fill="none" d="M14 26q15 9 13-7V4" />
      <path stroke={red} strokeWidth="3" d="M27 8v10" />
    </>
  ),
  valveClass: diploma(green),
  gauge: (
    <>
      <path fill={gold} d="M13 20h6v5h6v5H13z" />
      <circle fill={steel} cx="16" cy="13" r="12" />
      <circle fill={white} cx="16" cy="13" r="9" />
      <path d="M16 5v2M8 13h2m12 0h2" />
      <path stroke={red} strokeWidth="3" d="M15 15l6-7" />
    </>
  ),
  coupling: (
    <g transform="rotate(-35 16 16)">
      <path fill={white} d="M6 6h19a5 10 0 0 1 0 20H6z" />
      <path fill={steel} d="M6 21h24l-4 5H6" />
      <ellipse fill={white} cx="6" cy="16" rx="5" ry="10" />
      <ellipse fill={steel} cx="6" cy="16" rx="2" ry="7" />
    </g>
  ),
  spray: (
    <>
      <path fill={dark} d="M10 13h12v17H10z" />
      <path fill={black} d="M7 12h18v5H7zm6-7h6v7h-6z" />
      <path stroke={steel} d="M14 19v8" />
      <path stroke={blue} fill="none" d="M11 6Q6 0 1 6m20 0q5-6 10 0M16 3V0" />
    </>
  ),
  solenoid: (
    <>
      <path fill="none" d="M14 12V4l-9-2" />
      <path stroke={red} fill="none" d="M18 12V5l9-3" />
      <path fill={steel} d="M12 22h8v8h-8z" />
      <rect fill={dark} x="7" y="9" width="18" height="15" rx="3" />
      <path stroke={black} d="M10 13h12M10 20h12M12 27h8" />
      <path stroke={gold} d="M10 16h12" />
    </>
  ),
  splice: (
    <>
      {[0, 13].map((x) => (
        <g key={x} transform={"translate(" + x + " 0)"}>
          <path stroke={red} d="M7 17v13" />
          <path d="M12 17v12" />
          <path fill={blue} d="M5 3h8l3 16H2z" />
          <path fill={gold} d="M2 15h14v6H2z" />
        </g>
      ))}
    </>
  ),
  controller: (
    <>
      <rect x="2" y="3" width="27" height="25" rx="3" fill={white} />
      <path fill="#95c18c" d="M5 6h12v6H5z" />
      <path fill={blue} d="M3 15h25v10H3z" />
      <circle cx="16" cy="20" r="6" fill={steel} />
      <path d="M16 20v-4M20 9h6" />
    </>
  ),
  nozzles: (
    <>
      {nozzle(10, 2, green)}
      {nozzle(2, 16, red)}
      {nozzle(17, 16, blue)}
    </>
  ),
  regulator: (
    <>
      {brass()}
      <path fill={gold} d="M6 14l5-9h10l5 9z" />
      <path fill={steel} d="M13 1h6v5h-6z" />
      <path d="M4 14h24" />
    </>
  ),
  check: (
    <>
      <path fill={steel} d="M12 3h8v22h-8z" />
      <path fill={black} d="M7 4h18v5H7zM5 23h22v6H5z" />
      <path
        fill="none"
        stroke={gold}
        strokeWidth="3"
        d="M9 11l14 3-14 3 14 3"
      />
    </>
  ),
  diaphragm: (
    <>
      <ellipse fill={dark} cx="13" cy="19" rx="11" ry="10" />
      <ellipse fill={steel} cx="13" cy="19" rx="6" ry="5" />
      <circle cx="13" cy="19" r="2" />
      <path
        stroke={black}
        strokeWidth="5"
        fill="none"
        d="M18 4l11 3-11 4 11 4-11 4 11 4"
      />
      <path stroke={steel} fill="none" d="M18 4l11 3-11 4 11 4-11 4 11 4" />
    </>
  ),
  backflowClass: diploma(blue),
  seals: (
    <>
      <circle
        cx="13"
        cy="13"
        r="10"
        fill="none"
        stroke={black}
        strokeWidth="5"
      />
      <circle cx="20" cy="21" r="8" fill="none" stroke={red} strokeWidth="4" />
      <circle cx="24" cy="7" r="5" fill="none" stroke={dark} strokeWidth="3" />
    </>
  ),
  ball: (
    <>
      {brass()}
      <path fill={steel} d="M13 7h6v7h-6z" />
      <path fill={red} d="M2 3h18v6H2z" />
    </>
  ),
  bank: (
    <>
      <path fill={steel} d="M1 21h30v6H1z" />
      {[2, 12, 22].map((x) => (
        <g key={x} transform={"translate(" + x + " 0)"}>
          <path fill={dark} d="M1 6h6v24H1z" />
          <rect width="9" y="11" height="8" fill={green} rx="2" />
        </g>
      ))}
    </>
  ),
  waste: (
    <>
      {brass()}
      <path fill={gold} d="M10 12V8h3V2h6v6h3v5z" />
      <circle cx="16" cy="23" r="3" fill={black} />
    </>
  ),
  locator: (
    <>
      <path fill={gold} d="M2 6h12v19H2z" />
      <path fill={steel} d="M4 9h8v6H4z" />
      <path fill={dark} d="M18 3h11v5h-4v19h5v3H17v-3h4V8h-3z" />
      <path d="M5 20h5" />
      <path stroke={blue} fill="none" d="M16 11q4 5 0 10" />
    </>
  ),
  drip: (
    <>
      <circle
        cx="13"
        cy="14"
        r="10"
        fill="none"
        stroke={black}
        strokeWidth="5"
      />
      <circle cx="13" cy="14" r="5" fill="none" stroke={dark} strokeWidth="3" />
      <path fill={blue} d="M17 20h4v-5h5v5h5v6h-5v5h-5v-5h-4z" />
    </>
  ),
  key: (
    <>
      <path fill={steel} d="M14 6h4v18h3v6h-4v-3h-2v3h-4v-6h3z" />
      <path fill={steel} d="M3 2h26v5H3z" />
    </>
  ),
  shovel: (
    <g transform="rotate(35 16 16)">
      <path fill={gold} d="M14 7h4v15h-4z" />
      <path fill="none" strokeWidth="3" d="M11 3h10l-3 6h-4z" />
      <path fill={steel} d="M9 18h14v6l-7 6-7-6z" />
    </g>
  ),
  toolbox: (
    <>
      <path fill="none" strokeWidth="3" d="M10 10V4h12v6" />
      <rect x="2" y="9" width="28" height="18" rx="2" fill={red} />
      <path d="M2 17h28" />
      <path fill={gold} d="M13 14h6v7h-6z" />
    </>
  ),
};
function Can({ color }: { color: string }) {
  return (
    <>
      <path fill={steel} d="M5 9h22v20H5zM9 3h14v6H9z" />
      <rect x="5" y="13" width="22" height="12" fill={color} />
      <path fill={white} d="M16 15l-3 5q3 5 6 0Z" stroke="none" />
    </>
  );
}
export function PartIcon({ name }: { name: keyof typeof art }) {
  return (
    <svg
      className="icon partIcon"
      aria-hidden="true"
      viewBox="0 0 32 32"
      stroke="#342331"
      strokeWidth="1.8"
      strokeLinejoin="round"
      fill={black}
    >
      {art[name]}
    </svg>
  );
}
