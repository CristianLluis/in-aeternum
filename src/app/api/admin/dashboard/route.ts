import { SHOW_OUR_STORY } from '@/lib/features';
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import pool from '@/lib/db';
import { buildActivityFeed } from '@/lib/activity';
import { weddingDateTime } from '@/lib/weddingDate';

const SITE_CONFIG_PATH = path.join(process.cwd(), 'public/config/site.json');
const PHOTOS_CONFIG_PATH = path.join(process.cwd(), 'public/config/photos.json');
const TIMELINE_CONFIG_PATH = path.join(process.cwd(), 'public/config/timeline.json');

function readJson(filePath: string) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export async function GET() {
  const client = await pool.connect();
  try {
    const siteConfig = readJson(SITE_CONFIG_PATH) || {};
    const photosData = readJson(PHOTOS_CONFIG_PATH) || { photos: [] };
    const timelineData = readJson(TIMELINE_CONFIG_PATH) || { milestones: [] };

    const photos: { id?: unknown; hearted?: boolean; title?: unknown; alt?: unknown; filename?: unknown }[] = photosData.photos || [];
    const milestones: { id?: unknown; title?: unknown; date?: unknown }[] = timelineData.milestones || [];

    // RSVP stats
    const rsvpResult = await client.query(`
      SELECT
        COUNT(*) FILTER (WHERE attending IS NOT NULL)::int AS total,
        COUNT(*) FILTER (WHERE attending = true)::int AS attending,
        COUNT(*) FILTER (WHERE attending = false)::int AS declined,
        COALESCE(SUM(number_of_guests) FILTER (WHERE attending = true), 0)::int AS total_guests
      FROM rsvps
    `);

    // Guest list stats
    const guestResult = await client.query(`
      SELECT
        COUNT(*)::int AS total_invited,
        COALESCE(SUM(party_size), 0)::int AS total_party_size,
        COUNT(*) FILTER (WHERE rsvp_status = 'attending')::int AS confirmed,
        COUNT(*) FILTER (WHERE rsvp_status = 'declined')::int AS declined_guests,
        COUNT(*) FILTER (WHERE side = 'bride')::int AS bride_side,
        COUNT(*) FILTER (WHERE side = 'groom')::int AS groom_side,
        COUNT(*) FILTER (WHERE invited = true AND (rsvp_status IS NULL OR rsvp_status NOT IN ('attending', 'declined', 'likely_not_coming')))::int AS pending,
        COALESCE(SUM(party_size) FILTER (WHERE rsvp_status = 'likely_not_coming'), 0)::int AS likely_not_coming
      FROM guest_list
    `);

    // Recent RSVPs (last 5)
    const recentResult = await client.query(`
      SELECT guest_name, attending, number_of_guests, created_at
      FROM rsvps
      WHERE attending IS NOT NULL
      ORDER BY created_at DESC
      LIMIT 5
    `);

    // WIP toggles
    const wipResult = await client.query(`
      SELECT page_label, is_wip, is_hidden FROM wip_toggles
      WHERE $1 OR page_path <> '/our-story'
      ORDER BY page_label
    `, [SHOW_OUR_STORY]);

    // Recent activity feed — assembled from existing timestamps, never fatal.
    let activity: Awaited<ReturnType<typeof buildActivityFeed>> = [];
    try {
      activity = await buildActivityFeed(client, photos, SHOW_OUR_STORY ? milestones : []);
    } catch (e) {
      console.error('Dashboard activity feed error:', e);
    }

    const rsvp = rsvpResult.rows[0];
    const guests = guestResult.rows[0];

    // Countdown
    let daysUntil: number | null = null;
    const weddingAt = weddingDateTime(siteConfig.weddingDate, siteConfig.weddingTime);
    if (weddingAt) {
      daysUntil = Math.ceil((weddingAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    }

    // Days left before the RSVP deadline. Stored as YYYY-MM-DD (date picker) or
    // legacy free text. Same whole-day math as the public RSVP page.
    let rsvpDaysLeft: number | null = null;
    if (siteConfig.rsvpDeadline && /^\d{4}-\d{2}-\d{2}$/.test(siteConfig.rsvpDeadline)) {
      const [y, m, d] = siteConfig.rsvpDeadline.split('-').map(Number);
      const deadline = new Date(y, m - 1, d);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      rsvpDaysLeft = Math.round((deadline.getTime() - today.getTime()) / 86_400_000);
    }

    return NextResponse.json({
      siteConfig,
      countdown: { daysUntil, rsvpDaysLeft },
      rsvp: {
        total: rsvp.total,
        attending: rsvp.attending,
        declined: rsvp.declined,
        totalGuests: rsvp.total_guests,
      },
      guestList: {
        totalInvited: guests.total_invited,
        totalPartySize: guests.total_party_size,
        confirmed: guests.confirmed,
        declined: guests.declined_guests,
        brideSide: guests.bride_side,
        groomSide: guests.groom_side,
        pending: guests.pending,
        likelyNotComing: guests.likely_not_coming,
      },
      photos: {
        total: photos.length,
        hearted: photos.filter((p) => p.hearted).length,
      },
      timeline: {
        milestones: milestones.length,
      },
      recentRsvps: recentResult.rows,
      wipToggles: wipResult.rows as { page_label: string; is_wip: boolean; is_hidden: boolean }[],
      activity,
    });
  } finally {
    client.release();
  }
}
