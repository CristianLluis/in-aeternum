import type { Metadata } from 'next';
import FadeIn from '@/components/FadeIn';
import { getI18n } from '@/lib/i18n/server';
import { getTravelGuide } from '@/lib/travelGuide';
import TravelEntries from './TravelEntries';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
    return { title: getI18n().m.travelGuide.title };
}

export default function TravelGuidePage() {
    const words = getI18n().m.travelGuide;
    const guide = getTravelGuide();
    // A tab without a name, or an entry with nothing in it yet, is a draft, not content.
    const tabs = guide.tabs.filter((t) => t.name.trim());
    const entries = guide.entries.filter((e) => e.title.trim() || e.text.trim() || e.photo || e.link);

    return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <FadeIn className="text-center mb-16">
                <h1 className="text-4xl md:text-5xl font-serif text-gray-900">{words.heading}</h1>
            </FadeIn>

            <TravelEntries tabs={tabs} entries={entries} words={{ empty: words.empty, moreInfo: words.moreInfo }} />
        </div>
    );
}
