'use client';

import { useState } from 'react';
import { photoSrc, photoSrcSet } from '@/lib/photoSrc';
import { textLinks } from '@/lib/textLinks';
import type { TravelEntry, TravelTab } from '@/lib/travelGuide';

interface Props {
    tabs: TravelTab[];
    entries: TravelEntry[];
    words: { empty: string; moreInfo: string };
}

export default function TravelEntries({ tabs, entries, words }: Props) {
    const [selected, setSelected] = useState(tabs[0]?.id ?? '');
    const shown = tabs.length ? entries.filter((e) => e.tabId === selected) : entries;

    return (
        <>
            {tabs.length > 0 && (
                <div role="tablist" className="flex flex-wrap justify-center gap-2 mb-12">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            role="tab"
                            aria-selected={tab.id === selected}
                            onClick={() => setSelected(tab.id)}
                            className={`px-5 py-2 rounded-full border text-sm font-bold uppercase tracking-widest transition-colors ${
                                tab.id === selected
                                    ? 'bg-accent border-accent text-white'
                                    : 'bg-white border-gray-200 text-gray-600 hover:border-accent'
                            }`}
                        >
                            {tab.name}
                        </button>
                    ))}
                </div>
            )}

            {shown.length === 0 ? (
                <p className="text-center text-gray-500 italic">{words.empty}</p>
            ) : (
                <div className="space-y-10">
                    {shown.map((entry) => (
                        <article key={entry.id} className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                            {entry.photo && (
                                <img
                                    src={photoSrc(`travel-guide/${entry.photo}`, 'large')}
                                    srcSet={photoSrcSet(`travel-guide/${entry.photo}`)}
                                    sizes="(max-width: 768px) 100vw, 768px"
                                    alt={entry.title}
                                    loading="lazy"
                                    className="w-full h-64 sm:h-80 object-cover"
                                />
                            )}
                            <div className="p-8">
                                {entry.title && <h2 className="text-2xl font-serif text-gray-900 mb-3">{entry.title}</h2>}
                                {entry.text && <p className="text-gray-600 leading-relaxed whitespace-pre-line break-words">
                                        {textLinks(entry.text).map((part, i) => part.href
                                            ? <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className="text-accent underline hover:text-accent-dark">{part.text}</a>
                                            : <span key={i}>{part.text}</span>)}
                                    </p>}
                                {entry.link && (
                                    <a
                                        href={entry.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-block mt-6 px-8 py-3 bg-accent text-white hover:bg-accent-dark transition-colors rounded-full uppercase tracking-widest text-sm font-bold"
                                    >
                                        {words.moreInfo}
                                    </a>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </>
    );
}
