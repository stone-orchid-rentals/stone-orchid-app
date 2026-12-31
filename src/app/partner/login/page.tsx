import { partnerLogin } from "./actions";

export default async function PartnerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="app-gradient-plum relative w-full max-w-sm overflow-hidden rounded-2xl p-8 text-white shadow-[0_30px_60px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-brand-gold-light/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-14 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

        <img
          src="https://images.squarespace-cdn.com/content/v1/67180d349302aa03f9d86b36/462ba248-8b88-45c7-9242-edfdde006d88/Stone_Orchid_Header_Logo_480.png?format=100w"
          alt="Stone Orchid Rentals"
          className="relative h-14 w-14 rounded-full object-cover ring-2 ring-brand-gold-light/60"
        />
        <h1 className="relative mt-4 font-brand-heading text-2xl font-semibold">G&amp;G Corner</h1>
        <p className="relative mt-1 text-sm text-white/60">Partner access only.</p>

        {error && <p className="relative mt-4 text-sm text-red-300">Incorrect password.</p>}

        <form action={partnerLogin} className="relative mt-6 space-y-3">
          <input type="hidden" name="next" value={next ?? "/partner"} />
          <input
            name="password"
            type="password"
            placeholder="Password"
            autoFocus
            className="w-full rounded-lg border border-white/15 bg-white/10 p-2.5 text-white placeholder:text-white/40 focus:border-brand-gold-light focus:outline-none"
          />
          <button
            type="submit"
            className="w-full rounded-full bg-white px-4 py-2.5 font-medium text-brand-plum shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
          >
            Sign in
          </button>
        </form>
      </div>
    </main>
  );
}
