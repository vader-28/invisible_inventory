export function EnvMissing(props: { missing: string[] }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-50 px-6 py-10 text-center">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">Configuration needed</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          Create <code className="rounded bg-slate-200 px-1 py-0.5 text-xs">apps/pwa/.env.local</code> from{' '}
          <code className="rounded bg-slate-200 px-1 py-0.5 text-xs">.env.example</code> and set:
        </p>
        <ul className="mt-4 list-inside list-disc text-left text-sm text-slate-800">
          {props.missing.map((k) => (
            <li key={k}>
              <code className="text-xs">{k}</code>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-slate-500">Restart the dev server after you save .env.local.</p>
      </div>
    </div>
  )
}
