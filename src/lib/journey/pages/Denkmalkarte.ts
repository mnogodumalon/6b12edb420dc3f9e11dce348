/**
 * useDenkmalkartePage — the workings of the public list page „denkmalkarte“, generated from the plan.
 *
 * Besucher sehen alle Denkmalobjekte auf einer Karte, filtern nach Epoche und Art und suchen nach Name und Gemeinde. Angezeigt werden nur führende Objekte, also keine Doppelerfassungen. Weil sich Filter nicht verschachteln lassen, erscheinen nur Objekte mit gesetzter Zustimmung des Eigentümers. Der Verein setzt die Zustimmung deshalb bei allen Objekten, die auf die Karte sollen.
 *
 * A surface draws what this returns and nothing else: it loads no config, makes no port and
 * reads nothing itself.
 *
 * States: loading · unavailable (not published, or the list could not be read — `retry`) · ready.
 */
import { usePublicList, type PublicListView } from '@/lib/journey/usePublicList';
import { usePublicPage, type PublicPageBase } from '@/lib/journey/usePublicPage';
import { useCounters, type Counters } from '@/lib/journey/useCounters';
import { LISTS } from '@/config/lists';
import { PAGES } from '@/config/pages';
import { LIST_DESIGNS } from '@/config/designs';

export const DenkmalkarteSlug = 'denkmalkarte';

export interface DenkmalkartePage {
  state: 'loading' | 'unavailable' | 'ready';
  /** the page's own title (Seitenverwaltung) */
  heading: string;
  lead: string;
  list: PublicListView;
  /** the display counters per listed record („noch 7 frei“) — empty without a count source */
  counters: Counters;
  retry(): void;
  base: PublicPageBase;
}

export function useDenkmalkartePage(): DenkmalkartePage {
  const base = usePublicPage(DenkmalkarteSlug);
  const design = LIST_DESIGNS[DenkmalkarteSlug];
  const list = usePublicList({ port: base.port, spec: LISTS[DenkmalkarteSlug], search: design.search, filters: design.filters, linkedId: base.linkedId });
  const counters = useCounters(base.port, PAGES[DenkmalkarteSlug]);
  const state = base.status === 'loading' || base.status === 'missing-link' ? (base.status === 'loading' ? 'loading' : 'unavailable')
    : base.status === 'unavailable' ? 'unavailable'
      : list.status === 'loading' ? 'loading'
        : list.status === 'error' ? 'unavailable' : 'ready';
  return { state, heading: base.title, lead: base.description, list, counters, retry: () => { list.reload(); counters.reload(); }, base };
}
