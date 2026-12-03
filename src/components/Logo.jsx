export default function Logo({ light = false, className = '' }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <span className={`font-serif text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-ink-900'}`}>Uzedex</span>
    </div>
  );
}
