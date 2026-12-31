import fs from 'fs';
import path from 'path';
import { writeJsonAtomic } from '@/lib/config';
import { PHOTOS_DIR } from '@/lib/uploads';

export interface TravelTab {
    id: string;
    name: string;
}

export interface TravelGuide {
    tabs: TravelTab[];
    entries: TravelEntry[];
}

export interface TravelEntry {
    id: string;
    /** The tab it sits under; empty while there are no tabs. */
    tabId: string;
    title: string;
    text: string;
    /** A filename inside `public/photos/travel-guide`, or empty. */
    photo: string;
    link: string;
}

const CONFIG_PATH = path.join(process.cwd(), 'public/config/travel-guide.json');
export const TRAVEL_PHOTOS_DIR = path.join(PHOTOS_DIR, 'travel-guide');

export function getTravelGuide(): TravelGuide {
    const stored = fs.existsSync(CONFIG_PATH) ? JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) : {};
    const tabs: TravelTab[] = stored.tabs || [];
    const ids = new Set(tabs.map((t) => t.id));
    // An entry without a tab (written before there were any) belongs to the first one.
    const entries: TravelEntry[] = (stored.entries || []).map((e: TravelEntry) => ({
        ...e,
        tabId: ids.has(e.tabId) ? e.tabId : tabs[0]?.id ?? '',
    }));
    return { tabs, entries };
}

/** Web, mail and phone links only; a bare address such as `hotel.com` gets https. */
export function cleanLink(value: unknown): string {
    const link = typeof value === 'string' ? value.trim() : '';
    if (!link) return '';
    if (/^(https?:\/\/|mailto:|tel:)/i.test(link)) return link;
    return /^[a-z][a-z0-9+.-]*:/i.test(link) ? '' : `https://${link}`;
}

export function saveTravelGuide(inputTabs: unknown[], inputEntries: unknown[]) {
    const text = (value: unknown) => (typeof value === 'string' ? value : '');
    const tabs: TravelTab[] = inputTabs.map((raw) => {
        const t = (raw ?? {}) as Record<string, unknown>;
        return { id: text(t.id), name: text(t.name) };
    });
    const entries: TravelEntry[] = inputEntries.map((raw) => {
        const e = (raw ?? {}) as Record<string, unknown>;
        const photo = text(e.photo);
        return {
            id: text(e.id),
            tabId: text(e.tabId),
            title: text(e.title),
            text: text(e.text),
            photo: /^[\w-]+\.[a-z]+$/i.test(photo) ? photo : '',
            link: cleanLink(e.link),
        };
    });

    // Delete the photos this save stops using.
    const kept = new Set(entries.map((e) => e.photo));
    const dropped = getTravelGuide().entries.map((e) => e.photo).filter((p) => p && !kept.has(p));
    writeJsonAtomic(CONFIG_PATH, { tabs, entries });
    for (const photo of dropped) fs.rmSync(path.join(TRAVEL_PHOTOS_DIR, path.basename(photo)), { force: true });
}
