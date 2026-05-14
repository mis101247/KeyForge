import Link from 'next/link';

const links = [
  { href: '/strategies', label: 'Strategies' },
  { href: '/experiments', label: 'Experiments' },
  { href: '/scenarios', label: 'Scenarios' },
];

export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white md:block">
      <nav className="sticky top-14 flex flex-col gap-1 p-4">
        {links.map((link) => (
          <Link
            className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
            href={link.href}
            key={link.href}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
