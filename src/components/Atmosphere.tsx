/**
 * Ambient atmosphere layer: soft fog gradient + faint floating embers.
 * Purely decorative, pointer-events none, fixed to the viewport.
 * Gentle motion only (steering: no flashing, no jump scares).
 */
export function Atmosphere() {
  return (
    <>
      {/* Fog gradient at the bottom edge */}
      <div className="fog-overlay" aria-hidden />

      {/* Floating ember particles */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden z-0"
        aria-hidden
      >
        <Ember className="animate-ember-1" left="12%" bottom="6%" size={5} />
        <Ember className="animate-ember-2" left="32%" bottom="10%" size={3} />
        <Ember className="animate-ember-3" left="55%" bottom="4%" size={6} />
        <Ember className="animate-ember-4" left="74%" bottom="12%" size={4} />
        <Ember className="animate-ember-5" left="90%" bottom="8%" size={3} />
      </div>
    </>
  )
}

function Ember({
  className, left, bottom, size,
}: {
  className: string
  left: string
  bottom: string
  size: number
}) {
  return (
    <span
      className={`absolute rounded-full bg-candlelight ${className}`}
      style={{ left, bottom, width: size, height: size, opacity: 0.35 }}
    />
  )
}
