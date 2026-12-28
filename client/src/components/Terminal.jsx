// Adapted from 21st.dev "Split Developer Hero with Interactive Code Terminal" (@themeocean).
import { useEffect, useState } from 'react';
import { splitList } from '../lib/api.js';

// Types each command, then shows its output, one after another.
function Lines({ lines, animate }) {
  const total = lines.reduce((sum, [command]) => sum + command.length + 6, 0);
  const [step, setStep] = useState(animate ? 0 : total);

  useEffect(() => {
    if (step >= total) return;
    const timer = setTimeout(() => setStep(step + 1), 45);
    return () => clearTimeout(timer);
  }, [step, total]);

  let used = 0;
  return lines.map(([command, output]) => {
    const typed = step - used;
    used += command.length + 6; // a short pause after each command
    return (
      <div key={command} className={typed > 0 ? '' : 'invisible'}>
        <p className="text-muted"><span className="text-accent">$ </span>{command.slice(0, Math.max(typed, 0))}</p>
        <p className={`break-words ${typed > command.length + 2 ? '' : 'invisible'}`}>{output}</p>
      </div>
    );
  });
}

export default function Terminal({ profile, skills, projects, animate }) {
  const tabs = {
    whoami: [
      ['whoami', profile.name],
      ['cat role.txt', profile.role],
      ['cat status.txt', profile.status],
    ],
    skills: skills.map((s) => [`ls ${s.group.toLowerCase().replace(/\s+/g, '-')}/`, splitList(s.items).join('  ')]),
    projects: [['ls projects/', projects.length ? projects.map((p) => p.title).join('  ') : 'first project coming soon']],
  };
  const [tab, setTab] = useState('whoami');

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-card shadow-2xl shadow-black/60">
      <div className="flex items-center gap-2 border-b border-line px-4 py-2">
        <span aria-hidden="true" className="mr-2 flex gap-1.5">
          {[0, 1, 2].map((i) => <i key={i} className="size-2.5 rounded-full bg-line" />)}
        </span>
        {Object.keys(tabs).map((name) => (
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}
            className={`min-h-11 rounded-md px-3 font-mono text-xs ${tab === name ? 'text-accent' : 'text-muted hover:text-fg'}`}>
            {name}
          </button>
        ))}
      </div>
      <div className="min-h-64 space-y-4 p-5 font-mono text-sm leading-6">
        <Lines key={tab} lines={tabs[tab]} animate={animate} />
        <p aria-hidden="true"><span className="text-accent">$ </span><span className="caret">▋</span></p>
      </div>
    </div>
  );
}
