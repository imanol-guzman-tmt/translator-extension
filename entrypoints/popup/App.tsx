import { useEffect, useState } from 'react';
import { activeProviderIdItem } from '../../lib/storage';
import { getAllProviders } from '../../lib/providers/registry';

/** Popup: muestra el proveedor activo con el ícono real de la extensión. */
export function App() {
  const [activeId, setActiveId] = useState<string>('dictionary');
  const iconUrl = browser.runtime.getURL('/translator-subject-svgrepo-com.svg');

  useEffect(() => {
    activeProviderIdItem.getValue().then(setActiveId);
  }, []);

  const providers = getAllProviders();
  const active = providers.find((p) => p.id === activeId);

  function openOptions() {
    browser.runtime.openOptionsPage();
  }

  return (
    <div className="p-4 space-y-4 font-sans bg-white min-h-screen">
      <div className="flex items-center gap-2">
        <img src={iconUrl} alt="Smart Translator" width={24} height={24} />
        <h1 className="text-sm font-semibold text-gray-800">
          Smart Translator
        </h1>
      </div>

      <div className="space-y-1">
        <p className="text-xs text-gray-500">Active provider</p>
        <p className="text-sm font-medium text-gray-800">
          {active?.displayName ?? activeId}
        </p>
      </div>

      <button
        onClick={openOptions}
        className="w-full text-sm py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors"
      >
        Settings
      </button>
    </div>
  );
}
