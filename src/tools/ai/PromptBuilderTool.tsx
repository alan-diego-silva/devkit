import { useState } from 'react';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';
import { PromptBuildPanel } from './PromptBuildPanel';
import { PromptLibraryPanel, type IncomingPrompt } from './PromptLibraryPanel';

type Tab = 'build' | 'library';

export default function PromptBuilderTool() {
  const { tr } = useI18n();
  const [tab, setTab] = useToolState<Tab>('tab', 'build');
  const [incoming, setIncoming] = useState<IncomingPrompt | null>(null);

  const tabs: Array<[Tab, string]> = [
    ['build', tr('Build a prompt')],
    ['library', tr('My library')],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`jk-btn text-xs ${tab === id ? 'jk-btn-primary' : ''}`}>
            {label}
          </button>
        ))}
      </div>
      {/* Both panels stay mounted so the builder keeps its fields while you browse the library. */}
      <div hidden={tab !== 'build'}>
        <PromptBuildPanel
          onSave={(title, body) => {
            setIncoming({ title, body, nonce: Date.now() });
            setTab('library');
          }}
        />
      </div>
      <div hidden={tab !== 'library'}>
        <PromptLibraryPanel incoming={incoming} />
      </div>
    </div>
  );
}
