/**
 * How to Play view — Requirement 9.2
 *
 * Three steps, midnight-UTC rollover explanation, browser storage note.
 * Voice: playful-spooky, family-friendly. Instructions are clear, not spooky.
 */
export function HowToPlay() {
  return (
    <section className="w-full max-w-xl mx-auto">
      <h2 className="font-display text-candlelight text-xl md:text-2xl mb-6 text-center">
        How to Play
      </h2>

      <div className="bg-crypt-purple rounded-2xl p-6 md:p-8 shadow-lg flex flex-col gap-6">
        <Step n={1} emoji="🎃" title="Read the dilemma">
          Every day at midnight UTC a new spooky dilemma appears with two
          choices: A or B. No peeking at the results before you vote!
        </Step>

        <Step n={2} emoji="🗳️" title="Cast your vote">
          Pick the option you think the crowd will choose. You get one vote per
          day — no take-backs. Your answer is locked in until the next dilemma.
        </Step>

        <Step n={3} emoji="🕯️" title="See the verdict &amp; earn points">
          After voting, the crowd split is revealed. Call the majority and earn{' '}
          <span className="text-candlelight font-semibold">+10 points</span> and
          grow your candle streak. Land an exact tie for{' '}
          <span className="text-candlelight font-semibold">+5 points</span>.
          Miss the majority and the flame stays unlit.
        </Step>

        <div className="border-t border-fog-grey/20 pt-5 flex flex-col gap-4">
          <InfoRow emoji="🕛" label="New dilemma every night at midnight UTC">
            Your local clock may differ. The countdown in the app shows exactly
            how long until the next haunt begins.
          </InfoRow>

          <InfoRow emoji="💾" label="Progress saved in your browser">
            Your points, streak, and vote history are stored in this browser's
            local storage. No account needed — but clearing your browser data
            will reset your progress.
          </InfoRow>

          <InfoRow emoji="👻" label="Share the verdict">
            After voting, hit <span className="text-candlelight">Share</span> to
            spread the haunt to your friends (without spoiling today's answer).
          </InfoRow>
        </div>
      </div>
    </section>
  )
}

function Step({
  n, emoji, title, children,
}: {
  n: number
  emoji: string
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex gap-4">
      <div className="shrink-0 flex flex-col items-center">
        <span
          className="
            w-9 h-9 rounded-full bg-candlelight text-midnight
            flex items-center justify-center font-display font-bold text-sm
          "
        >
          {n}
        </span>
        {n < 3 && <span className="w-px flex-1 bg-fog-grey/20 mt-1" />}
      </div>
      <div className="pb-2">
        <h3 className="font-display text-ghost-white text-base mb-1">
          {emoji} {title}
        </h3>
        <p className="text-fog-grey text-sm leading-relaxed">{children}</p>
      </div>
    </div>
  )
}

function InfoRow({
  emoji, label, children,
}: {
  emoji: string
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex gap-3">
      <span className="text-xl shrink-0 mt-0.5" aria-hidden>{emoji}</span>
      <div>
        <p className="text-ghost-white text-sm font-semibold mb-0.5">{label}</p>
        <p className="text-fog-grey text-sm leading-relaxed">{children}</p>
      </div>
    </div>
  )
}
