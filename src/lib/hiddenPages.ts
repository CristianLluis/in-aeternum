import pool from '@/lib/db';

/**
 * The pages marked Hidden under Work in Progress. Read on the server so the menu
 * is right in the first HTML, not corrected after the page has appeared.
 */
export async function getHiddenPaths(): Promise<string[]> {
    try {
        const result = await pool.query('SELECT page_path FROM wip_toggles WHERE is_hidden = true');
        return result.rows.map((row: { page_path: string }) => row.page_path);
    } catch (error) {
        console.error('Error fetching hidden pages:', error);
        return [];
    }
}
