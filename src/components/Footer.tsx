export default function Footer() {
  return (
    <footer className="border-t border-[#262626] bg-[#0a0a0a]">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="label">Only publicly available information</p>
        <p className="font-mono text-[11px] text-neutral-500">
          Data via Nexray API · Not affiliated with any platform
        </p>
      </div>
    </footer>
  );
}
