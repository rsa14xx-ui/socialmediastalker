export default function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-[#262626] bg-[#0a0a0a]">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4">
        <a href="/" className="flex items-center gap-3" aria-label="SocialMediaStalker home">
          <span className="corners inline-block h-5 w-5 bg-white" aria-hidden="true" />
          <span className="font-mono text-[13px] font-semibold uppercase tracking-[0.18em]">
            SocialMediaStalker
          </span>
        </a>
        <span className="label hidden sm:inline">Public data only</span>
      </div>
    </header>
  );
}
