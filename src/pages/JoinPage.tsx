import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useSiteContent } from '@/lib/cms-store';
import { JoinForm } from '@/components/JoinForm';
import { SourceChip } from '@/components/SourceChip';

gsap.registerPlugin(ScrollTrigger);

const JOIN_STEPS = [
  {
    step: '1',
    title: 'Fill five fields',
    detail: 'Name, contact, preferred track, one Saturday checkbox, and an optional note.',
    tone: 'bg-coral text-espresso',
  },
  {
    step: '2',
    title: 'Save your note',
    detail: 'Your sheet stays on this device so nothing gets sent before you approve it.',
    tone: 'bg-mustard text-espresso',
  },
  {
    step: '3',
    title: 'Send the email',
    detail: 'Click the prefilled email button to reach tcetewt@gmail.com directly.',
    tone: 'bg-sky-chip text-espresso',
  },
  {
    step: '4',
    title: 'Show up Saturday',
    detail: 'Programme officers reply with the next campus briefing date at A Block.',
    tone: 'bg-sage-chip text-espresso',
  },
];

export default function JoinPage() {
  const cms = useSiteContent();
  const rootRef = useRef<HTMLDivElement>(null);

  usePageMeta(
    'Join in 5 fields',
    "Join TCET-EWT Students' Chapter with five short fields and a prefilled email to the programme officers.",
  );

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.join-step-card').forEach((card, i) => {
        const fromRot = i % 2 === 0 ? -3.5 : 3.5;
        gsap.fromTo(
          card,
          { rotation: fromRot, y: 20, scale: 0.95 },
          {
            rotation: 0,
            y: 0,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top 94%',
              end: 'top 56%',
              scrub: 0.55,
            },
          },
        );
      });

      gsap.fromTo(
        '.join-coral-arch',
        { scale: 0.96, y: 28 },
        {
          scale: 1,
          y: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '.join-coral-arch',
            start: 'top 95%',
            end: 'top 42%',
            scrub: 0.6,
          },
        },
      );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="w-full bg-cream text-espresso">
      {/* SCRAWL 4-step strip on graph paper */}
      <section className="w-full bg-cream graph-paper">
        <div className="spread pb-10 pt-12 lg:pb-12 lg:pt-16">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full bg-oat px-3.5 py-1 font-mono-label text-[13px] text-espresso">
              {cms.pages.join.eyebrow}
            </span>
            <h1 className="mt-4 font-poster text-[clamp(3.1rem,6.4vw,5.1rem)] font-black uppercase leading-[0.88] tracking-[-0.015em] text-espresso">
              {cms.pages.join.headline}
            </h1>
            <p className="mt-4 max-w-[54ch] text-[17px] leading-relaxed text-ink-2">
              {cms.pages.join.lead}
            </p>
            {cms.pages.join.checklist.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {cms.pages.join.checklist.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center rounded-full border border-rule bg-white px-3 py-1 font-mono-label text-[11.5px] text-espresso"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <ol className="join-steps-row mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {JOIN_STEPS.map((item) => (
              <li
                key={item.step}
                className="join-step-card rounded-[26px] border border-rule bg-white p-5"
              >
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-full font-mono-label text-[13px] font-medium ${item.tone}`}
                >
                  {item.step}
                </span>
                <h2 className="mt-4 font-display text-[21px] leading-snug text-espresso">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">
                  {item.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Burrow giant coral arch framing JoinForm + classroom photo */}
      <section className="w-full bg-cream pb-16 pt-4 lg:pb-24">
        <div className="spread">
          <div className="join-coral-arch rounded-[40px] bg-coral p-6 sm:rounded-[64px] sm:p-10 lg:p-14">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <h2 className="font-display text-[clamp(2.4rem,4.6vw,3.75rem)] leading-[0.96] tracking-[-0.035em] text-espresso">
                  Come in.
                </h2>
                <p className="mt-4 max-w-[40ch] text-[16px] leading-relaxed text-espresso/85">
                  Save your note on the sheet, then send the prefilled email to{' '}
                  <span className="font-mono-label font-medium text-espresso">tcetewt@gmail.com</span>. Programme officers reply with the next briefing date.
                </p>

                <div className="mt-5 rounded-[22px] bg-espresso/10 p-4 text-[14px] text-espresso">
                  <p className="font-mono-label text-[13px] font-medium">2026-27 precedent</p>
                  <p className="mt-1">
                    Membership Drive: 13-15 Jul 2026. Orientation: 24 Jul 2026.{' '}
                    <SourceChip
                      source="Epiphany 8.1 p.33-34"
                      label="[p.33-34]"
                      epiphanyPage={33}
                      note="Published dates from Epiphany Volume 8.1 pages 33 and 34."
                    />
                  </p>
                </div>

                <figure className="mt-7 max-w-[380px]">
                  <div className="cutout-arch aspect-[4/5] w-full bg-cream ring-1 ring-inset ring-espresso/10">
                    <img
                      src={cms.pageImages.joinVisual}
                      alt="Smiling Vidya Vikas School student seated in the classroom during an EWT weekend learning visit"
                      width={380}
                      height={475}
                      loading="lazy"
                      className="h-full w-full object-cover object-[50%_20%]" decoding="async"
                    />
                  </div>
                  <figcaption className="mt-3 flex items-center justify-between gap-3 px-1 font-mono-label text-[13px] text-espresso/80">
                    <span>Vidya Vikas School · Weekend visit</span>
                    <span>p.35</span>
                  </figcaption>
                </figure>
              </div>

              <div className="rounded-[32px] bg-cream p-6 sm:p-9 lg:col-span-7">
                <JoinForm />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
