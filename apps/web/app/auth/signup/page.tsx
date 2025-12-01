export default function SignupPage() {
  return (
    <div className="mx-auto mt-16 max-w-md rounded-xl border p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">Create account</h1>
      <form className="mt-4 grid gap-3">
        <label className="text-sm">Email<input type="email" className="mt-1 w-full rounded-md border px-3 py-2" /></label>
        <label className="text-sm">Password<input type="password" className="mt-1 w-full rounded-md border px-3 py-2" /></label>
        <button className="mt-2 rounded-md bg-blue-600 px-4 py-2 text-white">Sign up</button>
      </form>
    </div>
  );
}
