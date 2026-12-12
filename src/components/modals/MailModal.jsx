import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useGame } from '../../context/useGame';
import GameArtIcon from '../assets/GameArtIcon';
import GameIcon from '../assets/GameIcon';
import CozyCloseButton from '../ui/CozyCloseButton';
import CozySlidingTabs from '../ui/CozySlidingTabs';
import SleepingCritter from '../ui/SleepingCritter';
import useEscapeKey from '../ui/useEscapeKey';

function getMailCategory(letter) {
  if (letter.category) return letter.category;
  return letter.id === 'mail_guild' ? 'system' : 'general';
}

function getExpiryLabel(letter) {
  if (letter.expiresInDays) return `Expires in ${letter.expiresInDays}d`;
  if (letter.id === 'mail_welcome') return 'Expires in 30d';
  if (letter.id === 'mail_guild') return 'Expires in 14d';
  return 'Expires in 14d';
}

export default function MailModal({ open, onClose }) {
  const {
    state,
    markMailRead,
    claimMailAttachment,
    claimAllMail,
    deleteMail,
    deleteReadMail,
  } = useGame();

  const [tab, setTab] = useState('general');
  const [selectedId, setSelectedId] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

  useEscapeKey(() => onClose?.(), open);

  const activeMail = useMemo(
    () => (state.mail || []).filter((m) => !m.deleted),
    [state.mail]
  );

  const tabLetters = useMemo(
    () => activeMail.filter((m) => getMailCategory(m) === tab),
    [activeMail, tab]
  );

  const generalUnread = activeMail.filter(
    (m) => getMailCategory(m) === 'general' && (!m.read || (m.gift && !m.giftClaimed))
  ).length;
  const systemUnread = activeMail.filter(
    (m) => getMailCategory(m) === 'system' && (!m.read || (m.gift && !m.giftClaimed))
  ).length;

  const selectedLetter = useMemo(() => {
    if (tabLetters.length === 0) return null;
    return tabLetters.find((m) => m.id === selectedId) || tabLetters[0];
  }, [tabLetters, selectedId]);

  const unclaimedCount = tabLetters.filter((m) => m.gift && !m.giftClaimed).length;
  const deletableReadCount = tabLetters.filter(
    (m) => m.read && (!m.gift || m.giftClaimed)
  ).length;

  const lookupItemMeta = (item) => {
    const pools = [
      ...(state.inventory?.ingredients || []),
      ...(state.inventory?.seeds || []),
      ...(state.inventory?.runes || []),
    ];
    const found = pools.find((entry) => entry.id === item.id);
    return {
      name: found?.name || item.id.replace(/^(seed_|rune_)/, '').replaceAll('_', ' '),
      artType: item.type || 'ingredient',
      artId: item.id,
    };
  };

  if (!open) return null;

  const handleSelectLetter = (letter) => {
    setSelectedId(letter.id);
    if (!letter.read) {
      markMailRead(letter.id);
    }
  };

  const tabs = [
    { id: 'general', label: 'General', badge: generalUnread || undefined },
    { id: 'system', label: 'System', badge: systemUnread || undefined },
  ];

  // Split letter body cleanly into ruled storybook sentences/paragraphs
  const paragraphs = selectedLetter
    ? selectedLetter.body
        .split(/(?<=[.!])\s+/)
        .filter(Boolean)
        .reduce((acc, sentence) => {
          const last = acc[acc.length - 1];
          if (last && last.length + sentence.length < 105) {
            acc[acc.length - 1] = `${last} ${sentence}`;
          } else {
            acc.push(sentence);
          }
          return acc;
        }, [])
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PocketPost Box"
      className="bg-cozy-stars pointer-events-auto fixed inset-0 z-50 flex animate-fade-in flex-col text-espresso"
    >
      {/* Top Header Bar */}
      <header className="mx-auto flex w-full max-w-[1160px] shrink-0 flex-wrap items-center justify-between gap-4 px-5 pb-3 pt-5 sm:px-8">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cream-light text-espresso">
              <GameIcon name="topbar-mail" className="h-6 w-6" />
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
              PocketPost Box
            </h1>
          </div>

          <CozySlidingTabs
            tabs={tabs}
            value={tab}
            onChange={(nextTab) => {
              setTab(nextTab);
              setSelectedId(null);
            }}
            variant="underline"
            ariaLabel="Mail categories"
          />
        </div>

        <div className="relative flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cream-light px-4 py-2 text-xs font-extrabold text-ink-soft">
            <GameIcon name="topbar-mail" className="h-3.5 w-3.5" />
            <span>
              Mail: <span className="tabular-nums text-espresso">{activeMail.length}</span>/1000
            </span>
          </span>

          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            aria-label="Postbox help"
            aria-expanded={showHelp}
            title="How PocketPost works"
            className={`cozy-icon-btn ${showHelp ? '!bg-cocoa-soft !text-cream-light' : ''}`}
          >
            <GameIcon name="topbar-help" className="h-5 w-5" />
          </button>

          <CozyCloseButton onClick={onClose} label="Close PocketPost Box" />

          {showHelp && (
            <div className="cozy-card absolute right-0 top-12 z-20 w-72 animate-pop-in p-4 text-xs leading-relaxed text-ink-soft shadow-[0_14px_32px_-16px_rgb(62_49_38/0.35)]">
              <p className="font-display text-sm font-bold text-espresso">Postbox Notes</p>
              <p className="cozy-ruled mt-1.5 pb-2">
                Letters from neighbors, the Hearth &amp; Whisk Guild, and woodland friends arrive here with gifts.
              </p>
              <p className="mt-2 text-taupe">
                Claim attached gifts before deleting read letters. Use <strong className="text-espresso">Claim All</strong> to collect every parcel at once.
              </p>
            </div>
          )}
        </div>
      </header>

      {/* Main Split Content */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1160px] flex-1 flex-col gap-5 px-5 pb-6 pt-2 sm:px-8 md:flex-row">
        {tabLetters.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-[32px] bg-cream-light/70 p-8 text-center">
            <SleepingCritter className="h-36 w-48" />
            <p className="mt-3 font-display text-xl font-bold text-taupe">No Mail Yet</p>
            <p className="mt-1 max-w-xs text-xs font-bold text-taupe/80">
              All quiet in the {tab === 'system' ? 'System' : 'General'} cubby. Check back when guild parcels or café notes arrive!
            </p>
          </div>
        ) : (
          <>
            {/* Left Column: Mail List + Bulk Action Pills */}
            <div className="flex w-full shrink-0 flex-col md:w-[340px] lg:w-[370px]">
              <div className="cozy-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto p-1">
                {tabLetters.map((letter) => {
                  const isSelected = selectedLetter?.id === letter.id;
                  const hasUnclaimed = Boolean(letter.gift && !letter.giftClaimed);
                  return (
                    <button
                      key={letter.id}
                      type="button"
                      onClick={() => handleSelectLetter(letter)}
                      className={`relative flex w-full items-center gap-3.5 rounded-[26px] px-4 py-3.5 text-left transition ${
                        isSelected
                          ? 'bg-cream-light ring-[2.5px] ring-honey-ring'
                          : 'bg-card hover:bg-cream-light'
                      }`}
                    >
                      {/* Attachment / Envelope Square-Rounded Badge */}
                      <span
                        className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                          hasUnclaimed
                            ? 'bg-honey-soft text-espresso'
                            : letter.read
                              ? 'bg-slot text-taupe'
                              : 'bg-cream text-ink-soft'
                        }`}
                      >
                        {hasUnclaimed ? (
                          <GameIcon name="utility-download" className="h-5 w-5" />
                        ) : letter.read ? (
                          <GameIcon name="topbar-mail" className="h-5 w-5" />
                        ) : (
                          <GameIcon name="topbar-mail" className="h-5 w-5" />
                        )}
                        {(!letter.read || hasUnclaimed) && (
                          <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-coral ring-2 ring-cream-light" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-espresso">
                          {letter.subject}
                        </p>
                        <p className="truncate text-xs font-bold text-taupe">{letter.sender}</p>
                        <p className="mt-0.5 text-[11px] font-extrabold text-amber-ink">
                          {getExpiryLabel(letter)} · {letter.timestamp}
                        </p>
                      </div>

                      {letter.giftClaimed && letter.gift && (
                        <span
                          title="Gift claimed"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-deep"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Bottom-Left Bulk Action Pills */}
              <div className="mt-4 flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={deletableReadCount === 0}
                  onClick={() => deleteReadMail(tab)}
                  className="cozy-pill cozy-pill-dark flex-1 py-3"
                >
                  <GameIcon name="utility-trash" className="h-4 w-4" />
                  <span>Delete Read</span>
                </button>
                <button
                  type="button"
                  disabled={unclaimedCount === 0}
                  onClick={() => claimAllMail(tab)}
                  className="cozy-pill cozy-pill-honey flex-1 py-3"
                >
                  <GameIcon name="effect-sparkle" className="h-4 w-4" />
                  <span>Claim All{unclaimedCount > 0 ? ` (${unclaimedCount})` : ''}</span>
                </button>
              </div>
            </div>

            {/* Right Column: Ivory Reading Pane */}
            {selectedLetter && (
              <article className="relative flex min-h-0 flex-1 flex-col rounded-[30px] bg-cream-light px-6 py-6 sm:px-8 sm:py-7">
                {/* Letter Header */}
                <div className="cozy-ruled flex flex-wrap items-start justify-between gap-3 pb-4">
                  <div className="min-w-0">
                    <h2 className="font-display text-xl font-bold text-espresso sm:text-2xl">
                      {selectedLetter.subject}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-taupe">
                      <span>From {selectedLetter.sender}</span>
                      <span aria-hidden>•</span>
                      <span className="font-extrabold text-amber-ink">
                        {getExpiryLabel(selectedLetter)}
                      </span>
                      <span aria-hidden>•</span>
                      <span>{selectedLetter.timestamp}</span>
                    </div>
                  </div>
                  <span className="cozy-chip bg-cream text-ink-soft">
                    {tab === 'system' ? 'Guild Dispatch' : 'Neighbor Post'}
                  </span>
                </div>

                {/* Dotted Ruled Letter Body */}
                <div className="cozy-scroll mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
                  <div className="space-y-1">
                    {paragraphs.map((line, idx) => (
                      <p
                        key={idx}
                        className="cozy-ruled py-2.5 text-[15px] font-semibold leading-relaxed text-ink-soft"
                      >
                        {line}
                      </p>
                    ))}
                  </div>

                  {selectedLetter.gift && (
                    <div className="mt-6">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-espresso">
                          <GameIcon name="utility-download" className="h-4 w-4" />
                          <span>Attachments</span>
                        </h3>
                        <span className="text-xs font-extrabold text-amber-ink">
                          {selectedLetter.gift.label}
                        </span>
                      </div>

                      {/* Circular Attachment Chips */}
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        {selectedLetter.gift.gold > 0 && (
                          <div className="flex flex-col items-center gap-1">
                            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-cream ring-2 ring-tab">
                              <GameIcon name="gold" className="h-8 w-8" />
                              <span className="absolute -bottom-1 rounded-full bg-cocoa px-2 py-0.5 text-[10px] font-black text-cream-light">
                                +{selectedLetter.gift.gold}
                              </span>
                            </div>
                            <span className="text-[11px] font-bold text-taupe">Gold</span>
                          </div>
                        )}

                        {selectedLetter.gift.rep > 0 && (
                          <div className="flex flex-col items-center gap-1">
                            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-cream ring-2 ring-tab">
                              <GameIcon name="reputation" className="h-8 w-8" />
                              <span className="absolute -bottom-1 rounded-full bg-cocoa px-2 py-0.5 text-[10px] font-black text-cream-light">
                                +{selectedLetter.gift.rep}
                              </span>
                            </div>
                            <span className="text-[11px] font-bold text-taupe">Reputation</span>
                          </div>
                        )}

                        {(selectedLetter.gift.items || []).map((item) => {
                          const meta = lookupItemMeta(item);
                          return (
                            <div key={`${item.type}-${item.id}`} className="flex flex-col items-center gap-1">
                              <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-cream ring-2 ring-tab">
                                <GameArtIcon type={meta.artType} id={meta.artId} className="h-11 w-11" />
                                <span className="absolute -bottom-1 rounded-full bg-cocoa px-2 py-0.5 text-[10px] font-black text-cream-light">
                                  ×{item.qty}
                                </span>
                              </div>
                              <span className="max-w-[78px] truncate text-[11px] font-bold text-taupe">
                                {meta.name}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Reading Pane Footer: Claim + Circular Trash */}
                <div className="mt-5 flex items-center justify-between gap-3 pt-2">
                  <div>
                    {selectedLetter.gift ? (
                      selectedLetter.giftClaimed ? (
                        <span className="cozy-pill bg-sage-soft text-sage-deep">
                          <Check className="h-4 w-4" strokeWidth={3} />
                          <span>Gifts Claimed</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => claimMailAttachment(selectedLetter.id)}
                          className="cozy-pill cozy-pill-honey px-6 py-3"
                        >
                          <GameIcon name="utility-download" className="h-4 w-4" />
                          <span>Claim Attachments</span>
                        </button>
                      )
                    ) : (
                      <span className="text-xs font-bold text-taupe">No attachments on this letter</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteMail(selectedLetter.id)}
                    aria-label="Delete letter"
                    title={
                      selectedLetter.gift && !selectedLetter.giftClaimed
                        ? 'Claim attached gifts before deleting'
                        : 'Delete this letter'
                    }
                    className={`cozy-icon-btn h-11 w-11 ${
                      selectedLetter.gift && !selectedLetter.giftClaimed
                        ? 'opacity-45'
                        : 'hover:!bg-coral-soft hover:!text-coral'
                    }`}
                  >
                    <GameIcon name="utility-trash" className="h-5 w-5" />
                  </button>
                </div>
              </article>
            )}
          </>
        )}
      </div>
    </div>
  );
}
