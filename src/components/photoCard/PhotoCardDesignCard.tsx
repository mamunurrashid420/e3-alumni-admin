import { useEffect, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/api/client';
import { PhotoCardEditor } from '@/components/photoCard/PhotoCardEditor';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { handleApiError } from '@/lib/errorHandler';

/** A plain figure standing in for a registrant's photo in the preview. */
async function samplePhoto(): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 750;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = '#C9D6F5';
  context.fillRect(0, 0, 600, 750);
  context.fillStyle = '#3B5FC7';
  context.beginPath();
  context.arc(300, 290, 130, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.ellipse(300, 750, 250, 290, 0, 0, Math.PI * 2);
  context.fill();
  return new Promise((resolve) => canvas.toBlob(resolve));
}

interface PhotoCardDesignCardProps {
  eventId: number;
  /** Whether a design was there when the page opened; later changes are tracked here, so the page's form keeps its unsaved edits. */
  initialHasDesign: boolean;
}

/** Uploads the event's photo card design and shows it exactly as registrants will use it. */
export function PhotoCardDesignCard({ eventId, initialHasDesign }: PhotoCardDesignCardProps) {
  const [hasDesign, setHasDesign] = useState(initialHasDesign);
  const [preview, setPreview] = useState<{ design: Blob; photo: Blob | null } | null>(null);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!hasDesign) return;
    let cancelled = false;
    Promise.all([apiClient.getEventPhotoCardDesign(eventId), samplePhoto()])
      .then(([design, photo]) => !cancelled && setPreview({ design, photo }))
      .catch(() => !cancelled && toast.error('The photo card design could not be loaded.'));
    return () => {
      cancelled = true;
    };
  }, [eventId, hasDesign, version]);

  const save = async (change: () => Promise<void>, nowHasDesign: boolean) => {
    setBusy(true);
    try {
      await change();
      toast.success(nowHasDesign ? 'Photo card design saved' : 'Photo card design removed');
      setHasDesign(nowHasDesign);
      setVersion((n) => n + 1);
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const upload = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (file) void save(() => apiClient.uploadEventPhotoCardDesign(eventId, file), true);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Photo card</CardTitle>
        <CardDescription>
          Upload a design. Approved registrants open it from their message, see their own photo on it, and can adjust it or
          add another photo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Best: a PNG with a see-through space where the photo goes. The photo then sits behind the design. With any other
          picture, the photo lies on top and people place it themselves. JPG, PNG or WebP, up to 10 MB.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className={busy ? 'pointer-events-none opacity-50' : undefined}>
            <label className="cursor-pointer focus-within:ring-2 focus-within:ring-ring">
              <Upload className="mr-2 h-4 w-4" />
              {busy ? 'Please wait...' : hasDesign ? 'Replace design' : 'Upload design'}
              <input
                id="photo_card_design"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={busy}
                onChange={(e) => upload(e.target)}
              />
            </label>
          </Button>
          {hasDesign && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => save(() => apiClient.deleteEventPhotoCardDesign(eventId), false)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Remove
            </Button>
          )}
        </div>
        {hasDesign && preview && (
          <div className="max-w-md space-y-2">
            <p className="text-sm font-medium">Try it, as registrants see it</p>
            <PhotoCardEditor design={preview.design} photo={preview.photo} filename="photo-card-test" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
