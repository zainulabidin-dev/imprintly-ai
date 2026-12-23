/**
 * Local template assistant — NOT a real AI model.
 *
 * No AI API key is available for this project, so this provider generates
 * chapter outlines and writing prompts deterministically from local
 * story-structure templates (three-act beats, genre conventions) combined
 * with the writer's own title, genre, premise and audience inputs.
 * Everything it returns is labelled as template-generated, in the API
 * response and in the UI.
 *
 * Provider interface (so a real AI provider can plug in later):
 *   {
 *     id: string,            // e.g. 'local-template'
 *     label: string,         // human-readable, shown in the UI
 *     isAiModel: boolean,    // must stay honest
 *     generateOutline({ title, genre, premise, audience, chapterCount })
 *       -> Promise<{ provider, label, isAiModel, disclaimer, title, genre,
 *                    premise, audience, chapters: [{ title, summary, prompt }] }>
 *   }
 * A future provider (e.g. an LLM API selected via AI_PROVIDER + AI_API_KEY)
 * only needs to implement generateOutline with the same return shape.
 */

const GENRE_BEATS = {
  mystery: [
    ['The Ordinary World, Disturbed', 'Introduce the setting and the small wrong detail nobody else notices.'],
    ['A Question That Will Not Sit Still', 'The protagonist follows the detail and finds it connects to something older.'],
    ['First Suspect, First Lie', 'Someone helpful gives an answer that is almost true.'],
    ['The Cost of Asking', 'Digging deeper costs the protagonist trust, safety or standing.'],
    ['A Second Thread', 'A parallel clue reframes the first — the case is bigger than it looked.'],
    ['The False Solution', 'Everything seems explained, except one fact that will not fit.'],
    ['The Turn', 'The overlooked detail from chapter one becomes the key.'],
    ['The Reckoning', 'Confrontation: the truth is named, and someone must pay for it.'],
    ['What Remains', 'Aftermath — what the town, and the protagonist, carry forward.'],
  ],
  fantasy: [
    ['The World Before the Door', 'Ground the reader in the everyday world and its one strange rule.'],
    ['The Call Across the Threshold', 'An invitation, theft or accident pulls the protagonist out of the ordinary.'],
    ['Allies, Maps and Warnings', 'Companions gather; the journey\'s true price is hinted at.'],
    ['The First Trial', 'A test of wit or courage that changes how the protagonist sees themselves.'],
    ['The Deepening Dark', 'The antagonist\'s reach becomes personal.'],
    ['The Price of Power', 'A gift or ability demands something real in return.'],
    ['The Lowest Point', 'Loss, betrayal or failure strips away the easy path.'],
    ['The Return with Fire', 'The protagonist faces the source of the threat changed, not just armed.'],
    ['A New Ordinary', 'Home again — but the world, and the hero, are not what they were.'],
  ],
  'science fiction': [
    ['A Future, Up Close', 'Show the changed world through one person\'s ordinary day.'],
    ['The Anomaly', 'A signal, artefact or result that should not exist.'],
    ['Who Benefits?', 'Factions form around the anomaly; motives stay murky.'],
    ['First Contact with the Truth', 'The protagonist learns one real fact — and it is worse than guessing.'],
    ['The Human Cost', 'Technology meets grief, love or ambition, and something breaks.'],
    ['Escalation', 'The anomaly grows; containment fails.'],
    ['The Choice', 'Two futures, both expensive. The protagonist must pick who pays.'],
    ['The Signal Answered', 'Climax: the decision is acted on, not just made.'],
    ['After the Noise', 'A quieter world, permanently altered.'],
  ],
  romance: [
    ['Two Lives, One Collision', 'Introduce both leads in their separate worlds, then collide them.'],
    ['Reluctant Proximity', 'Circumstances force them together; sparks read as friction.'],
    ['The First Honest Moment', 'A small vulnerability neither planned to share.'],
    ['Old Wounds', 'Each lead\'s past explains why love feels risky.'],
    ['Almost', 'A near-confession interrupted by the very fear that drives the book.'],
    ['The Rupture', 'A misunderstanding or truth drives them apart.'],
    ['The Work of Change', 'Alone, each lead does the inner work the relationship requires.'],
    ['The Grand, Honest Gesture', 'Not spectacle — proof of change, offered freely.'],
    ['Chosen, Daily', 'A closing scene that shows love as practice, not just feeling.'],
  ],
  business: [
    ['The Problem, Priced', 'Name the reader\'s problem and what it quietly costs them.'],
    ['Why the Usual Fixes Fail', 'Dismantle the common advice with evidence and examples.'],
    ['The Core Idea', 'State your framework in one memorable sentence, then unpack it.'],
    ['Step One in Practice', 'The first move, with a worked example.'],
    ['Step Two in Practice', 'The second move, including the mistakes to expect.'],
    ['Step Three in Practice', 'The third move — where results compound.'],
    ['Objections, Answered', 'Take the sceptical reader seriously and answer plainly.'],
    ['A Week-by-Week Plan', 'Turn the framework into a schedule the reader can start Monday.'],
    ['The Long Game', 'How to keep the gains and what to learn next.'],
  ],
  'self-development': [
    ['Where You Are', 'Describe the reader\'s starting point with honesty and warmth.'],
    ['Why Willpower Is Not the Plan', 'Explain the real mechanism behind the struggle.'],
    ['The Smallest Useful Change', 'Introduce one habit small enough to start today.'],
    ['Designing Your Environment', 'Make the good choice the easy choice.'],
    ['When You Slip', 'A kind, practical protocol for bad days.'],
    ['Tracking Without Obsessing', 'Measure progress in a way that encourages, not shames.'],
    ['Identity, Not Just Outcomes', 'Who the reader is becoming, page by page.'],
    ['A Thirty-Day Practice', 'A concrete month of small reps.'],
    ['Keeping It for Life', 'Maintenance, seasons, and starting again gracefully.'],
  ],
};

const DEFAULT_BEATS = [
  ['Opening Image', 'Begin with a scene that shows the world and the want at the heart of the book.'],
  ['The Inciting Change', 'Something shifts and the old way of living no longer works.'],
  ['Resistance', 'The protagonist tries to return to normal — and cannot.'],
  ['Crossing Over', 'A decision commits them to the journey.'],
  ['Trials and Discoveries', 'Each attempt teaches a skill and reveals a deeper problem.'],
  ['The Midpoint Turn', 'Stakes rise; a revelation changes the goal.'],
  ['The Darkest Hour', 'Failure or loss makes success look impossible.'],
  ['The Climax', 'The protagonist acts on everything learned, at real cost.'],
  ['Resolution', 'Show the new normal and what it means.'],
];

function beatsForGenre(genre) {
  return GENRE_BEATS[String(genre).trim().toLowerCase()] || DEFAULT_BEATS;
}

/** Pick `count` beats spread evenly across the template arc. */
function selectBeats(beats, count) {
  if (count >= beats.length) {
    const extra = [];
    for (let i = beats.length; i < count; i += 1) {
      extra.push([
        `Deepening — Part ${i - beats.length + 1}`,
        'Complicate the central thread: raise the stakes, test a relationship, or reveal a cost.',
      ]);
    }
    // Keep the final beat last so the arc still resolves at the end.
    return [...beats.slice(0, -1), ...extra, beats[beats.length - 1]];
  }
  if (count === 1) return [beats[0]];
  const picked = [];
  for (let i = 0; i < count; i += 1) {
    const index = Math.round((i * (beats.length - 1)) / (count - 1));
    picked.push(beats[index]);
  }
  return picked;
}

export const localTemplateProvider = {
  id: 'local-template',
  label: 'Local template assistant (not real AI)',
  isAiModel: false,

  async generateOutline({ title, genre, premise, audience, chapterCount }) {
    const beats = selectBeats(beatsForGenre(genre), chapterCount);
    const premiseLine = premise
      ? `Build this chapter around your premise: "${premise}"`
      : 'Add your premise in the assistant form to make these prompts more specific.';
    const audienceLine = audience ? ` Write it for: ${audience}.` : '';

    const chapters = beats.map(([beatTitle, beatSummary], index) => ({
      title: `Chapter ${index + 1} — ${beatTitle}`,
      summary: beatSummary,
      prompt:
        `${beatSummary} ${premiseLine}${audienceLine} ` +
        `End the chapter on a question, decision or image that pulls the reader into chapter ${index + 2 > chapterCount ? 'the next book' : index + 2}.`,
    }));

    return {
      provider: this.id,
      label: this.label,
      isAiModel: false,
      disclaimer:
        'Generated locally from story-structure templates using your inputs. ' +
        'No AI model was used and no text left this server. Treat it as a ' +
        'starting outline to rewrite in your own voice.',
      title,
      genre,
      premise,
      audience,
      chapters,
    };
  },
};
