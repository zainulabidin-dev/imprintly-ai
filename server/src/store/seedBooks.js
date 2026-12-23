// Sample/demo books so the library, editor and reader can be explored
// immediately. They are clearly labelled `isSample: true` in the API and UI.
const now = new Date('2026-12-01T09:00:00.000Z').toISOString();

export const seedBooks = [
  {
    id: 'sample-lantern-keeper',
    title: 'The Lantern Keeper',
    author: 'Sample Author',
    category: 'Fiction',
    description:
      'Sample/demo book. A lighthouse keeper on a quiet coast discovers that every light he tends keeps one old memory from going dark.',
    status: 'in-progress',
    targetWordCount: 12000,
    isSample: true,
    readingChapterId: null,
    chapters: [
      {
        id: 'sample-lantern-ch1',
        title: 'Chapter One — The Last Light on the Point',
        body: 'The lamp had burned for forty-one years, and Elias had trimmed its wick for thirty of them.\n\nOn the evening the story begins, the sea was flat as paper and the gulls had gone quiet an hour before dusk. Elias climbed the iron stairs the way he always did, counting each step under his breath, carrying the oil can in one hand and a tin cup of tea in the other.\n\nAt the top he stopped. Someone had left a second cup beside the lamp, still warm.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'sample-lantern-ch2',
        title: 'Chapter Two — A Visitor at Low Tide',
        body: 'By morning the tide had pulled back far enough to show the old causeway, stones dark and shining.\n\nA woman stood halfway across it, holding her shoes in one hand, watching the tower as if she had been expected. "You keep the light," she said when Elias reached her. "I have come to ask what it has been keeping for you."',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'sample-lantern-ch3',
        title: 'Chapter Three — What the Light Remembers',
        body: 'Elias did not answer at once. Instead he looked up at the lamp room, where the great lens turned slowly in the daylight, gathering the pale sun and throwing it back in pieces.\n\n"Come up," he said at last. "It is easier to show you than to tell you."',
        createdAt: now,
        updatedAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'sample-quiet-ledger',
    title: 'The Quiet Ledger',
    author: 'Sample Author',
    category: 'Mystery',
    description:
      'Sample/demo book. A small-town accountant finds one page in the town ledger that was never meant to balance.',
    status: 'draft',
    targetWordCount: 30000,
    isSample: true,
    readingChapterId: null,
    chapters: [
      {
        id: 'sample-ledger-ch1',
        title: 'Chapter One — Page Forty-Seven',
        body: 'Mara had balanced the town books for eleven years without once finding a number that refused to sit still.\n\nPage forty-seven refused.\n\nThe column added up. The row added up. Only the page itself, taken as a whole, was short by exactly one hundred pounds — as if a single entry had been written in ink that only some eyes could see.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'sample-ledger-ch2',
        title: 'Chapter Two — The Handwriting',
        body: 'She held the page to the window. Under the ruled lines, faint as breath on glass, a second hand had written a name she knew from the war memorial by the green.\n\nMara closed the ledger, locked the office, and walked home the long way, past the memorial, to read the name again in stone.',
        createdAt: now,
        updatedAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'sample-small-habits',
    title: 'Small Habits, Steady Pages',
    author: 'Sample Author',
    category: 'Self-Development',
    description:
      'Sample/demo book. A practical guide to writing a little every day — one honest page at a time.',
    status: 'completed',
    targetWordCount: 2000,
    isSample: true,
    readingChapterId: null,
    chapters: [
      {
        id: 'sample-habits-ch1',
        title: 'Chapter One — Start Smaller Than You Think',
        body: 'Most writing plans fail because they begin at the size of the ambition instead of the size of the day.\n\nA page is small enough to finish and large enough to matter. Write one page before you check anything else, and let the book grow the way paths are made: by walking, not by wishing.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'sample-habits-ch2',
        title: 'Chapter Two — Protect the Hour',
        body: 'Choose an hour and defend it kindly. Tell the people around you, put the phone in another room, and keep the same chair, the same cup, the same opening line of music.\n\nRitual is not superstition. It is a shortcut your mind learns, so starting costs less each time.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'sample-habits-ch3',
        title: 'Chapter Three — Finish Ugly, Revise Kindly',
        body: 'A finished rough chapter can be revised. A perfect unwritten one cannot.\n\nLet the first draft be honest rather than beautiful, then return with fresh eyes and a kind pencil. Books are not written in a sitting; they are drafted page by page.',
        createdAt: now,
        updatedAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  },
];
