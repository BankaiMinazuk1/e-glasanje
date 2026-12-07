import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="max-w-sm">
          <p className="font-bold text-slate-900">Glasaj</p>
          <p className="mt-2 text-sm text-slate-500">
            Platforma za sigurno elektronsko glasanje i ankete: jedan glas po korisniku, tajnost glasa i
            rezultati u realnom vremenu.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10 text-sm">
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Platforma</p>
            <Link href="/ankete" className="block text-slate-500 hover:text-slate-900">Javne ankete</Link>
            <Link href="/registracija" className="block text-slate-500 hover:text-slate-900">Napravi nalog</Link>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">O projektu</p>
            <p className="text-slate-500">FON · Internet tehnologije</p>
            <p className="text-slate-500">© {new Date().getFullYear()}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
