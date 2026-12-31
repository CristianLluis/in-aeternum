export interface TextPart {
    text: string;
    href?: string;
}

/**
 * Split typed text into plain parts and Markdown links, `[label](url)`. Nothing
 * else is read as markup, and only web, mail and phone addresses become links.
 */
export function textLinks(input: string): TextPart[] {
    const parts: TextPart[] = [];
    let last = 0;
    for (const match of input.matchAll(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:|tel:)[^)\s]+)\)/gi)) {
        const [whole, text, href] = match;
        if (match.index > last) parts.push({ text: input.slice(last, match.index) });
        parts.push({ text, href });
        last = match.index + whole.length;
    }
    if (last < input.length) parts.push({ text: input.slice(last) });
    return parts;
}
