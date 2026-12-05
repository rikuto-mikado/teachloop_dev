import type { Status } from '@/types/protocol';
import type { HostCopy } from './copy';
import { ordinalSuffix } from '@/lib/commonCopy';

/** English host copy. Same shape as the Japanese original in `copy.ts`. */
export const statusShortEn: Record<Status, string> = {
  WAITING: 'Waiting',
  ANSWERING: 'Answering',
  MATCHED: 'Teaching',
  ENDED: 'Ended',
};

export const statusLabelEn: Record<Status, string> = {
  WAITING: 'Waiting (open to join)',
  ANSWERING: 'Collecting answers',
  MATCHED: 'Peer teaching',
  ENDED: 'Class ended',
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const students = (n: number) => plural(n, 'student');

export const hostCopyEn: HostCopy = {
  headerTitle: (status: Status, title: string) =>
    `${status === 'WAITING' ? 'Before class' : title} (teacher)`,
  roomCodeLabel: 'Room code',
  privacyOff: 'Hide student names (for projecting)',
  privacyOn: 'Show student names',
  showQr: 'Show QR code',
  copyInvite: 'Copy invite link',
  copied: 'Student link copied!',
  copyFailed: 'Could not copy. Press and hold (or right-click) the link to copy it.',
  lock: 'Close entry',
  unlock: 'Reopen entry',
  lockedBadge: 'Entry closed',
  classMenu: {
    end: 'End class',
    reset: 'Reset to the waiting room',
  },
  lockedToast: 'Entry closed. Students who already joined can still reconnect.',
  unlockedToast: 'Entry reopened.',
  participants: (count: number, max: number) => `${count} / ${max}`,
  participantsShort: (count: number) => `${count}`,
  connection: { open: 'Connected', reconnecting: 'Reconnecting…', connecting: 'Connecting…' },
  menu: 'More actions',

  control: {
    titleLabelFirst: 'First question',
    titleLabelNext: (round: number) => `Next question (Q${round + 1})`,
    required: 'Required',
    placeholder: 'e.g. Graph a linear function',
    titleRequired: 'Enter a question title. Students will see it on their screens.',
    quickFill: (n: number) => `Use “Q${n}”`,
    quickFillHint: 'A number alone is fine',
    preview: (title: string) => `Students will see “${title}”.`,
    ctaBlocked: 'Enter a question title first',
    start: 'Start class (question 1)',
    match: 'Start matching!',
    next: 'Next question',
    rematch: 'Reshuffle',
    reset: 'Reset to the waiting room',
    end: 'End class',
    hintWaiting: (n: number) => `${plural(n, 'student has', 'students have')} joined.`,
    hintAnsweringEmpty: 'Matching becomes available once answers come in.',
    hintAnswering: (answered: number, joined: number) =>
      `${answered} / ${joined} answered. Match when everyone is in.`,
    hintMatched: 'When peer teaching is done, move on to the next question.',
    hintEnded: 'Reset when you start your next class.',
  },

  classBar: {
    answered: 'Answered',
    done: 'Done teaching',
    groupsUnit: 'groups',
    peopleUnit: '',
    answeredAria: (answered: number, joined: number) => `Answered ${answered} of ${joined}`,
    doneAria: (done: number, total: number) => `${done} of ${total} groups done teaching`,
    recheck: (answered: number, asked: number) => `Check again ${answered} / ${asked}`,
    next: 'Next question',
    nextPreview: (title: string) => `Next: ${title}`,
    readyAll: 'Every group has finished. Move on to the next question.',
    readyMost: (done: number, total: number) =>
      `${done} of ${total} groups have finished. Time to move on soon.`,
    readyTime: "Time's up. You can move on to the next question.",
    nextTitle: (n: number) => `Next question (Q${n})`,
    nextDescription: "Starting it switches every student's screen to the new question at once.",
    startNext: (n: number) => `Start Q${n}`,
    or: 'or',
    endInstead: 'End class here and see the summary',
    answers: 'Answers',
    answersAria: 'Open the answer breakdown',
    timerAria: (clock: string) => `Teaching timer: ${clock} left (open controls)`,
    timerIdleAria: 'Teaching timer (start)',
    timerUp: "Time's up",
    timer: 'Timer',
    doneShort: 'Done',
    callsShort: 'Calls',
    callsOff: 'Off',
    callsOffAria: 'Calling the teacher is off (go to the list)',
    callsAria: (n: number) => (n === 0 ? 'No calls' : `${n} calls (go to the list)`),
    question: (n: number) => `Q${n}`,
  },

  confirm: {
    startEmpty: {
      title: 'No one has joined yet. Start the class anyway?',
      confirmLabel: 'Start',
    },
    matchUnanswered: (n: number) => ({
      title: `${plural(n, 'student hasn’t', 'students haven’t')} answered yet. Start matching?`,
      description: '(Students without an answer won’t be put in a group.)',
      confirmLabel: 'Match',
    }),
    rematch: {
      title: 'Reshuffle the pairs and groups? (Finished groups will be reset too.)',
      confirmLabel: 'Reshuffle',
    },
    rematchWithRecheck: {
      title: 'Reshuffle the pairs and groups? (Finished groups will be reset too.)',
      description: 'Check-again answers will be reset as well.',
      confirmLabel: 'Reshuffle',
    },
    end: {
      title: 'End today’s class?',
      description: 'The current question’s results are added to today’s summary.',
      confirmLabel: 'End class',
    },
    reset: {
      title: 'Reset to the waiting room (start over)?',
      description:
        'Answers, groups and today’s summary will be cleared. Connected students return to the waiting room; students who are not connected are removed from the list.',
      confirmLabel: 'Reset',
    },
    remove: (name: string) => ({
      title: `Remove ${name} from the room?`,
      description:
        'Their screen switches to a “removed” notice and a seat opens up. Unless entry is closed, they can join again.',
      confirmLabel: 'Remove',
    }),
    close: {
      title: 'Close this room?',
      description:
        'Everyone’s screen switches to an end notice and all records of this room are deleted. This can’t be undone.',
      confirmLabel: 'Close room',
    },
  },

  lobby: {
    title: 'Waiting room',
    countSuffix: 'joined',
    countOf: (max: number) => `/ ${max} joined`,
    joinAt: (host: string) => `${host}/join`,
    empty: 'No one has joined yet',
    hint: 'Have students join with the link or QR code, then press “Start class”.',
    howToJoin: 'How to join',
    joinVia: (host: string) => `Open ${host}/join and enter the code (or just scan the QR)`,
    emptyShort: 'No one has joined yet. Show the QR code so students can join.',
    manage: 'Manage',
    howToJoinSteps: (host: string) => [
      `Open ${host}/join`,
      'Enter the room code (or just scan the QR code)',
    ],
    offline: 'Disconnected',
  },

  stats: {
    answered: 'Answered: ',
    joined: ' / joined ',
    peopleSuffix: '',
    segOk: 'Got it',
    segUnsure: 'Mostly',
    segHelp: 'Help',
    segNone: (n: number) => `No answer ${n}`,
    boxOk: (n: number) => `Got it (can teach): ${n}`,
    boxUnsure: (n: number) => `Mostly OK, want to check: ${n}`,
    boxHelp: (n: number) => `Need help: ${n}`,
    boxNone: (n: number) => `Thinking / no answer: ${n}`,
    none: 'None',
    noneShort: 'No answer yet',
  },

  groups: {
    title: 'Pairs & groups',
    progress: (done: number, total: number) => `Finished: ${done} / ${total} groups`,
    group: (n: number) => `Group ${n}`,
    allHelp: 'Whole class with the teacher',
    done: 'Done',
    checked: (checked: number, total: number) => `${checked}/${total}`,
    checkedAria: (checked: number, total: number) => `${checked} of ${total} checked off`,
    memberChecked: 'Checked off',
    roles: { teach: 'Teach', learn: 'Learn', share: 'Check' },
    count: (groups: number, people: number) => `${groups} groups · ${people} students`,
    groupWord: 'Group',
    chatAria: (label: string, n: number) =>
      n > 0 ? `Open ${label} chat (${n} messages)` : `Open ${label} chat`,
    details: (label: string) => `Show the members of ${label}`,
  },

  summary: {
    title: 'Today’s class summary',
    joined: 'Students',
    rounds: 'Questions',
    okRate: 'Avg. “Got it” rate',
    columns: ['Question', 'Answers', 'Got it', 'Mostly', 'Help', 'Groups done'],
    answeredSuffix: '',
    empty: 'No answers were recorded',
    studentsTitle: 'Answers by student',
    studentsNote: 'How each student rated their understanding per question (– = no answer).',
    studentColumn: 'Name',
    showNames: 'Show names',
    showNamesHint: 'Show student names (printouts and the CSV always include them)',
    namesHiddenByPrivacy: 'Names hidden while projector mode is on',
    nameHidden: 'Name (hidden)',
    choiceLabel: { ok: 'Got it', unsure: 'Mostly', help: 'Help' },
    noAnswer: '–',
    download: 'Download CSV',
    downloadHint: 'Opens in Excel or Google Sheets',
    print: 'Print / save as PDF',
    downloaded: 'Summary downloaded',
    printTitle: (date: string) => `TeachLoop class summary (${date})`,
    recheckKpi: 'Understood better',
    recheckKpiValue: (improved: number, could: number) => `${improved} / ${could}`,
    recheckNote:
      '“Understood better” counts students who first chose something other than “Got it” and rated themselves higher in the check-again after peer teaching.',
    recheckColumn: 'After teaching',
    recheckCellAria: (improved: number, could: number, answered: number) =>
      `${students(answered)} answered the check-again; of the ${could} who did not first choose “Got it”, ${improved} improved`,
    recheckCellSub: (answered: number) => `${answered} checked`,
    recheckArrowNote: 'The arrow points to the check-again answer given after peer teaching.',
    recheckLabel: { ok: 'Got it', unsure: 'Mostly', help: 'Not yet' },
    openRecheck: (title: string, answered: number, asked: number) =>
      `Check-again for the last question “${title}” is still open: ${answered} / ${asked}`,
    openRecheckSub:
      'Students can still answer on their screens after class. The summary updates automatically.',
  },

  plan: {
    title: 'Question list',
    description:
      'Add your questions ahead of time and the next one is filled in automatically. You can add or reorder them during class, too.',
    open: 'Question list',
    edit: 'Edit',
    fill: 'Add questions',
    more: (n: number) => `+${n} more`,
    countBadge: (left: number, total: number) =>
      total === 0 ? 'Not set' : left === 0 ? `${total} · all asked` : `${left} / ${total} left`,
    emptySettings: 'No questions yet. You can add them all before class.',
    addPlaceholder: 'Type a question and press Enter',
    pasteHint: 'Paste several lines to add one question per line',
    add: 'Add',
    itemLabel: (n: number) => `${n}`,
    used: (round: number) => `Asked as Q${round}`,
    moveUp: 'Move up',
    moveDown: 'Move down',
    remove: 'Delete',
    save: (n: number) => (n === 0 ? 'Save an empty list' : `Save ${plural(n, 'question')}`),
    cancel: 'Cancel',
    saved: 'Question list saved',
    full: (max: number) => `The list holds up to ${max} questions`,
    added: (n: number) => `Added ${plural(n, 'question')}`,
    addedCapped: (n: number, max: number) =>
      `Added ${plural(n, 'question')}. The list holds up to ${max}, so the rest were left out.`,
    discardConfirm: {
      title: 'Close without saving?',
      description: 'Your changes to the question list will be lost.',
      confirmLabel: 'Close without saving',
    },
    empty: 'Type a question and press Enter to add it',
    suggestionLabel: 'From your list:',
    linked: 'From the question list',
  },

  timer: {
    label: 'Teaching timer',
    description:
      'A countdown starts automatically when you match, and the time left shows on your screen and the students’. You can also start it by hand during class.',
    duration: 'Length',
    presets: [60, 120, 180, 300, 600],
    start: (d: string) => `Start a ${d} timer`,
    startShort: 'Start',
    extend: '+1 min',
    stop: 'Stop',
    remaining: 'Left',
    timeUp: 'Time’s up',
    autoNext: 'Start automatically on every match',
    settingsSaved: 'Timer settings updated',
    stopped: 'Timer stopped',
    ariaRemaining: (clock: string) => `Time left ${clock}`,
  },

  groupOptions: {
    title: 'Group settings',
    summary: (size: string, chat: boolean) => `${size} · chat ${chat ? 'on' : 'off'}`,
    sizeNote: 'Applies when you reshuffle',
    avoidNote: 'Applies when you reshuffle',
    chatNote: 'Group members can message each other',
    squadNote: 'Students who are done can go help groups still working',
  },

  groupSize: {
    label: 'Group size',
    description:
      'Auto keeps the usual pairs and small groups of 2–3. Pick a size to split evenly, with someone who can teach in every group.',
    options: [
      { value: null, label: 'Auto', title: 'Pairs and small groups of 2–3 (recommended)' },
      { value: 3, label: '3' },
      { value: 4, label: '4' },
      { value: 5, label: '5' },
      { value: 6, label: '6' },
    ],
    short: (size: number | null) => (size === null ? 'Auto' : `${size} per group`),
    applyOnRematch: 'Group size changed. It applies when you reshuffle.',
  },

  settings: {
    title: 'Class settings',
    more: 'More info',
    chatOn: 'Groups can chat while teaching',
    chatOff: 'Off',
    timerOn: (d: string) => `Starts on match · ${d}`,
    timerOnShort: 'Starts on match',
    timerOff: 'Start by hand (not automatic)',
    sizeAuto: 'Pairs and small groups of 2–3',
    sizeFixed: (n: number) => `Groups of ${n}`,
    recheckOn: 'Ask again after peer teaching',
    recheckOff: 'Off',
    avoidRepeatOn: 'Avoid past partners when possible',
    avoidRepeatOff: 'Off (random every time)',
    soundOn: 'Play on students’ phones',
    soundOff: 'Off',
    helpCallOn: 'Students can call you with a button',
    helpCallOff: 'Off (students raise their hands)',
    squadOn: 'Finished students help groups still working',
    squadOff: 'Off',
    planNext: (title: string) => `Next: ${title}`,
    planEmpty: 'Add your questions before class',
    planDone: 'All asked',
  },

  recheck: {
    label: 'Check again',
    description:
      'Groups that press “Done teaching” are asked once more: “How is it now?” You’ll see how each learner’s understanding changed on the group cards and in the summary. Leave it off if it doesn’t suit your lesson.',
    on: 'Check again turned on',
    off: 'Check again turned off',
    progress: (answered: number, asked: number) => `Check again: ${answered} / ${asked}`,
    progressAria: (answered: number, asked: number) =>
      `${answered} of ${asked} students who finished teaching answered the check-again`,
    member: (label: string) => `Check again: ${label}`,
    pending: 'Not answered yet',
    labels: { ok: 'Got it!', unsure: 'Mostly OK', help: 'Still hard' },
  },

  avoidRepeat: {
    label: 'Avoid repeat pairs',
    short: 'Avoid repeat pairs',
    description:
      'Tries to pair students with people they haven’t worked with yet this class. Who teaches and the group size stay the same. With few students, repeats can still happen.',
    on: '“Avoid repeat pairs” turned on',
    off: '“Avoid repeat pairs” turned off',
    applyOnRematch: '“Avoid repeat pairs” changed. It applies when you reshuffle.',
  },

  helpCall: {
    label: 'Call the teacher',
    description:
      'During peer teaching, students can tap “Call the teacher”. Calls line up in the order they came. Turn it off and the button disappears from students’ screens. You can switch it any time in class, right in the calls list.',
    on: 'Calling the teacher is on',
    off: 'Calling the teacher is off',
    switchAria: 'Let students call the teacher',
    offConfirm: (n: number) => ({
      title: 'Turn off calling the teacher?',
      description:
        n === 1 ? 'The 1 open call will be closed.' : `The ${n} open calls will be closed.`,
      confirmLabel: 'Turn off',
    }),
  },

  squad: {
    label: 'Helper Squad',
    description:
      'Students whose group is done can join the Helper Squad and go help groups still working. When a group taps “Call a Peer Helper”, one helper on standby is asked. If they say no, or don’t answer within 15 seconds, the next helper is asked. One helper per group at a time. Helpers stay members of their own group.',
    on: 'Helper Squad is on',
    off: 'Helper Squad is off',
    offConfirm: (n: number) => ({
      title: 'Turn off the Helper Squad?',
      description:
        n === 1
          ? 'The 1 open request or visit will end.'
          : `All ${n} open requests and visits will end.`,
      confirmLabel: 'Turn off',
    }),
    title: 'Helper Squad',
    standby: 'Standby',
    helping: 'Helping',
    searching: 'Finding',
    countUnit: '',
    summaryAria: (standby: number, helping: number, searching: number) =>
      `Helper Squad: ${standby} on standby, ${helping} helping, ${searching} finding a helper (details)`,
    detailsTitle: 'Helper Squad',
    detailsHint: 'Helpers stay members of their own group',
    assignments: 'Helping now',
    requests: 'Groups waiting for a helper',
    standbyList: 'On standby',
    noneYet: 'Nobody yet',
    idle: 'Students from finished groups show up here',
    status: { searching: 'Asking', waiting: 'Waiting', helping: 'Helping' },
    badgeAria: (label: string, status: string) => `${label}: Helper Squad ${status} (details)`,
    badgeHelperAfter: ' is helping',
    badgeSearching: 'Asking a helper on standby',
    badgeWaiting: 'The next helper who frees up will be asked',
    since: (ms: number) => (ms < 60_000 ? 'since just now' : `for ${Math.floor(ms / 60_000)} min`),
    asked: (ms: number) => (ms < 60_000 ? 'just now' : `${Math.floor(ms / 60_000)} min ago`),
    memberStandby: 'Helper Squad · standby',
    memberOffered: 'Helper Squad · being asked',
    memberHelping: (n: number) => `Helping Group ${n}`,
    callAssisted: 'Helper there',
    callAssistedAria: (name: string) => `${name} (Helper Squad) is with them`,
  },

  helpCalls: {
    title: 'Calling the teacher',
    offTitle: 'Calls are off',
    offSub: 'Turn them on and students’ calls arrive here',
    offShort: 'Off · turn on to receive calls',
    count: (n: number) => (n === 1 ? '1 group' : `${n} groups · in call order`),
    resolve: 'Handled',
    resolveAria: (label: string) => `Mark ${label}’s call as handled`,
    jump: (label: string) => `Show ${label}’s card`,
    badge: 'Calling the teacher',
    nextTag: 'Next',
    queueTitle: 'Teacher calls',
    orderHint: 'Visit them in the order they called',
    idleHint: 'Calls line up here in order',
    countUnit: '',
    countAria: (n: number) => plural(n, 'call'),
    empty: 'No calls',
    emptySub: 'When students press “Call the teacher”, they line up here in order.',
    order: (n: number) => `#${n}`,
    moreTitle: 'Up next',
    moreAria: (n: number) =>
      n === 1
        ? '1 more group is waiting (open the list)'
        : `${n} more groups are waiting (open the list)`,
    nextUp: 'Up next',
    queueAria: (labels: string[]) =>
      `More groups waiting, in calling order: ${labels.join(', ')} (open the list)`,
    moreRow: (n: number) => (n === 1 ? '1 more group' : `${n} more groups`),
    moreRowSub: 'See them in order',
    cardBadge: 'Calling',
    waited: (ms: number) => (ms < 60_000 ? 'Just now' : `Waiting ${Math.floor(ms / 60_000)} min`),
    documentTitle: '[Calling] ',
  },

  sound: {
    label: 'Student sounds',
    description:
      'Short sound effects play on students’ phones, e.g. when groups are matched or time is up. Students can also mute them on their own device.',
    on: 'Student sounds turned on',
    off: 'Student sounds turned off',
    deviceOn: 'Sounds on this device: on',
    deviceOff: 'Sounds on this device: off',
  },

  marks: {
    hint: 'Students see the same color and letter, big, on their screens',
  },

  demo: {
    banner: 'Demo mode',
    bannerShort: '30 simulated students act on their own.',
    pill: 'Demo',
    fixed: 'Demo question',
    fixedNote: 'Questions are fixed in the demo. Just keep going.',
    finish: 'End class and see the summary',
    /** Phone dock: room for two buttons side by side. */
    finishShort: 'End class',
    lastHint: 'That was the last demo question. End the class to see the summary.',
    planLocked: 'Can’t be changed in the demo',
    bannerBody:
      '30 simulated students join, answer, teach each other and help as the Helper Squad automatically. Scan the QR code with your phone to join as a student yourself.',
    end: 'End demo',
    endConfirm: {
      title: 'End the demo?',
      description: 'The demo room closes and you go back to the home page.',
      confirmLabel: 'End demo',
    },
  },

  participantsModal: {
    title: 'Participants',
    description: (count: number, max: number) =>
      `${count} / ${max} joined. To free up a seat, you can remove a student.`,
    online: 'Online',
    offline: 'Offline',
    remove: 'Remove',
    empty: 'No one has joined yet',
    removed: (name: string) => `${name} was removed`,
  },

  chat: {
    settingsTitle: 'Class settings',
    label: 'Group chat',
    description:
      'Members of a pair or group can message each other while peer teaching. You can read every chat and delete messages.',
    shortLabel: 'Chat',
    on: 'Group chat turned on',
    off: 'Group chat turned off',
    openGroup: (n: number) => (n > 0 ? `Chat (${n})` : 'Chat'),
    monitorTitle: (label: string) => `${label} chat`,
    monitorDescription: 'Follow what students are saying. You can delete inappropriate messages.',
    offNotice: 'Chat is off. Students can’t send messages.',
    prevGroup: 'Previous group',
    nextGroup: 'Next group',
    deleteConfirm: (text: string) => ({
      title: 'Delete this message?',
      description: `“${text}”\nStudents will see “The teacher deleted this message”.`,
      confirmLabel: 'Delete',
    }),
  },

  qr: {
    title: 'Scan with your camera to join!',
    projection: 'Full screen',
    exitProjection: 'Exit full screen',
    copy: 'Copy link',
    close: 'Close',
  },

  misc: {
    closeRoom: 'Close room',
    joinAsStudent: 'Join as a student',
    participantsAria: (count: number, max: number) => `Show participants: ${count} (max ${max})`,
    segmentsAria: (parts: { key: string; count: number }[]) =>
      parts.map((p) => `${p.key}: ${p.count}`).join(', '),
    peopleUnit: '',
    noAnswerAria: 'No answer',
    members: 'Members',
    joinedStudents: 'Students in the room',
    planItemAria: (n: number) => `Question ${n}`,
    questionN: (n: number) => `Q${n}`,
    orderSuffix: (n: number) => ordinalSuffix(n),
    csvName: (date: string, code: string) => `TeachLoop_summary_${date}_${code}.csv`,
  },

  csv: {
    title: 'TeachLoop class summary',
    date: 'Date',
    roomCode: 'Room code',
    joined: 'Students',
    rounds: 'Questions',
    columns: ['Question', 'Answers', 'Got it', 'Mostly OK', 'Help', 'Got it rate', 'Groups done'],
    recheckColumns: ['Check-again answers', 'Understood better (of those not “Got it”)'],
    name: 'Name',
    choice: { ok: 'Got it', unsure: 'Mostly OK', help: 'Help' },
  },

  terminal: {
    notHostTitle: 'Can’t open the teacher screen for this room',
    notHostBody:
      'This device (browser) can’t control this room as the teacher. Open it on the device that created the room.',
    notFoundTitle: 'Room not found',
    notFoundBody: 'The server may have restarted. Please create a new room.',
    closedTitle: 'This room has ended',
    closedBody: 'This room was closed.',
    createNew: 'Create a new room',
    home: 'Back to home',
    closedToast: 'Room closed',
  },
};
