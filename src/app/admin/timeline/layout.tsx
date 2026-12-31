import { redirect } from 'next/navigation';
import { SHOW_OUR_STORY } from '@/lib/features';

export default function TimelineLayout({ children }: { children: React.ReactNode }) {
    if (!SHOW_OUR_STORY) redirect('/admin');
    return children;
}
