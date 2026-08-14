import { requirePermission } from "@/lib/auth/session";
import {
  INTEGRATION_CATEGORIES,
  INTEGRATION_TEMPLATES,
  getTemplate,
} from "@/lib/integrations/catalog";
import {
  ensureDefaultIntegrations,
  listIntegrations,
  maskSecret,
} from "@/lib/integrations/store";
import {
  createIntegrationFromTemplate,
  deleteIntegrationAction,
  seedIntegrationsFromEnv,
  setPrimaryIntegrationAction,
  toggleIntegrationAction,
  updateIntegration,
} from "@/app/(admin)/admin/actions";

export default async function AdminIntegrationsPage() {
  await requirePermission("settings.manage");
  await ensureDefaultIntegrations();
  const integrations = await listIntegrations();

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl">Integrations</h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">
            Add, edit, disable, or delete API providers here. Env vars still work as fallback.
            Set one <strong>primary</strong> per category (AI, social, email, …).
          </p>
        </div>
        <form action={seedIntegrationsFromEnv}>
          <button className="border border-line px-3 py-2 text-xs uppercase tracking-wider">
            Sync catalog from env
          </button>
        </form>
      </div>

      <section className="border border-line bg-paper p-5 space-y-4">
        <h2 className="font-[family-name:var(--font-display)] text-2xl">Add integration</h2>
        <form action={createIntegrationFromTemplate} className="grid gap-3 md:grid-cols-2">
          <label className="text-sm md:col-span-2">
            Template
            <select name="templateSlug" className="mt-1 w-full border border-line px-3 py-2" required>
              {INTEGRATION_TEMPLATES.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name} · {t.category} — {t.description}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Display name
            <input name="name" className="mt-1 w-full border border-line px-3 py-2" placeholder="Optional override" />
          </label>
          <label className="text-sm">
            API key / token
            <input
              name="apiKey"
              type="password"
              autoComplete="off"
              className="mt-1 w-full border border-line px-3 py-2"
              placeholder="Paste key (leave blank for RSS / no-key providers)"
            />
          </label>
          <label className="text-sm">
            Model / from / client / feeds
            <input
              name="model"
              className="mt-1 w-full border border-line px-3 py-2"
              placeholder="e.g. gpt-4o-mini (OpenAI)"
            />
            <input
              name="from"
              className="mt-2 w-full border border-line px-3 py-2"
              placeholder="from@habarimali.news (Resend)"
            />
            <input
              name="profileKey"
              type="password"
              className="mt-2 w-full border border-line px-3 py-2"
              placeholder="Ayrshare profile key (optional)"
            />
            <textarea
              name="feeds"
              rows={3}
              className="mt-2 w-full border border-line px-3 py-2 text-sm"
              placeholder="RSS feed URLs, one per line"
            />
            <input
              name="clientId"
              className="mt-2 w-full border border-line px-3 py-2"
              placeholder="AdSense ca-pub-… / GA measurement ID via measurementId"
            />
            <input
              name="measurementId"
              className="mt-2 w-full border border-line px-3 py-2"
              placeholder="G-XXXXXXXX"
            />
            <input
              name="baseUrl"
              className="mt-2 w-full border border-line px-3 py-2"
              placeholder="Custom base URL"
            />
            <input
              name="extra"
              className="mt-2 w-full border border-line px-3 py-2"
              placeholder="Custom extra config"
            />
          </label>
          <label className="text-sm md:col-span-2">
            Notes
            <input name="notes" className="mt-1 w-full border border-line px-3 py-2" />
          </label>
          <label className="text-sm flex items-center gap-2">
            <input type="checkbox" name="isPrimary" /> Set as primary for its category
          </label>
          <div className="md:col-span-2">
            <button className="bg-teal text-paper px-4 py-2 text-xs uppercase tracking-wider">
              Add
            </button>
          </div>
        </form>
      </section>

      {INTEGRATION_CATEGORIES.map((cat) => {
        const rows = integrations.filter((i: (typeof integrations)[number]) => i.category === cat.id);
        if (!rows.length) return null;
        return (
          <section key={cat.id} className="space-y-3">
            <h2 className="font-[family-name:var(--font-display)] text-2xl">{cat.label}</h2>
            <div className="space-y-4">
              {rows.map((row: (typeof integrations)[number]) => {
                const template = getTemplate(row.driver) || getTemplate(row.slug);
                const fields = template?.fields || [
                  { key: "apiKey", label: "API key", secret: true },
                  { key: "baseUrl", label: "Base URL", config: true },
                  { key: "extra", label: "Extra", config: true },
                ];
                return (
                  <div key={row.id} className="border border-line bg-paper p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                      <div>
                        <div className="font-medium">
                          {row.name}{" "}
                          <span className="text-xs text-muted uppercase tracking-wider">
                            {row.driver}
                            {row.isPrimary ? " · primary" : ""}
                            {!row.isEnabled ? " · disabled" : ""}
                          </span>
                        </div>
                        <div className="text-xs text-muted mt-1">slug: {row.slug}</div>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <form action={toggleIntegrationAction.bind(null, row.id, !row.isEnabled)}>
                          <button className="border border-line px-2 py-1">
                            {row.isEnabled ? "Disable" : "Enable"}
                          </button>
                        </form>
                        {!row.isPrimary && (
                          <form action={setPrimaryIntegrationAction.bind(null, row.id)}>
                            <button className="border border-line px-2 py-1">Make primary</button>
                          </form>
                        )}
                        <form action={deleteIntegrationAction.bind(null, row.id)}>
                          <button className="border border-line px-2 py-1 text-red-800">
                            Delete
                          </button>
                        </form>
                      </div>
                    </div>

                    <form action={updateIntegration.bind(null, row.id)} className="grid gap-2 md:grid-cols-2">
                      <label className="text-sm">
                        Name
                        <input
                          name="name"
                          defaultValue={row.name}
                          className="mt-1 w-full border border-line px-3 py-2"
                        />
                      </label>
                      <label className="text-sm flex items-center gap-4 mt-6">
                        <span className="flex items-center gap-2">
                          <input type="checkbox" name="isEnabled" defaultChecked={row.isEnabled} />{" "}
                          Enabled
                        </span>
                        <span className="flex items-center gap-2">
                          <input type="checkbox" name="isPrimary" defaultChecked={row.isPrimary} />{" "}
                          Primary
                        </span>
                      </label>
                      {fields.map((field) => (
                        <label key={field.key} className="text-sm md:col-span-2">
                          {field.label}
                          {field.secret ? (
                            <input
                              name={field.key}
                              type="password"
                              autoComplete="off"
                              placeholder={
                                row.secrets[field.key]
                                  ? `Saved: ${maskSecret(row.secrets[field.key])} — leave blank to keep`
                                  : "Not set"
                              }
                              className="mt-1 w-full border border-line px-3 py-2"
                            />
                          ) : field.key === "feeds" ? (
                            <textarea
                              name={field.key}
                              rows={3}
                              defaultValue={row.config[field.key] || ""}
                              className="mt-1 w-full border border-line px-3 py-2"
                            />
                          ) : (
                            <input
                              name={field.key}
                              defaultValue={row.config[field.key] || ""}
                              className="mt-1 w-full border border-line px-3 py-2"
                            />
                          )}
                        </label>
                      ))}
                      <label className="text-sm md:col-span-2">
                        Notes
                        <input
                          name="notes"
                          defaultValue={row.notes || ""}
                          className="mt-1 w-full border border-line px-3 py-2"
                        />
                      </label>
                      <div>
                        <button className="border border-teal px-3 py-1.5 text-xs uppercase tracking-wider text-teal-deep">
                          Save changes
                        </button>
                      </div>
                    </form>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {!integrations.length && (
        <p className="text-sm text-muted">No integrations yet — use Add above or Sync from env.</p>
      )}
    </div>
  );
}
