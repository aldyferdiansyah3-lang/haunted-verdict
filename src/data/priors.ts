/**
 * Semantic Prior table — Haunted Verdict (Requirement 11.1)
 *
 * One content-derived majority estimate per dilemma: the percentage of a
 * general playful audience expected to pick option A, plus the reasoning.
 * Drafted by an analysis pass that READ each dilemma's question and options
 * (the Kiro "dilemma-writer" role, executed with Gemini 4 Carbon via
 * Antigravity on 1 Dec 2026) and hand-verified against the bank.
 *
 * CRITICAL: entries are keyed by the dilemma's CONTENT (question + both
 * options), never by its ID. Rename an ID and the prior follows the text;
 * rewrite the text and the old prior no longer matches — priorForContent
 * returns null and the game falls back to a neutral 50/50 until the new
 * content is re-estimated. An ID hash could never tell the difference;
 * this table can.
 */

export interface SemanticPrior {
  /** Estimated percent of the crowd choosing option A (35–65). */
  priorA: number
  /** One-line rationale for the estimate. */
  reason: string
}

/** Stable content key for a dilemma's text. */
export function contentKey(question: string, optionA: string, optionB: string): string {
  return JSON.stringify([question, optionA, optionB])
}

const PRIORS_BY_CONTENT: Record<string, SemanticPrior> = {
  // hv-001 — A: 47% / B: 53%
  "[\"You hear a knock at midnight. Who do you hope it is?\",\"A polite vampire who always knocks first\",\"A ghost who forgot how doors work\"]": { priorA: 47, reason: "Goofy ghost humor slightly edges out inviting a polite vampire." },
  // hv-002 — A: 65% / B: 35%
  "[\"Pick a haunted-house roommate:\",\"A ghost who does the dishes, but only at 3 AM\",\"A skeleton who practices trumpet all night\"]": { priorA: 65, reason: "Adults overwhelmingly prefer free dishwashing over sleepless trumpet noise." },
  // hv-003 — A: 62% / B: 38%
  "[\"Better Halloween candy haul:\",\"Full-size chocolate bars, every house\",\"One mysterious candy that tastes different with every bite\"]": { priorA: 62, reason: "Guaranteed full chocolate bars beat one risky mystery candy." },
  // hv-004 — A: 64% / B: 36%
  "[\"A black cat crosses your path. Your move:\",\"Pet it, obviously\",\"Walk around it, just in case\"]": { priorA: 64, reason: "Online cat lovers eagerly pet black cats over old superstitions." },
  // hv-005 — A: 53% / B: 47%
  "[\"Choose your monster best friend:\",\"Frankenstein's monster — great hugs, terrible dancer\",\"A werewolf — loyal, but sheds everywhere\"]": { priorA: 53, reason: "Great hugs and funny bad dancing narrowly beat endless shedding." },
  // hv-006 — A: 36% / B: 64%
  "[\"The attic door creaks open by itself. You:\",\"Go up with a flashlight\",\"Nope. The attic owns itself now\"]": { priorA: 36, reason: "Playful horror fans overwhelmingly pick the funny, safe nope option." },
  // hv-007 — A: 41% / B: 59%
  "[\"Better spooky superpower:\",\"Talk to ghosts\",\"Turn invisible at will\"]": { priorA: 41, reason: "Practical invisibility appeals more broadly than creepy ghost conversations." },
  // hv-008 — A: 54% / B: 46%
  "[\"Pick a haunted vehicle:\",\"A flying broom with no brakes\",\"A ghost train that is always on time — to the afterlife\"]": { priorA: 54, reason: "Slapstick broomstick flight feels livelier than riding toward death." },
  // hv-009 — A: 39% / B: 61%
  "[\"Your jack-o'-lantern comes to life. Its first words:\",\"\\\"Trick or treat!\\\"\",\"\\\"Nice carving, human.\\\"\"]": { priorA: 39, reason: "Witty compliments from a sentient pumpkin beat generic holiday phrases." },
  // hv-010 — A: 48% / B: 52%
  "[\"Scariest sound at 2 AM:\",\"Slow footsteps upstairs — and you live alone\",\"Your own voice whispering your name from the closet\"]": { priorA: 48, reason: "Uncanny closet whispers slightly outscare realistic upstairs intruder footsteps." },
  // hv-011 — A: 37% / B: 63%
  "[\"Choose a cursed object to keep:\",\"A mirror that shows you 10 years older\",\"A music box that plays a song nobody ever wrote\"]": { priorA: 37, reason: "Mysterious original music charms far more than aging ten years." },
  // hv-012 — A: 46% / B: 54%
  "[\"Better witch's familiar:\",\"A sarcastic raven\",\"A cat who judges you silently\"]": { priorA: 46, reason: "Sarcastic ravens amuse, yet judgmental cats hold fierce internet loyalty." },
  // hv-013 — A: 40% / B: 60%
  "[\"Lost in a haunted forest, you follow:\",\"The faint sound of music\",\"The trail of glowing mushrooms\"]": { priorA: 40, reason: "Glowing mushrooms offer cozy magic, whereas forest music screams trap." },
  // hv-014 — A: 38% / B: 62%
  "[\"Pick a potion side effect:\",\"You hiccup bats for a day\",\"Your shadow dances on its own for a week\"]": { priorA: 38, reason: "A whimsical dancing shadow beats physically uncomfortable bat hiccups." },
  // hv-015 — A: 61% / B: 39%
  "[\"The zombie apocalypse starts. Your job:\",\"Snack supplier — everyone protects you\",\"The one who finally reads the ancient survival book\"]": { priorA: 61, reason: "Food appeal and guaranteed protection beat stressful apocalypse studying." },
  // hv-016 — A: 60% / B: 40%
  "[\"Better haunted holiday home:\",\"A castle with a moody organ player\",\"A cabin where the paintings follow you with their eyes\"]": { priorA: 60, reason: "Dramatic castle atmosphere beats creepy paintings invading your privacy." },
  // hv-017 — A: 35% / B: 65%
  "[\"A vampire offers you eternal life. The catch:\",\"You can never eat garlic bread again\",\"You sparkle embarrassingly in sunlight\"]": { priorA: 35, reason: "Internet voters worship garlic bread and gladly accept silly sparkles." },
  // hv-018 — A: 58% / B: 42%
  "[\"Choose your ghostly job in the afterlife:\",\"Haunting a library — quiet, good books\",\"Haunting a theme park — endless screams, great fun\"]": { priorA: 58, reason: "Cozy quiet and endless books beat eternity amid loud screams." },
  // hv-019 — A: 52% / B: 48%
  "[\"Scariest tiny thing:\",\"A doll that changes position every night\",\"A door open exactly one inch more than you left it\"]": { priorA: 52, reason: "Creepy moving dolls slightly edge out subtle ajar door paranoia." },
  // hv-020 — A: 63% / B: 37%
  "[\"Costume with a real power for one night:\",\"Dress as a ghost — you can actually float\",\"Dress as a vampire — real fangs included\"]": { priorA: 63, reason: "Magical levitation easily beats merely growing sharp vampire teeth." },
  // hv-021 — A: 39% / B: 61%
  "[\"You find a spellbook. First spell you try:\",\"Summon unlimited pizza\",\"Talk to your pet\"]": { priorA: 39, reason: "Pizza is affordable, whereas speaking with beloved pets feels priceless." },
  // hv-022 — A: 51% / B: 49%
  "[\"Pick a monster to babysit:\",\"A baby dragon with fiery hiccups\",\"A tiny kraken in the bathtub\"]": { priorA: 51, reason: "Beloved baby dragon cuteness barely outweighs safe bathtub containment." },
  // hv-023 — A: 42% / B: 58%
  "[\"The full moon rises and you feel strange. You're turning into:\",\"A werewolf\",\"A were-cat — same drama, smaller package\"]": { priorA: 42, reason: "Cat popularity and funny dramatic framing push were-cats ahead." },
  // hv-024 — A: 36% / B: 64%
  "[\"Better haunted snack:\",\"Ghost-pepper chips that whisper\",\"Candy corn that tastes like your favorite memory\"]": { priorA: 36, reason: "Warm nostalgic flavors easily beat painful spice and creepy whispers." },
  // hv-025 — A: 56% / B: 44%
  "[\"A skeleton invites you to dinner. You bring:\",\"Flowers — he's trying his best\",\"Calcium supplements — the practical gift\"]": { priorA: 56, reason: "Sweet empathy for an earnest host beats practical calcium jokes." },
  // hv-026 — A: 37% / B: 63%
  "[\"Choose your cursed ringtone:\",\"A distant child laughing, forever\",\"Church bells at random hours\"]": { priorA: 37, reason: "Annoying church bells beat terrifying ghostly child laughter every time." },
  // hv-027 — A: 43% / B: 57%
  "[\"You're a ghost for one night. You haunt:\",\"Your school or workplace — revenge time\",\"A fancy hotel — enjoy the amenities\"]": { priorA: 43, reason: "Luxury hotel escapism beats revisiting work on your ghostly night." },
  // hv-028 — A: 38% / B: 62%
  "[\"Better pumpkin-spice deal:\",\"Pumpkin spice everything, forever\",\"One perfect pumpkin pie that never runs out\"]": { priorA: 38, reason: "Infinite optional pie beats overwhelming pumpkin spice in every meal." },
  // hv-029 — A: 64% / B: 36%
  "[\"The haunted elevator has only two buttons:\",\"Floor 13\",\"Basement level B13 — somehow worse\"]": { priorA: 64, reason: "Going upstairs feels much safer than descending thirteen creepy basements." },
  // hv-030 — A: 45% / B: 55%
  "[\"Taste-test one witch's-brew ingredient:\",\"Giggle root\",\"Powdered moonlight\"]": { priorA: 45, reason: "Sparkling moonlight sounds more appetizing and magical than earthy roots." },
  // hv-031 — A: 57% / B: 43%
  "[\"A mummy offers you life advice. You:\",\"Listen — he has seen empires fall\",\"Politely re-wrap him and leave\"]": { priorA: 57, reason: "Curiosity about ancient wisdom beats awkwardly wrapping a polite mummy." },
  // hv-032 — A: 41% / B: 59%
  "[\"Better spooky pet:\",\"A three-eyed toad who predicts rain\",\"A bat who delivers your mail\"]": { priorA: 41, reason: "Cute bat mail couriers charm more than redundant weather toads." },
  // hv-033 — A: 61% / B: 39%
  "[\"Spend one night in:\",\"A graveyard with friendly ghosts\",\"An abandoned mall with flickering lights\"]": { priorA: 61, reason: "Guaranteed friendly ghosts feel safer than eerie abandoned mall horror." },
  // hv-034 — A: 59% / B: 41%
  "[\"Choose your haunted talent:\",\"You play piano beautifully — but only haunted songs\",\"You carve every pumpkin perfectly — but it judges the neighbors\"]": { priorA: 59, reason: "Gorgeous gothic piano mastery year round beats seasonal pumpkin carving." },
  // hv-035 — A: 55% / B: 45%
  "[\"Fog rolls in. A figure approaches. It's:\",\"A headless horseman asking for directions\",\"A Victorian child selling lemonade — somehow scarier\"]": { priorA: 55, reason: "Helping a lost horseman feels safer than creepy Victorian children." },
  // hv-036 — A: 54% / B: 46%
  "[\"Better monster roommate deal:\",\"The vampire takes every night shift — all of them\",\"The ghost pays no rent but scares away burglars\"]": { priorA: 54, reason: "Adults dislike freeloading roommates, favoring a helpful night shift vampire." },
  // hv-037 — A: 42% / B: 58%
  "[\"Pick a cursed app:\",\"A weather app that's always right — about other dimensions\",\"A maps app that adds one mysterious street every day\"]": { priorA: 42, reason: "Secret magical streets promise real adventure over useless alien forecasts." },
  // hv-038 — A: 44% / B: 56%
  "[\"Your reflection waves at you first. You:\",\"Wave back — be polite\",\"Move house. Today.\"]": { priorA: 44, reason: "Horror survival instincts edge out humorous awkward politeness toward mirrors." },
  // hv-039 — A: 43% / B: 57%
  "[\"Better Halloween party host:\",\"Dracula — classy, dramatic, great capes\",\"A witch — unbeatable snacks and floating candles\"]": { priorA: 43, reason: "Dracula brings iconic flair, yet unbeatable snacks and candles win." },
  // hv-040 — A: 38% / B: 62%
  "[\"A cauldron is bubbling in your kitchen. You:\",\"Taste it. Adventure!\",\"Label it \\\"do not touch\\\" and back away slowly\"]": { priorA: 38, reason: "Cautious humor and funny labeling beat tasting mystery kitchen potions." },
  // hv-041 — A: 41% / B: 59%
  "[\"Choose your spooky-season job:\",\"Professional haunted-house actor\",\"Graveyard tour guide with real ghost stories\"]": { priorA: 41, reason: "Cozy ghost storytelling walks beat exhausting screams inside sweaty costumes." },
  // hv-042 — A: 49% / B: 51%
  "[\"The crows outside your window are all watching you. You think:\",\"They know something I don't\",\"They're just here for the snacks I drop\"]": { priorA: 49, reason: "Funny snack realism barely edges out dramatic crow omen paranoia." },
  // hv-043 — A: 55% / B: 45%
  "[\"Better way to travel on Halloween night:\",\"Broomstick — windy, but free\",\"A pumpkin carriage — stylish, expires at midnight\"]": { priorA: 55, reason: "Free skyward flight without a midnight curfew beats temporary carriages." },
  // hv-044 — A: 46% / B: 54%
  "[\"A ghost offers to do one chore forever:\",\"Haunt the laundry pile until it folds itself\",\"Scare the dust away — the house is always clean\"]": { priorA: 46, reason: "Effortless whole house cleanliness beats even magical laundry folding." },
  // hv-045 — A: 40% / B: 60%
  "[\"Pick your monster alarm clock:\",\"A tiny banshee — impossible to snooze\",\"A zombie hand that taps your shoulder at dawn\"]": { priorA: 40, reason: "Gentle shoulder taps at dawn beat jarring banshee alarm shrieks." },
  // hv-046 — A: 35% / B: 65%
  "[\"You write the rules for a haunted house. Rule #1:\",\"The dolls are in charge now\",\"If the organ plays itself, just dance\"]": { priorA: 35, reason: "Spontaneous ghost organ dancing beats surrendering power to creepy dolls." },
  // hv-047 — A: 62% / B: 38%
  "[\"Better treasure from a sunken ghost ship:\",\"A chest of gold that whispers sea shanties\",\"A map to a second, fancier ghost ship\"]": { priorA: 62, reason: "Guaranteed gold plus beloved sea shanties beat risky extra quests." },
  // hv-048 — A: 37% / B: 63%
  "[\"A witch grants one wish, with a spooky twist:\",\"Unlimited money — all in ancient cursed coins\",\"Perfect health — but you sneeze glitter bats on Fridays\"]": { priorA: 37, reason: "Perfect health with whimsical glitter bats beats unspendable cursed coins." },
  // hv-049 — A: 63% / B: 37%
  "[\"Scariest board-game night:\",\"A Ouija board that spells out spoilers for your life\",\"A chess set whose pieces move back when you blink\"]": { priorA: 63, reason: "Existential life spoilers on a Ouija board outscare cheating chess." },
  // hv-050 — A: 40% / B: 60%
  "[\"You host a monsters' dinner party. The seating nightmare:\",\"Seat the vampire next to the garlic bread\",\"Seat the werewolf under the full-moon window\"]": { priorA: 40, reason: "Garlic bread moves easily, whereas indoor werewolf transformations ruin dinner." },
}

/**
 * Looks up the Semantic Prior for a dilemma by its CONTENT.
 * Returns null when the content has no estimate (e.g. the text was edited
 * after the analysis pass) — callers then use a neutral 50/50 prior.
 */
export function priorForContent(
  question: string,
  optionA: string,
  optionB: string,
): SemanticPrior | null {
  return PRIORS_BY_CONTENT[contentKey(question, optionA, optionB)] ?? null
}
