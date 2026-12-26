import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;

  return (
    <main className="mx-auto max-w-sm p-8 mt-20 space-y-6">
      <h1 className="text-2xl font-semibold">Stone Orchid Rentals</h1>
      <p className="text-sm text-gray-500">Staff access only.</p>

      {error && <p className="text-sm text-red-600">Incorrect password.</p>}

      <form action={login} className="space-y-3">
        <input type="hidden" name="next" value={next ?? "/"} />
        <input
          name="password"
          type="password"
          placeholder="Password"
          autoFocus
          className="w-full rounded border p-2"
        />
        <button type="submit" className="w-full rounded-lg bg-brand-plum px-4 py-2 text-white">
          Sign in
        </button>
      </form>
    </main>
  );
}
