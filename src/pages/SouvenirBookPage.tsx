import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { SouvenirBook, type SouvenirBookOptions } from '@/components/souvenirBook/SouvenirBook';
import { Button } from '@/components/ui/button';
import { useSouvenirBook } from '@/hooks/useSouvenirBook';
import { useBackTo } from '@/lib/backNavigation';

const CONTACT_OPTIONS: { key: keyof SouvenirBookOptions; label: string }[] = [
  { key: 'phone', label: 'Mobile' },
  { key: 'email', label: 'Email' },
  { key: 'address', label: 'Address' },
];

/** Resolves when every photo in the element has loaded or failed; failed ones are counted. */
async function settlePhotos(element: HTMLElement): Promise<number> {
  const results = await Promise.all(
    Array.from(element.querySelectorAll('img')).map((img) => img.decode().then(() => 0, () => 1)),
  );
  return results.reduce<number>((total, failed) => total + failed, 0);
}

/** The event's souvenir book on screen, to check and then print or save as a PDF. */
export function SouvenirBookPage() {
  const { id } = useParams<{ id: string }>();
  const { book, error } = useSouvenirBook(Number(id));
  const goBack = useBackTo(`/events/${id}`);
  const bookRef = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState<SouvenirBookOptions>({ phone: true, email: true, address: true });
  const [failedPhotos, setFailedPhotos] = useState<number | null>(null);

  useEffect(() => {
    if (!book || !bookRef.current) return;
    let current = true;
    // The browser offers the page title as the PDF's file name.
    const title = document.title;
    document.title = `JSSAA Souvenir Book - ${book.event.title}`;
    Promise.all([settlePhotos(bookRef.current), document.fonts.ready]).then(([failed]) => current && setFailedPhotos(failed));
    return () => {
      current = false;
      document.title = title;
    };
  }, [book]);

  const peopleCount = book?.groups.reduce((total, group) => total + group.people.length, 0) ?? 0;
  const ready = failedPhotos !== null;

  return (
    <div className="min-h-screen bg-muted">
      <div className="sticky top-0 z-10 border-b bg-card print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Button variant="ghost" size="sm" onClick={() => goBack()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to event
          </Button>
          <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <legend className="sr-only">Contact details to print</legend>
            <span className="text-muted-foreground" aria-hidden>
              Print:
            </span>
            {CONTACT_OPTIONS.map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  checked={show[key]}
                  onChange={(e) => setShow((old) => ({ ...old, [key]: e.target.checked }))}
                />
                {label}
              </label>
            ))}
          </fieldset>
          <Button className="sm:ml-auto" disabled={!ready} onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            {book && !ready ? 'Loading photos...' : 'Print or save as PDF'}
          </Button>
        </div>
        {book ? (
          <p className="mx-auto max-w-5xl px-4 pb-3 text-sm text-muted-foreground" role="status">
            {peopleCount === 0 ? 'No approved registrations yet, so the book has no participants.' : `${peopleCount} approved ${peopleCount === 1 ? 'person' : 'people'} in the book.`}
            {book.pending_count > 0 ? ` ${book.pending_count} waiting for approval ${book.pending_count === 1 ? 'is' : 'are'} not included.` : ''}
            {failedPhotos ? ` ${failedPhotos} ${failedPhotos === 1 ? 'photo' : 'photos'} could not be loaded. Reload the page to try again.` : ''}
          </p>
        ) : null}
      </div>

      {error ? (
        <p className="p-8 text-center text-destructive" role="alert">
          {error}
        </p>
      ) : !book ? (
        <div className="p-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <div ref={bookRef} className="overflow-x-auto py-8 print:overflow-visible print:p-0">
          <SouvenirBook book={book} show={show} />
        </div>
      )}
    </div>
  );
}
