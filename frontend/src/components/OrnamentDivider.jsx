export default function OrnamentDivider({ className = "", compact = false }) {
  return (
    <div className={`flex items-center justify-center gap-4 ${compact ? "my-4" : "my-8"} ${className}`}>
      <div className="h-[1px] flex-1 max-w-[160px] bg-gradient-to-r from-transparent via-[#80663C]/70 to-[#C5A15A]/90" />
      <svg
        width="28"
        height="20"
        viewBox="0 0 28 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-[#C5A15A] shrink-0"
      >
        <path
          d="M14 1L17.2 6.8L23.5 5.2L19.5 10L23.5 14.8L17.2 13.2L14 19L10.8 13.2L4.5 14.8L8.5 10L4.5 5.2L10.8 6.8L14 1Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="currentColor"
          fillOpacity="0.18"
        />
        <circle cx="14" cy="10" r="2" fill="currentColor" />
      </svg>
      <div className="h-[1px] flex-1 max-w-[160px] bg-gradient-to-l from-transparent via-[#80663C]/70 to-[#C5A15A]/90" />
    </div>
  );
}
