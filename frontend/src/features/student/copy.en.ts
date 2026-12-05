import { ordinalSuffix } from '@/lib/commonCopy';
import type { Choice, Role } from '@/types/protocol';
import type { ChoiceCopy, RecheckCopy, StudentCopy } from './copy';

/** English student copy: short, friendly, readable for children. Same shape as `copy.ts`. */
const ROLE_DONE_EN: Record<Role, string> = {
  teach: 'taught',
  learn: 'learned from',
  share: 'checked with',
};

export const studentCopyEn: StudentCopy = {
  login: {
    glyph: 'wave',
    title: 'Join the class',
    sub: 'Enter your name (or your class number and name)',
    placeholder: 'e.g. 12 Hana Sato',
    submit: 'Join',
    emptyName: 'Please enter your name.',
    renameSubmit: 'Use this name',
    renameCancel: 'Back',
  },
  topBar: {
    question: 'Question',
    nameSuffix: '',
    waitingBadge: 'Waiting',
  },
  lobby: {
    title: 'You’re in the waiting room',
    sub: ['Hang on here for a moment', 'until your teacher starts the class.'],
    counterBefore: '',
    counterAfter: ' in the room now',
    rename: 'Change my name',
  },
  choose: {
    sub: ['Try the question, then pick', 'the one that fits you best right now'],
    cancelRechoose: 'Keep my answer',
  },
  wait: {
    sub: ['Answer sent!', 'Wait until everyone has answered.'],
    progressLabel: 'Class answers so far',
    progress: (answered: number, total: number) => `Answered: ${answered} / ${total}`,
    myChoicePrefix: 'Your answer: ',
    rechoose: 'Change my answer',
    note: 'Your partner will show up as soon as your teacher matches',
  },
  match: {
    heading: (title: string) => `${title} — your group`,
    group: 'Group',
    classWide: 'Whole class',
    headlineAllHelp: 'Let’s go over it together with the teacher!',
    headlineTeach: 'Help your partner!',
    headlineLearn: 'Ask your partner!',
    headlineShare: 'Compare how you solved it!',
    nameSuffix: '',
    noPartners: 'Talk to your teacher',
    done: 'We’re done!',
    doneMessage: 'Your teacher knows you’re done!',
    doneSub: 'Wait for the next question',
    check: {
      progress: (checked: number, total: number) => `${checked} of ${total} checked off`,
      progressShort: (checked: number, total: number) => `${checked} of ${total}`,
      waiting: 'You checked off!',
      waitingSub: (left: number) =>
        left === 1
          ? 'Once 1 more taps it, your whole group is done!'
          : `Once ${left} more tap it, your whole group is done!`,
      undo: 'Undo my check-off',
      partnerChecked: 'Checked off',
      partnerPending: 'Not yet',
      classProgress: (checked: number, total: number) => `Whole class: ${checked} of ${total} done`,
    },
    findOpen: 'Find my group',
    findOpenSub: 'Show your mark full screen and find each other',
    partnerRole: {
      teachMine: 'Teaching with you',
      teach: 'Teaches you',
      learnMine: 'Learning with you',
      learn: 'You teach them',
      share: 'Checking together',
    },
  },
  call: {
    button: 'Call the teacher',
    buttonSub: 'Stuck? Ask your teacher to come over',
    calling: 'Calling the teacher',
    callingSub: 'Keep thinking together until your teacher comes',
    orderSuffix: (n: number) => ordinalSuffix(n),
    orderAria: (n: number) => `Teacher’s visit order: #${n}`,
    next: 'Your teacher is coming to you next',
    waiting: (ahead: number) =>
      ahead === 1 ? '1 group is ahead of you' : `${ahead} groups are ahead of you`,
    cancel: 'Cancel',
    cancelAria: 'Cancel the call to the teacher',
  },
  peer: {
    button: 'Call a Peer Helper',
    buttonSub: (n: number) =>
      n === 0
        ? 'No helpers free right now, but you can still ask'
        : n === 1
          ? '1 helper is free right now'
          : `${n} helpers are free right now`,
    searching: 'Asking a Peer Helper',
    searchingSub: 'Waiting for an answer — just a moment',
    waiting: 'No Peer Helpers are free right now',
    waitingSub: 'We’ll ask the next helper who frees up',
    waitingTeacher: 'Stuck? You can also call the teacher',
    coming: (name: string) => `${name} is coming to help!`,
    comingSub: 'Wave so they can find you',
    cancel: 'Cancel',
    cancelAria: 'Cancel the request for a Peer Helper',
    thanks: 'Thanks',
    thanksAria: 'Finish the help (thank you)',
  },
  squad: {
    inviteTitle: 'Join the Helper Squad?',
    inviteSub: 'Help a group that is still working it out',
    join: 'Join Helper Squad',
    missed: 'The last request timed out. Want to join again?',
    standbyTitle: 'On Helper Squad standby',
    standbySub: 'We’ll let you know here when a group needs you',
    leave: 'Leave',
    leaveAria: 'Leave the Helper Squad',
    helpedSoFar: (n: number) =>
      n === 1 ? 'You’ve helped 1 group so far' : `You’ve helped ${n} groups so far`,
    offerEyebrow: 'A group needs your help!',
    offerBody: 'This group is waiting for you',
    accept: 'I’ll go!',
    decline: 'Not now',
    secondsLeft: (s: number) => `${s}s left`,
    secondsAria: (s: number) => `${s} seconds left to answer`,
    visitEyebrow: 'Helping',
    visitTitle: (groupNo: number) => `Helping Group ${groupNo}`,
    visitTip: 'Give hints rather than answers',
    visitMembers: 'In this group',
    finish: 'Done helping',
    finishSub: 'Tap when you’re done. Then wait for the next request',
    chatLabel: (groupNo: number) => `Group ${groupNo} · Helper`,
  },
  recheck: {
    title: 'How is it now, after teaching?',
    sub: 'Pick the one that fits you best right now',
    thanks: 'Thanks! Your teacher can see it',
    yours: 'Your answer: ',
    change: 'Change my answer',
    cancelChange: 'Keep my answer',
    groupLabel: 'Understanding after teaching',
    finalEyebrow: 'Last question',
    finalSub: (title: string) => `“${title}”`,
  },
  find: {
    title: (label: string) => `Your mark: ${label}`,
    body: 'Hold up your screens and find the same color and letter!',
    partnersLabel: 'Your group',
    close: 'Found them!',
  },
  timer: {
    remaining: 'Left',
    timeUp: 'Time’s up!',
    timeUpSub: 'Wait for your teacher’s signal',
    aria: (clock: string) => `Peer teaching time left ${clock}`,
  },
  record: {
    title: 'Today’s recap',
    empty: 'You haven’t answered any questions today yet.',
    line: (groupNo: number, names: string[], role: Role) =>
      `Group ${groupNo} · ${ROLE_DONE_EN[role]} ${names.join(', ')}`,
    classWide: 'went over it with the teacher',
    alone: 'No partner',
    after: 'After teaching',
    save: 'Save as image',
    saveSub: 'Save it to your photos to look back on later',
    saving: 'Making your image…',
    saved: 'Recap saved',
    failed: 'Couldn’t save it. Please try again.',
    imageTitle: 'Today’s recap',
    imageFooter: 'Great work today!',
  },
  noMatch: {
    glyph: 'hourglass',
    title: 'Groups announced',
    sub: [
      'You didn’t answer this question, so you have no group this time.',
      'Join in from the next one!',
    ],
  },
  ended: {
    glyph: 'party',
    title: 'That’s it for today!',
    sub: ['Great job today!', 'You worked hard.'],
    note: 'When your teacher starts a new class, you’ll go back to the waiting room automatically.',
    rename: 'Rejoin with a new name',
    helped: (n: number) => (n === 1 ? 'Helped 1 group' : `Helped ${n} groups`),
    helpedSub: (_n: number) => 'You helped your classmates today. Thank you!',
  },
  terminal: {
    closedTitle: 'This room has ended',
    closedBody: 'Your teacher closed the room. Thanks for joining!',
    removedTitle: 'You left the room',
    removedBody:
      'Your teacher removed you from this room’s list. To join again, use the button below.',
    notFoundTitle: 'Room not found',
    notFoundBody:
      'The room code may be wrong, or the room has ended (the server may also have restarted). Check the code with your teacher.',
    rejectedTitle: 'Couldn’t join',
    rejoin: 'Join again',
    otherRoom: 'Join another room',
    home: 'Back to home',
  },
  renamed: 'Name changed',
  misc: {
    room: (code: string) => `Room ${code}`,
    loading: 'Loading…',
    choices: 'Your understanding',
    who: (name: string) => name,
    imageName: (date: string, code: string) => `TeachLoop_recap_${date}_${code}.png`,
  },
  sound: {
    on: 'Sounds: on (tap to turn off)',
    off: 'Sounds: off (tap to turn on)',
    offByTeacher: 'Your teacher turned sounds off',
  },
};

export const choiceCopyEn: Record<Choice, ChoiceCopy> = {
  ok: { label: 'Got it!', sub: 'I can teach it', selected: 'Got it! (can teach)' },
  unsure: {
    label: 'Mostly OK',
    sub: 'Solved it, want to check',
    selected: 'Mostly OK (want to check)',
  },
  help: { label: 'Help me!', sub: 'Let’s think together', selected: 'Help me!' },
};

export const recheckCopyEn: RecheckCopy = {
  ok: { label: 'Got it!', sub: 'I can solve it myself now' },
  unsure: { label: 'Mostly OK', sub: 'I want a bit more practice' },
  help: { label: 'Still hard', sub: 'Please explain once more' },
};
