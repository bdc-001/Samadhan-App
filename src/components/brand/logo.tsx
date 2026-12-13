type LogoProps = {
  size?: number;
  variant?: "primary" | "reversed" | "monochrome";
  withWordmark?: boolean;
  hindi?: boolean;
};

export function SamadhanMark({ size = 32, variant = "primary" }: LogoProps) {
  const arch = variant === "reversed" ? "#FFFFFF" : variant === "monochrome" ? "#191C24" : "#254CE5";
  const inner = variant === "reversed" ? "#E8EDFF" : variant === "monochrome" ? "#191C24" : "#273A57";
  const check = variant === "reversed" ? "#FFFFFF" : variant === "monochrome" ? "#191C24" : "#254CE5";
  const saffron = variant === "monochrome" ? "#191C24" : "#C67532";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path
        d="M18 84V46C18 25 32 14 50 14C68 14 82 25 82 46V84"
        stroke={arch}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M32 84V49C32 36 40 28 50 28C60 28 68 36 68 49V84"
        stroke={inner}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M38 56L47 66L64 44" stroke={check} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="20" r="3.2" fill={saffron} />
      <path d="M14 86H86" stroke={inner} strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function SamadhanLogo({ size = 32, variant = "primary", withWordmark = true, hindi = false }: LogoProps) {
  const word = variant === "reversed" ? "#FFFFFF" : "#191C24";
  const sub = variant === "reversed" ? "#E8EDFF" : "#62666E";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <SamadhanMark size={size} variant={variant} />
      {withWordmark ? (
        <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.1 }}>
          <span
            className={hindi ? "font-hindi" : undefined}
            style={{ color: word, fontWeight: 600, fontSize: size >= 48 ? 28 : 18, letterSpacing: "-0.03em" }}
          >
            {hindi ? "समाधान" : "Samadhan"}
          </span>
          {size >= 48 ? (
            <span style={{ color: sub, fontSize: 11, fontWeight: 500 }}>Independent consumer assistance</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
