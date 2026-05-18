import { useEffect, useState } from 'react';
import { activeProviderIdItem } from '../../lib/storage';
import { getAllProviders } from '../../lib/providers/registry';

/** Página de opciones: solo selector de proveedor activo. */
export function App() {
  const [activeId, setActiveId] = useState<string>('dictionary');
  const [isSaving, setIsSaving] = useState(false);
  const iconUrl = browser.runtime.getURL('/translator-subject-svgrepo-com.svg');
  const providers = getAllProviders();

  useEffect(() => {
    activeProviderIdItem.getValue().then(setActiveId);
  }, []);

  async function handleProviderChange(id: string) {
    setActiveId(id);
    setIsSaving(true);
    await activeProviderIdItem.setValue(id);
    setIsSaving(false);
  }

  return (
    <div className="max-w-sm mx-auto p-6 space-y-6 font-sans">
      <div className="flex items-center gap-3">
        <img src={iconUrl} alt="Smart Translator" width={32} height={32} />
        <div>
          <h1 className="text-lg font-bold text-gray-900">Smart Translator</h1>
          <p className="text-xs text-gray-500">Settings</p>
        </div>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="provider-select"
          className="block text-sm font-medium text-gray-700"
        >
          Active Provider
        </label>
        <select
          id="provider-select"
          value={activeId}
          onChange={(e) => handleProviderChange(e.target.value)}
          className="
            w-full text-sm px-3 py-2 rounded-lg
            border border-gray-300
            bg-white text-gray-800
            focus:outline-none focus:ring-2 focus:ring-blue-400
          "
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.displayName}
            </option>
          ))}
        </select>
        {isSaving && <p className="text-xs text-gray-400">Saved.</p>}
      </div>
    </div>
  );
}
