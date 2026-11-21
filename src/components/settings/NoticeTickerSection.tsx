import { useEffect, useRef, useState } from 'react';
import type { SiteSettings } from '@/types/api';
import { buildSettingsForm, useSectionSave } from '@/lib/settingsForm';
import { FieldError, SettingsSection } from './SettingsSection';

interface Props {
  settings: SiteSettings;
  onSave: (form: FormData) => Promise<void>;
}

const SAMPLE_NOTICES = [
  'Annual reunion registration is now open',
  'Scholarship applications close at the end of the month',
  'Model test schedule for SSC candidates published',
];

/**
 * Ticker speed in pixels per second. The preview uses the same keyframes and duration formula as the
 * public NoticeBar: duration = width of one copy of the notices / speed.
 */
export function NoticeTickerSection({ settings, onSave }: Props) {
  const [speed, setSpeed] = useState(settings.notice_ticker.speed);
  const { saving, errors, submit } = useSectionSave(onSave);
  const trackRef = useRef<HTMLDivElement>(null);
  const [copyWidth, setCopyWidth] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => setCopyWidth(track.scrollWidth / 2);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  const duration = copyWidth > 0 && speed > 0 ? copyWidth / speed : 0;

  return (
    <SettingsSection
      title="Notice ticker"
      description="How fast the scrolling notice bar on the homepage moves."
      saving={saving}
      onSubmit={() => submit(buildSettingsForm({ 'notice_ticker.speed': speed }))}
    >
      <div>
        <label htmlFor="ticker-speed" className="text-sm font-medium">
          Speed: {speed} px/second
        </label>
        <div className="flex items-center gap-3 mt-2">
          <span className="text-sm text-muted-foreground">Slow</span>
          <input
            id="ticker-speed"
            type="range"
            min={20}
            max={200}
            step={5}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="flex-1 accent-blue-600"
          />
          <span className="text-sm text-muted-foreground">Fast</span>
        </div>
        <FieldError messages={errors['notice_ticker.speed']} />
      </div>

      <div>
        <p className="text-sm text-muted-foreground mb-1">Preview</p>
        <style>{`
          @keyframes settings-ticker-preview {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
        `}</style>
        <div className="overflow-hidden rounded-md bg-[#021E40] text-white py-2">
          <div
            ref={trackRef}
            className="flex w-max whitespace-nowrap"
            style={{
              animation: duration > 0 ? `settings-ticker-preview ${duration}s linear infinite` : undefined,
            }}
          >
            {[0, 1].map((copy) => (
              <div key={copy} className="flex" aria-hidden={copy === 1 ? true : undefined}>
                {SAMPLE_NOTICES.map((notice) => (
                  <span key={notice} className="px-8 text-sm">
                    {notice}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </SettingsSection>
  );
}
