import { JoinForm } from '@/components/JoinForm';
import { useSiteContent } from '@/lib/cms-store';

export function JoinSpreadSection() {
  const cms = useSiteContent();
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="scroll-mt-20 border-t border-rule bg-oat py-16 sm:py-20 lg:py-24"
    >
      <div className="spread">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <figure className="lg:col-span-5">
            <div className="relative mx-auto max-w-[440px] lg:max-w-none">
              <div className="cutout-arch aspect-[4/5] w-full bg-cream ring-1 ring-inset ring-espresso/10">
                <img
                  src={cms.pageImages.joinVisual}
                  alt="Smiling Vidya Vikas School student seated in the classroom during an EWT weekend learning visit"
                  loading="lazy"
                  className="h-full w-full object-cover object-[50%_20%]" decoding="async"
                />
              </div>
              <figcaption className="mt-4 flex items-center justify-between gap-3 px-1 font-mono-label text-[13px] text-ink-2">
                <span>Vidya Vikas School · Weekend visit</span>
                <span>p.35</span>
              </figcaption>
            </div>
          </figure>

          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 font-mono-label text-[13px] text-brass-ink">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-coral" />
              Give one Saturday
            </p>
            <h2
              id="contact-heading"
              className="mt-3 font-display text-[clamp(2.4rem,4.6vw,3.75rem)] font-medium leading-[1.02] tracking-[-0.035em] text-espresso"
            >
              Come in.
            </h2>
            <p className="mt-3 max-w-[48ch] text-[16px] leading-relaxed text-ink-2">
              Save your name for the next Saturday drive or campus meeting. Five fields, under a minute on your phone.
            </p>

            <div className="mt-7 rounded-[20px] border border-rule bg-cream p-5 sm:p-8">
              <JoinForm compact />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
