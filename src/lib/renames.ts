import { cleanName, sameName } from './names';

/** A person's name before and after an edit to the guest list. */
export interface Rename {
    from: string;
    to: string;
}

/**
 * The renames one edit to a household made.
 *
 * The guest list is the only place a person's name is decided, but it is not the
 * only place it is *written*: an
 * RSVP files a dietary answer under the name that answered. Neither notices an
 * edit, so a rename has to be carried to it — and to carry it you first have
 * to know what it was.
 *
 * Party members are matched by position, which is what the editor edits: row
 * three is row three before and after. A name appearing or disappearing is not a
 * rename — there is nothing to carry from, or nowhere to carry it to.
 */
export function renamesBetween(
    before: { guest_name?: string | null; plus_one_name?: string | null; party_members?: { name?: string | null }[] | null },
    after: { guest_name?: string | null; plus_one_name?: string | null; party_members?: { name?: string | null }[] | null },
): Rename[] {
    const renames: Rename[] = [];
    const add = (from: string | null | undefined, to: string | null | undefined) => {
        const a = cleanName(from);
        const b = cleanName(to);
        if (!a || !b || sameName(a, b)) return;
        if (renames.some(r => sameName(r.from, a))) return;
        renames.push({ from: a, to: b });
    };

    add(before.guest_name, after.guest_name);
    add(before.plus_one_name, after.plus_one_name);

    const oldMembers = before.party_members ?? [];
    const newMembers = after.party_members ?? [];
    for (let i = 0; i < Math.max(oldMembers.length, newMembers.length); i += 1) {
        add(oldMembers[i]?.name, newMembers[i]?.name);
    }
    return renames;
}
