'use client';

import { useCallback, useEffect, useState } from 'react';
import { AutosaveHeader, useAutosave } from '@/components/admin/useAutosave';
import { photoSrc } from '@/lib/photoSrc';
import type { TravelEntry, TravelGuide, TravelTab } from '@/lib/travelGuide';

const INPUT = 'block w-full rounded-lg border-gray-300 shadow-sm focus:border-accent focus:ring-accent sm:text-sm p-2 border text-gray-900';

export default function AdminTravelGuide() {
    const [guide, setGuide] = useState<TravelGuide>({ tabs: [], entries: [] });
    const [selected, setSelected] = useState('');
    const [newTab, setNewTab] = useState('');
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetch('/api/admin/travel-guide')
            .then((res) => { if (!res.ok) throw new Error(String(res.status)); return res.json(); })
            .then((data: TravelGuide) => { setGuide(data); setLoaded(true); })
            .catch(() => setError('Could not load the travel guide. Reload the page to try again.'));
    }, []);

    const save = useCallback(async (value: TravelGuide) => {
        const res = await fetch('/api/admin/travel-guide', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(value),
        });
        if (!res.ok) throw new Error(String(res.status));
    }, []);

    const { state, retry } = useAutosave({ value: guide, ready: loaded, save });

    const { tabs, entries } = guide;
    const current = tabs.find((t) => t.id === selected) ?? tabs[0];
    const tabIndex = current ? tabs.indexOf(current) : -1;
    const shown = current ? entries.filter((e) => e.tabId === current.id) : entries;

    const setTabs = (change: (list: TravelTab[]) => TravelTab[]) =>
        setGuide((g) => ({ ...g, tabs: change(g.tabs) }));
    const setEntries = (change: (list: TravelEntry[]) => TravelEntry[]) =>
        setGuide((g) => ({ ...g, entries: change(g.entries) }));

    const addTab = () => {
        const name = newTab.trim();
        if (!name) return;
        const id = `${Date.now()}`;
        // The first tab takes in the entries written before there were tabs.
        setGuide((g) => ({
            tabs: [...g.tabs, { id, name }],
            entries: g.tabs.length ? g.entries : g.entries.map((e) => ({ ...e, tabId: id })),
        }));
        setSelected(id);
        setNewTab('');
    };

    const moveTab = (to: number) =>
        setTabs((list) => {
            const next = [...list];
            next.splice(to, 0, ...next.splice(tabIndex, 1));
            return next;
        });

    const removeTab = () => {
        if (!current) return;
        const count = shown.length;
        // Deleting the only tab keeps its entries: the page just loses its tab bar.
        const last = tabs.length === 1;
        const warning = last || !count
            ? `Delete the tab "${current.name}"?`
            : `Delete the tab "${current.name}" and its ${count} ${count === 1 ? 'entry' : 'entries'}?`;
        if (!confirm(warning)) return;
        setGuide((g) => ({
            tabs: g.tabs.filter((t) => t.id !== current.id),
            entries: last
                ? g.entries.map((e) => ({ ...e, tabId: '' }))
                : g.entries.filter((e) => e.tabId !== current.id),
        }));
        setSelected('');
    };

    const change = (id: string, patch: Partial<TravelEntry>) =>
        setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));

    /** Swap with the neighbour shown above or below, which may not be next in the full list. */
    const move = (index: number, step: -1 | 1) => {
        const a = shown[index].id;
        const b = shown[index + step].id;
        setEntries((list) => {
            const next = [...list];
            const i = next.findIndex((e) => e.id === a);
            const j = next.findIndex((e) => e.id === b);
            [next[i], next[j]] = [next[j], next[i]];
            return next;
        });
    };

    const remove = (id: string) => {
        if (confirm('Delete this entry?')) setEntries((list) => list.filter((e) => e.id !== id));
    };

    const add = () =>
        setEntries((list) => [...list, { id: `${Date.now()}`, tabId: current?.id ?? '', title: '', text: '', photo: '', link: '' }]);

    const upload = async (id: string, file: File) => {
        setError('');
        const body = new FormData();
        body.append('file', file);
        const res = await fetch('/api/admin/travel-guide', { method: 'POST', body });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return setError(data.error || 'Upload failed');
        change(id, { photo: data.filename });
    };

    return (
        <div className="max-w-4xl">
            <AutosaveHeader
                title="Travel Guide"
                subtitle="Directions, places to stay and tips for your guests. Changes save themselves."
                state={state}
                onRetry={retry}
            />
            {error && <p className="mb-4 text-sm text-red-600" role="alert">{error}</p>}

            <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200 mb-6 grid gap-4">
                <h2 className="text-lg font-semibold text-gray-900">Tabs</h2>
                {tabs.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setSelected(tab.id)}
                                aria-pressed={tab.id === current?.id}
                                className={`px-4 py-2 rounded-full border text-sm font-medium ${tab.id === current?.id ? 'bg-accent border-accent text-white' : 'border-gray-300 text-gray-700 hover:border-accent'}`}
                            >
                                {tab.name || 'Unnamed tab'}
                            </button>
                        ))}
                    </div>
                )}
                {current && (
                    <div className="flex flex-wrap items-end gap-3 text-sm">
                        <label className="flex-1 min-w-48 font-medium text-gray-700">
                            Name of this tab
                            <input className={INPUT} value={current.name} onChange={(e) => setTabs((list) => list.map((t) => (t.id === current.id ? { ...t, name: e.target.value } : t)))} />
                        </label>
                        <button onClick={() => moveTab(tabIndex - 1)} disabled={tabIndex === 0} className="p-2 text-gray-500 disabled:opacity-30" title="Move left">←</button>
                        <button onClick={() => moveTab(tabIndex + 1)} disabled={tabIndex === tabs.length - 1} className="p-2 text-gray-500 disabled:opacity-30" title="Move right">→</button>
                        <button onClick={removeTab} className="p-2 text-red-500">Delete tab</button>
                    </div>
                )}
                <form className="flex gap-3" onSubmit={(e) => { e.preventDefault(); addTab(); }}>
                    <input className={INPUT} value={newTab} placeholder="New tab name, e.g. Hotels" aria-label="New tab name" onChange={(e) => setNewTab(e.target.value)} />
                    <button type="submit" disabled={!loaded || !newTab.trim()} className="shrink-0 px-4 rounded-lg bg-accent text-white text-sm font-medium disabled:opacity-40">
                        Add tab
                    </button>
                </form>
            </div>

            <div className="space-y-6">
                {shown.map((entry, index) => (
                    <div key={entry.id} className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200 grid gap-4">
                        <div className="flex justify-end gap-3 text-sm">
                            <button onClick={() => move(index, -1)} disabled={index === 0} className="text-gray-500 disabled:opacity-30" title="Move up">↑</button>
                            <button onClick={() => move(index, 1)} disabled={index === shown.length - 1} className="text-gray-500 disabled:opacity-30" title="Move down">↓</button>
                            <button onClick={() => remove(entry.id)} className="text-red-500">Delete</button>
                        </div>
                        <label className="block text-sm font-medium text-gray-700">
                            Heading
                            <input className={INPUT} value={entry.title} placeholder="Getting there" onChange={(e) => change(entry.id, { title: e.target.value })} />
                        </label>
                        <label className="block text-sm font-medium text-gray-700">
                            Text
                            <textarea className={INPUT} rows={5} value={entry.text} onChange={(e) => change(entry.id, { text: e.target.value })} />
                            <span className="block mt-1 text-xs font-normal text-gray-400">For a link, write <code>[link text](https://example.com)</code></span>
                        </label>
                        <label className="block text-sm font-medium text-gray-700">
                            Link (optional)
                            <input className={INPUT} value={entry.link} placeholder="https://" onChange={(e) => change(entry.id, { link: e.target.value })} />
                        </label>
                        <div className="text-sm font-medium text-gray-700">
                            Photo (optional)
                            {entry.photo && (
                                <div className="my-2 flex items-end gap-3">
                                    <img src={photoSrc(`travel-guide/${entry.photo}`, 'thumb')} alt="" className="h-32 rounded-lg object-cover" />
                                    <button onClick={() => change(entry.id, { photo: '' })} className="text-red-500 font-normal">Remove photo</button>
                                </div>
                            )}
                            <input
                                type="file"
                                accept="image/*"
                                className="block mt-1 text-sm font-normal"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    if (file) void upload(entry.id, file);
                                }}
                            />
                        </div>
                    </div>
                ))}

                <button
                    onClick={add}
                    disabled={!loaded}
                    className="w-full py-4 border-2 border-dashed border-gray-300 rounded-2xl text-gray-500 hover:border-accent hover:text-accent font-medium"
                >
                    + Add entry{current ? ` to ${current.name || 'this tab'}` : ''}
                </button>
            </div>
        </div>
    );
}
