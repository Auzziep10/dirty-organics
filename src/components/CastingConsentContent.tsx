import { useRef, useState } from "react";
import { X } from "lucide-react";

type ReleaseType = "guest" | "talent";

interface ReleaseSection {
  heading: string;
  body: string;
}

interface ReleaseDocument {
  id: ReleaseType;
  tabLabel: string;
  roleLabel: string;
  code: string;
  location: string;
  lead: string;
  sections: ReleaseSection[];
}

const RELEASE_DOCUMENTS: Record<ReleaseType, ReleaseDocument> = {
  guest: {
    id: "guest",
    tabLabel: "Guest Release",
    roleLabel: "Invited Guest",
    code: "DO-NSH-G01",
    location: "Nashville, Tennessee",
    lead: "The Organizer may film my reactions and feature me in paid ads worldwide, without a time limit or payment to me.",
    sections: [
      {
        heading: "1. What May Be Recorded",
        body: "In exchange for admission to the Nashville event on the date in my invitation, I give the Organizer, its producer Catalyst, and their crews permission to photograph, film, and record my voice in designated event areas after check-in. Recording may be continuous, even when I cannot see a camera or microphone. It may include my face, likeness, voice, words, and spontaneous reactions, alone or with others.",
      },
      {
        heading: "2. How the Recordings May Be Used",
        body: "I grant the Organizer a nonexclusive, worldwide, perpetual, royalty-free license to edit, reproduce, publish, display, distribute, and broadcast these recordings to promote the event, brand, and products. This includes paid ads, social media, websites, online stores, email, press coverage, print, outdoor displays, and film in any media. The Organizer may authorize its production, advertising, distribution, and press partners to use the recordings only for these purposes.",
      },
      {
        heading: "3. Payment & Approval",
        body: "I receive no appearance fee, royalties, or other payment for these uses. The Organizer may use the recordings without further notice or approval and has no obligation to publish them. I may stop participating at any time. To the extent permitted by law, permission for recordings already made is irrevocable.",
      },
      {
        heading: "4. Limits on Use",
        body: "This release excludes application photos, private conversations, and recording in changing areas or restrooms. It does not permit publishing my legal name or handle, cloning my voice or likeness, materially misrepresenting my words or reactions, inventing an endorsement, or promoting unrelated products.",
      },
      {
        heading: "5. Claims I Release",
        body: "To the extent permitted by law, I release the Organizer, Catalyst, and their authorized crews and partners from privacy, publicity, and likeness claims arising solely from recording and use as allowed here. I keep all other rights, including claims for injury or unauthorized use. Tennessee law governs.",
      },
      {
        heading: "6. Electronic Consent & Eligibility",
        body: "By checking the consent box and selecting “I Agree,” I confirm that I am 18 or older and consenting for myself. I have read and agree to the Guest Media Release, including use of my image and voice in paid ads without payment to me, and I consent to electronic records.",
      },
    ],
  },
  talent: {
    id: "talent",
    tabLabel: "Talent Release",
    roleLabel: "Booked Talent",
    code: "DO-NSH-T01",
    location: "Nashville, Tennessee",
    lead: "I agree to event recording and recap use under my booking. Paid ads and featured campaigns require specific written terms.",
    sections: [
      {
        heading: "1. What May Be Recorded",
        body: "In exchange for the compensation in my booking for the Nashville event, I authorize the Organizer, its producer Catalyst, and their crews to photograph me and record video and audio of me during scheduled rehearsals and event work in designated recording areas. This includes my appearance, likeness, voice, performance, words, and reactions, alone or with others.",
      },
      {
        heading: "2. Recap Rights",
        body: "I grant the Organizer a nonexclusive license to edit, reproduce, publish, and display these recordings in unpaid event recaps on its own website and social channels, within the dates and territories in my booking. Its production and distribution partners may use the recordings solely to make and deliver those recaps on its behalf. The Organizer has no obligation to publish them.",
      },
      {
        heading: "3. Advertising & Compensation",
        body: "I authorize paid or boosted posts, featured advertising, product pages, or other campaign use only if the written terms displayed with this release expressly identify the use, channels, territory, duration, and agreed fee. Otherwise, those uses require a new written agreement. My booking and any applicable agency or union terms control fees, approvals, restrictions, and any conflicts with this release.",
      },
      {
        heading: "4. Limits on Use",
        body: "This release excludes casting photos, private conversations, and recording in changing areas or restrooms. It does not permit publishing my legal name or handle, cloning my voice or likeness, materially misrepresenting my performance or statements, inventing an endorsement, or promoting unrelated products.",
      },
      {
        heading: "5. Claims I Release",
        body: "To the extent permitted by law, I release the Organizer, Catalyst, and their authorized crews and partners from privacy, publicity, and likeness claims arising solely from recording and use as allowed here. I keep all other rights, including claims for unpaid fees, breach of contract, injury, or unauthorized use. Tennessee law governs.",
      },
      {
        heading: "6. Electronic Consent & Eligibility",
        body: "By checking the consent box and selecting “I Agree,” I confirm that I am 18 or older and authorized to consent for myself. I have read and agree to the Talent Media Release and any booking terms shown with it, and I consent to electronic records.",
      },
    ],
  },
};

const RELEASE_ORDER: ReleaseType[] = ["guest", "talent"];

interface CastingConsentContentProps {
  compact?: boolean;
  onClose: () => void;
  onAgree: () => void;
}

export function CastingConsentContent({
  compact = false,
  onClose,
  onAgree,
}: CastingConsentContentProps) {
  const [activeTab, setActiveTab] = useState<ReleaseType>("guest");
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const doc = RELEASE_DOCUMENTS[activeTab];

  const handleSelectTab = (next: ReleaseType) => {
    setActiveTab(next);
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  };

  return (
    <div
      className={`flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden bg-[#F5F5F5] text-left text-[#1A1A1A] shadow-xl ${
        compact ? "" : "rounded-2xl"
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
        <h2
          id="casting-consent-title"
          className={`font-medium tracking-[0.26em] text-black uppercase ${
            compact ? "text-[10px]" : "text-xs"
          }`}
        >
          MEDIA RELEASE &amp; CONSENT
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close consent form"
          className="cursor-pointer p-1 text-neutral-500 transition hover:text-black"
        >
          <X className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>

      {/* Release version tabs */}
      <div
        role="tablist"
        aria-label="Media release version"
        className="grid grid-cols-2 border-b border-black/10 bg-[#EDEDED]/60"
      >
        {RELEASE_ORDER.map((type) => {
          const item = RELEASE_DOCUMENTS[type];
          const isSelected = activeTab === type;
          return (
            <button
              key={type}
              id={`consent-tab-${type}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`consent-panel-${type}`}
              onClick={() => handleSelectTab(type)}
              className={`relative cursor-pointer px-4 py-3 text-center font-medium tracking-[0.2em] uppercase transition ${
                compact ? "text-[9px]" : "text-[11px]"
              } ${
                isSelected
                  ? "bg-[#F5F5F5] text-black"
                  : "text-neutral-500 hover:text-neutral-800"
              }`}
            >
              <span>{item.tabLabel}</span>
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 bottom-0 h-[1.5px] transition-opacity ${
                  isSelected ? "bg-black opacity-100" : "opacity-0"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Scrollable release copy */}
      <div
        ref={scrollBodyRef}
        id={`consent-panel-${doc.id}`}
        role="tabpanel"
        aria-labelledby={`consent-tab-${doc.id}`}
        className={`space-y-4 overflow-y-auto px-6 py-5 leading-relaxed text-neutral-700 ${
          compact ? "text-[11px]" : "text-sm"
        }`}
      >
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3 font-medium tracking-[0.18em] text-neutral-500 uppercase ${
            compact ? "text-[9px]" : "text-[10px]"
          }`}
        >
          <span>
            {doc.roleLabel} &middot; {doc.location}
          </span>
          <span>{doc.code}</span>
        </div>

        <p className="font-medium text-[#1A1A1A]">{doc.lead}</p>

        {doc.sections.map((section) => (
          <div key={section.heading}>
            <p
              className={`font-semibold tracking-[0.18em] text-black uppercase ${
                compact ? "text-[10px]" : "text-xs"
              }`}
            >
              {section.heading}
            </p>
            <p className="mt-1">{section.body}</p>
          </div>
        ))}
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-between gap-3 border-t border-black/10 px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className={`cursor-pointer font-medium tracking-[0.22em] text-neutral-500 uppercase transition hover:text-black ${
            compact ? "text-[9px]" : "text-xs"
          }`}
        >
          CLOSE
        </button>
        <button
          type="button"
          onClick={onAgree}
          className={`inline-flex cursor-pointer items-center justify-center rounded-full bg-black px-6 font-medium tracking-[0.22em] text-white uppercase transition hover:bg-neutral-800 active:scale-[0.98] ${
            compact ? "h-8 text-[9px]" : "h-12 text-xs"
          }`}
        >
          I AGREE
        </button>
      </div>
    </div>
  );
}
