import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getTravelGuide, saveTravelGuide, TRAVEL_PHOTOS_DIR } from '@/lib/travelGuide';
import { cleanImageUpload, rejectUpload, safeImageFilename } from '@/lib/uploads';

// Admin only: the middleware asks for the cookie on everything under /api/admin.
// The guest page reads the entries on the server and needs no public endpoint.

export async function GET() {
    return NextResponse.json(getTravelGuide());
}

/** Save all tabs and entries, in the order they are shown. */
export async function PUT(request: Request) {
    try {
        const { tabs, entries } = await request.json();
        if (!Array.isArray(tabs) || !Array.isArray(entries)) {
            return NextResponse.json({ error: 'Missing tabs or entries' }, { status: 400 });
        }
        saveTravelGuide(tabs, entries);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Travel guide save error:', error);
        return NextResponse.json({ error: 'Save failed' }, { status: 500 });
    }
}

/** Upload one photo; the entry that uses it is saved by PUT. */
export async function POST(request: Request) {
    try {
        const file = (await request.formData()).get('file');
        if (!(file instanceof File)) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        const problem = rejectUpload(file);
        const filename = safeImageFilename(file.name);
        if (problem || !filename) {
            return NextResponse.json({ error: problem || 'Unsupported image type' }, { status: 400 });
        }
        fs.mkdirSync(TRAVEL_PHOTOS_DIR, { recursive: true });
        fs.writeFileSync(path.join(TRAVEL_PHOTOS_DIR, filename), await cleanImageUpload(file));
        return NextResponse.json({ filename });
    } catch (error) {
        console.error('Travel guide upload error:', error);
        return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }
}
