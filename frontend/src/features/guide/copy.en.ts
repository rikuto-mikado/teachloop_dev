import { MAX_PARTICIPANTS } from '@/types/protocol';
import type { GuideChapter, GuideCopy } from './copy';

/** English guide. Same chapters, blocks, figures and callouts as the Japanese original. */
const chaptersEn: readonly GuideChapter[] = [
  {
    id: 'overview',
    kicker: 'Introduction',
    title: 'What TeachLoop does',
    lead: 'Students send how well they understand with one tap. Their answers gather on the teacher’s screen, and students who get it are paired with students who need help in a moment.',
    blocks: [
      {
        kind: 'cards',
        items: [
          {
            glyph: 'tap',
            title: '1. Choose',
            body: 'After solving the problem, students tap “Got it!”, “Mostly OK” or “Help me!”, whichever is closest.',
          },
          {
            glyph: 'pair',
            title: '2. Teach each other',
            body: '“Start matching!” forms pairs and groups of students who can teach and students who want help.',
          },
          {
            glyph: 'recheck',
            title: '3. Check again',
            body: 'After teaching, a quick “Check again” shows right away how much understanding grew.',
          },
        ],
      },
      {
        kind: 'cards',
        items: [
          {
            glyph: 'door',
            title: 'No accounts',
            body: 'No sign-in and no email address. Create a room and use it in class right away.',
          },
          {
            glyph: 'phoneQr',
            title: 'Nothing to install',
            body: 'Phones, tablets, Chromebooks and PCs: open the browser and scan the QR code.',
          },
          {
            glyph: 'people',
            title: `Up to ${MAX_PARTICIPANTS} per room`,
            body: 'A whole class fits. Even when 50 students tap at once, the screen keeps up.',
          },
          {
            glyph: 'lock',
            title: 'Gone after class',
            body: 'Records live only in the server’s memory and are deleted when the room closes or after 12 hours.',
          },
        ],
      },
    ],
  },
  {
    id: 'prepare',
    kicker: 'Teacher: getting ready',
    title: 'Create a room and choose the settings',
    lead: 'Creating a room from the home page gives you a 6-digit room code and a QR code. While students arrive in the lobby, choose the settings for your class.',
    blocks: [
      {
        kind: 'figure',
        figure: {
          shot: 'landing',
          caption:
            'The home page. Teachers start with “Create a room”, students with “Join a room”.',
          pins: [
            { key: 'create', label: 'Create a room (teacher)' },
            { key: 'join', label: 'Join a room (students)' },
            { key: 'demo', label: 'Try the demo: 30 simulated students, on your own' },
          ],
        },
      },
      {
        kind: 'figure',
        figure: {
          shot: 'lobby',
          caption:
            'The lobby. Students’ names appear as they join; the settings are on the right. You can change them at any time, even during class.',
          pins: [
            { key: 'qr', label: 'Show the QR code for students to scan' },
            { key: 'people', label: 'Students in the room (up to 50)' },
            { key: 'settings', label: 'Class settings: chat, timer, Check again and more' },
            { key: 'squad', label: 'Helper Squad on / off' },
            { key: 'start', label: 'Enter the first question, then “Start class”' },
          ],
        },
      },
      {
        kind: 'steps',
        items: [
          {
            title: 'Group chat',
            body: 'Groups can talk in writing while they teach. The teacher can read every group’s chat and delete anything inappropriate. Chats are cleared at the next question.',
          },
          {
            title: 'Teaching timer',
            body: 'Starts by itself when groups are formed. Students see the time left on their screens too.',
          },
          {
            title: 'Check again',
            body: 'Asks students once more after teaching. The summary shows how many understood better.',
          },
          {
            title: 'Teacher calls and Helper Squad',
            body: 'Groups that get stuck can call the teacher, or ask a classmate who has finished to come over (chapter 6).',
          },
          {
            title: 'Group size and new partners',
            body: 'Automatic (pairs and trios), or groups of 3 to 6. TeachLoop can also prefer partners students have not worked with yet.',
          },
          {
            title: 'Question list',
            body: 'Add the day’s questions in advance and step through them with “Next question”. You can paste several lines at once.',
          },
        ],
      },
      {
        kind: 'row',
        figures: [
          {
            shot: 'picker',
            caption: 'Sizes and times are chosen from an easy-to-tap panel.',
            pins: [{ key: 'auto', label: 'Automatic: pairs and small groups (recommended)' }],
          },
          {
            shot: 'qr',
            caption: 'The QR code can fill the projector screen.',
            pins: [{ key: 'full', label: 'Full screen' }],
          },
        ],
      },
    ],
  },
  {
    id: 'join',
    kicker: 'Students: joining',
    title: 'Join with the QR code or the room code',
    lead: 'Students scan the QR code with their camera, or enter the 6-digit code under “Join a room”. After entering their name, they wait in the lobby until the teacher starts.',
    blocks: [
      {
        kind: 'row',
        figures: [
          {
            shot: 'join',
            caption: 'Entering the room code. QR scanning starts here too.',
            pins: [
              { key: 'code', label: 'The 6-digit room code' },
              { key: 'scan', label: 'Scan QR code' },
            ],
          },
          {
            shot: 'name',
            caption: 'Enter a name (or a class number and name) to join.',
            pins: [{ key: 'name', label: 'Names up to 20 characters' }],
          },
          {
            shot: 'student-lobby',
            caption: 'The lobby. It moves on by itself when the teacher starts.',
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'tip',
        title: 'Closed it by accident? No problem',
        body: 'Opening the page again on the same device brings the student straight back into class. Lost connections reconnect automatically.',
      },
    ],
  },
  {
    id: 'answer',
    kicker: 'Choosing',
    title: 'One tap to say where you are',
    lead: 'When the teacher starts a question, students see three large buttons. The teacher’s chart moves the moment they choose.',
    blocks: [
      {
        kind: 'row',
        figures: [
          {
            shot: 'choose',
            caption: 'On a phone: large, easy buttons.',
            pins: [
              { key: 'ok', label: 'Got it! I can teach it' },
              { key: 'unsure', label: 'Mostly OK, want to check' },
              { key: 'help', label: 'Help me! Let’s think together' },
            ],
          },
          {
            shot: 'choose-wide',
            caption: 'On a PC or Chromebook, the three sit side by side.',
          },
        ],
      },
      {
        kind: 'figure',
        figure: {
          shot: 'answering',
          caption: 'The teacher’s screen. Counts and shares grow live as answers arrive.',
          pins: [
            { key: 'title', label: 'The current question' },
            { key: 'stats', label: 'How many answered, and how' },
            { key: 'match', label: 'When ready, “Start matching!”' },
          ],
        },
      },
      {
        kind: 'tip',
        tone: 'note',
        title: 'Students can change their answer',
        body: 'Until matching, students can choose again as often as they like. The teacher also sees who has not answered yet.',
      },
    ],
  },
  {
    id: 'teach',
    kicker: 'Teaching each other',
    title: 'Groups are formed: time to teach',
    lead: 'TeachLoop forms pairs where a student who got it teaches one who asked for help, groups that check together, and a class-wide group that thinks it through with the teacher. Every group gets a colour and letter mark.',
    blocks: [
      {
        kind: 'figure',
        figure: {
          shot: 'class',
          caption:
            'The teacher’s screen in class (32 students, 16 groups). Which groups are done, and who is calling, at a glance.',
          pins: [
            { key: 'bar', label: 'Groups done teaching, and Check again progress' },
            { key: 'called', label: 'A group calling the teacher (orange frame)' },
            { key: 'next', label: 'Calls in order: “Next”' },
            { key: 'squad', label: 'The Helper Squad: standby, helping, finding' },
            { key: 'timer', label: 'Teaching timer' },
          ],
        },
      },
      {
        kind: 'row',
        figures: [
          {
            shot: 'partner',
            caption: 'Finding a partner: the mark fills the screen so partners spot each other.',
          },
          {
            shot: 'match',
            caption: 'The group screen: role, partner’s name, time left.',
            pins: [
              { key: 'timer', label: 'Teaching time left' },
              { key: 'chat', label: 'Group chat' },
            ],
          },
          {
            shot: 'chat',
            caption: 'The chat. Quick-phrase buttons make it easy to start.',
            pins: [{ key: 'composer', label: 'Write anything and send' }],
          },
        ],
      },
      {
        kind: 'figure',
        figure: {
          shot: 'monitor',
          caption:
            'The teacher can open any group’s chat, write as the teacher, and delete inappropriate messages.',
          pins: [{ key: 'compose', label: 'Send a message as the teacher' }],
        },
      },
      {
        kind: 'row',
        figures: [
          {
            shot: 'checking',
            caption: '“We’re done!” takes everyone. While waiting for a partner, it can be undone.',
            pins: [{ key: 'undo', label: 'Undo while the group is still working' }],
          },
          {
            shot: 'card-half',
            caption:
              'The teacher sees progress such as “1/2”. When everyone has tapped, the group is done.',
          },
        ],
      },
    ],
  },
  {
    id: 'help',
    kicker: 'When a group is stuck',
    title: 'Teacher calls and the Helper Squad',
    lead: 'A stuck group has two kinds of help: calling the teacher, and the Helper Squad, where classmates who have finished go and help.',
    blocks: [
      {
        kind: 'row',
        figures: [
          {
            shot: 'calls',
            caption:
              'Calls line up in the order they came in. A group with a Helper Squad member already there gets a blue mark.',
            pins: [
              { key: 'toggle', label: 'Teacher calls on / off (also during class)' },
              { key: 'done', label: 'Tap once handled' },
            ],
          },
          {
            shot: 'match-wide',
            caption: 'A student’s screen (PC). Both buttons are one tap.',
            pins: [
              { key: 'call', label: 'Call the teacher' },
              { key: 'peer', label: 'Call a Peer Helper' },
            ],
          },
        ],
      },
      {
        kind: 'steps',
        items: [
          {
            title: 'Finished students join the Helper Squad',
            body: 'When a group is done teaching, its members are asked “Join the Helper Squad?”. Joining puts them on standby.',
          },
          {
            title: 'A group that is still working calls a Peer Helper',
            body: 'One student on standby gets a 15-second invitation. If they say no or do not answer, it moves on to the next.',
          },
          {
            title: '“I’ll go!” takes them to that group',
            body: 'They can write in that group’s chat; their messages carry a “Helper” badge.',
          },
          {
            title: '“Done helping” returns them to standby',
            body: 'When the group finishes, or thanks them, they go back on standby, ready for the next group.',
          },
        ],
      },
      {
        kind: 'row',
        figures: [
          {
            shot: 'invite',
            caption: 'Once teaching is done, students are invited to the Helper Squad.',
            pins: [{ key: 'invite', label: 'Join Helper Squad' }],
          },
          {
            shot: 'offer',
            caption: 'The invitation shows the group’s mark and the time left.',
            pins: [
              { key: 'go', label: 'I’ll go!' },
              { key: 'later', label: 'Not now (passes to the next)' },
            ],
          },
          {
            shot: 'visit',
            caption: 'Helping: talking with the group in its chat.',
            pins: [{ key: 'finish', label: 'Done helping' }],
          },
        ],
      },
      {
        kind: 'figure',
        figure: {
          shot: 'peer-wide',
          caption:
            'The group being helped sees who is coming, and works it out with them in the chat.',
          pins: [
            { key: 'coming', label: '“… is on the way!”' },
            { key: 'badge', label: 'The Helper badge on their messages' },
          ],
        },
      },
      {
        kind: 'figure',
        figure: {
          shot: 'squad-details',
          caption:
            'Open “Helper Squad” on the teacher’s screen to see who is helping which group, and who is on standby.',
        },
      },
      {
        kind: 'tip',
        tone: 'note',
        title: 'Helpers stay in their own group',
        body: 'A student who goes to help stays a member of their own group. Groups and head counts on the teacher’s screen never change. Each group gets at most one helper.',
      },
    ],
  },
  {
    id: 'wrap',
    kicker: 'Looking back',
    title: 'Check again, and the class summary',
    lead: 'Ask again after teaching, then move on to the next question. When you end the class, the day’s summary is ready.',
    blocks: [
      {
        kind: 'row',
        figures: [
          {
            shot: 'recheck',
            caption: 'Check again: after teaching, how is it now?',
          },
          {
            shot: 'ended',
            caption: 'The student’s last screen celebrates the groups they helped.',
            pins: [{ key: 'helped', label: 'How many groups they helped' }],
          },
        ],
      },
      {
        kind: 'figure',
        figure: {
          shot: 'summary',
          caption: 'Today’s class summary: understanding per question, and how teaching went.',
          pins: [
            { key: 'kpi', label: 'Students, questions and the “Got it” rate' },
            { key: 'csv', label: 'Download CSV (Excel, spreadsheets)' },
            { key: 'print', label: 'Print or save as PDF' },
          ],
        },
      },
      {
        kind: 'figure',
        figure: {
          shot: 'summary-names',
          caption:
            'Answers by student. Names start hidden so the summary is safe to project. Printouts and the CSV always include them.',
          pins: [{ key: 'toggle', label: 'Show / hide names' }],
        },
      },
    ],
  },
  {
    id: 'demo',
    kicker: 'Demo mode',
    title: '30 simulated students, on your own',
    lead: '“Try the demo” on the home page starts a class of 30 simulated students who join, answer, teach each other and help as the Helper Squad by themselves. Good for training sessions and introducing TeachLoop at school.',
    blocks: [
      {
        kind: 'figure',
        figure: {
          shot: 'demo',
          caption:
            'The teacher’s screen in the demo. Students talk about the question, and now and then call the teacher or a Peer Helper.',
          pins: [{ key: 'pill', label: 'The demo mark (end the demo here)' }],
        },
      },
      {
        kind: 'tip',
        tone: 'tip',
        title: 'Join as a student on your phone',
        body: 'Scan the QR code during the demo to join as a student yourself: chat with the simulated class, or go and help a group as a Helper Squad member.',
      },
    ],
  },
  {
    id: 'tips',
    kicker: 'In the classroom',
    title: 'Using it with confidence',
    lead: 'Projecting, devices and networks, and how data is handled.',
    blocks: [
      {
        kind: 'cards',
        items: [
          {
            glyph: 'eye',
            title: 'Hide names on the projector',
            body: 'The eye button on the teacher’s screen blurs student names for projecting. Names in the summary start hidden.',
          },
          {
            glyph: 'phoneQr',
            title: 'Full-screen QR',
            body: '“Show QR code” → “Full screen” makes it easy to scan from the back of the room.',
          },
          {
            glyph: 'lock',
            title: 'Close entry once everyone is in',
            body: '“Close entry” keeps strangers out. Students who already joined can still reconnect.',
          },
          {
            glyph: 'compass',
            title: 'Network',
            body: 'TeachLoop uses HTTPS and WebSocket (wss://). Make sure both work on the school network.',
          },
          {
            glyph: 'notebook',
            title: 'Keeping records',
            body: 'Records are deleted after class. To keep them, save the CSV or print / save a PDF from the summary.',
          },
          {
            glyph: 'hourglass',
            title: 'Maintenance window',
            body: 'Planned updates run as needed on Saturdays 22:00–24:00 JST (minor updates 23:00–24:00).',
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'note',
        title: 'Data and tracking',
        body: 'No accounts, no database, no ads, no third-party analytics and no tracking cookies. The browser keeps only display settings and what it needs to bring a student back to class.',
      },
    ],
  },
  {
    id: 'faq',
    kicker: 'FAQ',
    title: 'Questions and answers',
    blocks: [
      {
        kind: 'faq',
        items: [
          {
            q: 'Do I need an account?',
            a: 'No sign-up or sign-in is needed. Create a room from the home page and start.',
          },
          {
            q: 'How many students can join?',
            a: `Up to ${MAX_PARTICIPANTS} per room. When a room is full, students see a message saying so.`,
          },
          {
            q: 'Are students’ names and answers kept?',
            a: 'They live only in the server’s memory and are deleted when the room closes or after 12 hours without activity. A server restart deletes them too.',
          },
          {
            q: 'Can I change settings during class?',
            a: 'Chat, the timer, Check again, teacher calls, the Helper Squad and group size can all be switched at any time.',
          },
          {
            q: 'Can it be used in English?',
            a: 'The language switch at the top right sets Japanese or English per device, so teachers and students can each use their own.',
          },
        ],
      },
    ],
  },
];

export const guideCopyEn: GuideCopy = {
  documentTitle: 'TeachLoop Guide',
  brandSuffix: 'Guide',
  eyebrow: 'A visual guide for teachers and schools',
  title: { top: 'From a one-tap “Got it”', bottom: 'to a class that teaches itself.' },
  lead: 'From getting ready to teaching each other, the Helper Squad and the class summary: a walk through TeachLoop on real screens.',
  pdf: 'Download PDF',
  pdfShort: 'PDF',
  pdfHint: 'A4, print-ready',
  toc: 'Contents',
  tocAria: 'Guide contents',
  chapterNo: (n: number) => `Chapter ${n}`,
  shotsNote: 'Screens are shown in English, light theme.',
  figureNo: (n: number) => `Fig. ${n}`,
  pinsAria: (n: number) => `What the ${n} numbered marks show`,
  expandFigure: (n: number) => `Enlarge Fig. ${n}`,
  viewer: {
    hint: 'Pinch or double-tap to zoom',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit to screen',
    paneAria: 'Zoomed view. Drag to move, + and − to zoom, 0 to fit',
  },
  tipLabel: { tip: 'Tip', note: 'Good to know' },
  backToTop: 'Back to top',
  forDevelopers: 'For developers',
  footer: 'TeachLoop Guide',
  printCover: 'A guide for teachers and schools',
  printToc: 'In this guide',
  chapters: chaptersEn,
};
