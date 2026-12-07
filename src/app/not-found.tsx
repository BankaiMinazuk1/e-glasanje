import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold text-brand-600">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Stranica nije pronađena</h1>
      <p className="mt-3 text-slate-500">Stranica koju tražite ne postoji ili je premeštena.</p>
      <Link href="/" className="mt-6 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700">
        Nazad na početnu
      </Link>
    </div>
  );
}
