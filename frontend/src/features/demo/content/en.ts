import { L, S, T, type DemoContent, type QuestionPack } from './types';

/** Math p.42 problem 5 — (2) uses the answer x = 2 from (1): 3a − 2x = 5 → a = 3. */
const MATH: QuestionPack = {
  scripts: {
    teaching: [
      [
        L('I’m totally lost from part (2) of problem 5…'),
        T('You use your answer from part (1) first!'),
        L('Wait, we use (1)?'),
        T('Yep. Plug in x = 2 and it gets much simpler'),
        L('Plugged it in! I got 3a − 4 = 5', 1),
        T('Nice, now just solve for a'),
        L('a = 3?'),
        T('Correct! Check it in the original equation'),
        L('Oh it really works'),
        L('Thanks, I get it now!'),
      ],
      [
        L('For (2) I got a = 1/3. Is that right?'),
        T('So close! Show me your working'),
        L('From 3a − 4 = 5 I wrote 3a = 5 − 4'),
        T('That’s it! Moving −4 across makes it +4'),
        L('Oh right, the sign flips when you move it', 1),
        T('Exactly. So 3a = 9'),
        L('Oh, then a = 3!'),
        T('Correct! Sign slips happen a lot, so watch out'),
        L('I’ll circle the signs next time I move terms!'),
      ],
      [
        L('What does “substitute” actually mean?'),
        T('It means putting a number where x is'),
        T('In part (1) we got x = 2, right?'),
        L('Yeah, I got that far'),
        T('So swap every x in the equation for 2'),
        L('3a − 2×2 = 5… so 3a − 4 = 5!'),
        L('Multiplication comes first, right?', 1),
        T('Perfect! Now find a from there'),
        L('3a = 9, so a = 3!'),
        L('I finally get what substitute means, thanks!'),
      ],
      [
        L('I got a = 3 but I’m not confident…'),
        T('Let’s check it. Put it back into the original equation'),
        L('Which equation do I use?'),
        T('Put x = 2 and a = 3 into the one in the problem'),
        L('3×3 − 2×2 = 5… 9 − 4 = 5!'),
        T('It comes out to 5, so you know it’s right'),
        L('So I can check like this in tests too', 1),
        L('That feels so much better! Thanks'),
      ],
    ],
    checking: [
      [
        S('What did you get for problem 5 (2)?'),
        S('I got a = 3', 1),
        S('Same! Did you plug in the answer from (1)?'),
        S('Yeah, it made the math way easier', 1),
        S('I checked it too and it works'),
        S('Then (3) probably works the same way', 1),
      ],
      [
        S('For (2), did you get a = 3?'),
        S('Huh, I got a = 1/3', 1),
        S('What does your working look like?'),
        S('I think I wrote 3a = 5 − 4', 1),
        S('Moving −4 across makes it +4. So 3a = 9'),
        S('Oh, I flipped the sign wrong! Thanks', 1),
      ],
      [
        S('How did you solve (2)?'),
        S('I plugged in x = 2 first, then worked it out', 1),
        S('I tidied up the equation first. Got a = 3'),
        S('Same answer! Different ways still work', 1),
        S('Plugging in first might mean fewer mistakes'),
        S('True. I’ll try it that way on the next one', 1),
      ],
    ],
    stuckTeaching: [
      {
        before: [
          L('Where do I even start on (2)?'),
          T('Hmm, I’m not sure about (2) either…'),
          L('I’m stuck there too', 1),
          L('Is it connected to part (1)?'),
          T('No idea… shall we call the teacher?'),
        ],
        afterTeacher: [
          T('Thanks so much, teacher!'),
          T('So we plug in x = 2 from part (1)'),
          L('I got 3a − 4 = 5! So a = 3'),
          L('Glad we asked. I get it now!'),
        ],
        afterSelf: [
          T('The teacher looks busy. Let’s try again ourselves'),
          L('Part (1) gave x = 2. Can we use that?'),
          T('That’s it! Then 3a − 4 = 5, so a = 3'),
          L('We solved it ourselves! Thanks'),
        ],
      },
      {
        before: [
          L('We can’t agree if it’s a = 3 or a = 1/3'),
          T('It depends on whether the sign flips when moving terms'),
          L('The textbook example didn’t help me', 1),
          T('Let’s check with the teacher'),
        ],
        afterTeacher: [
          T('Thank you! So the sign flips when you move a term'),
          L('Then 3a = 9 and a = 3'),
          T('That clears it up!'),
          L('Oh, I see now! Thanks'),
        ],
        afterSelf: [
          T('The teacher’s still busy. Let’s compare with the example again'),
          L('The − turns into + in the example too!'),
          T('You’re right. So a = 3 is correct'),
          L('That feels better, thanks!'),
        ],
      },
    ],
    stuckChecking: [
      {
        before: [
          S('For (2) I got a = 3'),
          S('I got a = −1…', 1),
          S('We both checked, but I can’t tell which is right'),
          S('Let’s ask the teacher', 1),
        ],
        afterTeacher: [
          S('Thanks a lot, teacher!'),
          S('I put in −2 for x instead of 2…', 1),
          S('Checking what you plug in really matters'),
          S('So a = 3 was right! Thanks', 1),
        ],
        afterSelf: [
          S('The teacher looks busy. Let’s go over it again ourselves'),
          S('Oh, I plugged in −2 for x!', 1),
          S('Then you’d get a = 3 too'),
          S('Glad we double-checked!', 1),
        ],
      },
      {
        before: [
          S('We both got a = 3'),
          S('But do we have to write the working too?', 1),
          S('Not sure if the check goes in as well…'),
          S('Want to ask the teacher?', 1),
        ],
        afterTeacher: [
          S('Thank you! So we write the working too'),
          S('I’ll put the check small on the side', 1),
          S('Now it’s ready to hand in!'),
        ],
        afterSelf: [
          S('The teacher looks busy, so let’s copy the example’s layout'),
          S('The example shows all the working', 1),
          S('Then let’s write ours the same way!'),
        ],
      },
    ],
    squadTeaching: [
      {
        before: [
          L('I have no idea where to start on (2)…'),
          T('I’m stuck on (2) too'),
          L('It has both x and a in it, so confusing', 1),
          T('Let’s ask the Helper Squad!'),
        ],
        coach: [
          'Helper Squad here! The trick for (2) is to use your answer from (1)',
          'You got x = 2 in (1), right? Put it in and only a is left',
        ],
        afterHelper: [
          T('Thanks! So we just put in x = 2'),
          L('I get 3a − 4 = 5!'),
          T('Then move the 4 over: a = 3'),
          L('Got it, thanks to you!'),
        ],
        afterSelf: [
          T('The Helper Squad all look busy. Let’s try again ourselves'),
          L('Could we use the answer from (1)?'),
          T('Putting in x = 2 gives a = 3!'),
          L('We solved it ourselves!'),
        ],
      },
      {
        before: [
          L('After 3a − 4 = 5 my answer doesn’t match…'),
          T('Maybe we got the sign wrong moving it over'),
          L('I keep getting a = 1/3', 1),
          T('Let’s ask the Helper Squad'),
        ],
        coach: [
          'Helper Squad here! When −4 moves to the right, it becomes +4',
          'So 3a = 9. Now divide both sides by 3',
        ],
        afterHelper: [
          T('Thanks! I forgot the sign flips'),
          L('3a = 9, which makes a = 3!'),
          T('Plugging it back in, it checks out'),
          L('Now it all makes sense!'),
        ],
        afterSelf: [
          T('No helper yet. Let’s move it over slowly once more'),
          L('Oh, −4 becomes +4 on the right!'),
          T('So 3a = 9 and a = 3'),
          L('We did it ourselves!'),
        ],
      },
    ],
    squadChecking: [
      {
        before: [
          S('For (2) we got a = 3 and a = −1'),
          S('Both of our working looks fine…', 1),
          S('Let’s get the Helper Squad to take a look'),
        ],
        coach: [
          'Helper Squad here! What did you put in for x?',
          'The answer to (1) is x = 2. Check nobody used −2',
        ],
        afterHelper: [
          S('Thanks! Let me check x'),
          S('I used −2… a = 3 was right', 1),
          S('Now our answers match!'),
        ],
        afterSelf: [
          S('The Helper Squad look busy. Let’s go back over (1)'),
          S('Oh, x = 2, not −2!', 1),
          S('Then we both get a = 3!'),
        ],
      },
    ],
  },
  keywords: [
    '(1)',
    'x=2',
    '代入',
    '移項',
    '符号',
    '3a',
    '検算',
    '確かめ',
    '元の式',
    '式',
    'plug',
    'substitut',
    'solvefora',
    'sign',
    'equation',
    'part(1)',
  ],
  steps: [
    {
      hint: [
        'The trick for (2) is to use your answer from (1). What did you get for x?',
        'Look at your answer to (1) first. x = 2 is the key to (2)',
      ],
      steer: ['What did you get for x in part (1)?', 'Could your answer from (1) help with (2)?'],
      ask: ['How do I use the answer from (1) in (2)?', 'What should I do first in (2)?'],
      got: ['Oh, so we use the answer from (1)! Plug in x = 2', 'I see, we use x = 2!'],
      status: [
        'We’re working out how to use the answer from (1)!',
        'We’re talking through how to solve (2)!',
      ],
    },
    {
      hint: [
        'Plug in x = 2 and you get 3a − 4 = 5. What’s a from there?',
        'Moving −4 across makes it +4, so 3a = 9',
      ],
      steer: ['What did the equation become after plugging in x = 2?', 'From 3a = 9, what is a?'],
      ask: ['After plugging in I got 3a − 4 = 5. What next?', 'How do I move the −4?'],
      got: ['3a = 9, so is a = 3?', 'Moving it gives 3a = 9, so a = 3. Is that right?'],
      status: ['We’re plugging in x = 2 and working it out!', 'We’re solving for a!'],
    },
    {
      hint: [
        'Last, put a = 3 back into the original equation to check',
        'Check that 3×3 − 4 = 5 and you’re done',
      ],
      steer: ['When you put a = 3 back in, did you get 5?', 'Have you checked your answer?'],
      ask: ['How do I do the final check?', 'Which equation do I check it in?'],
      got: ['3×3 − 4 = 5. It works!', 'I checked it and it’s right!'],
      status: ['We’re checking our answer!', 'We have an answer and we’re checking it!'],
    },
  ],
  openings: {
    teach: [
      'Where are you stuck on problem 5? For (2), the trick is using your answer from (1)',
      'Hi! Let’s do problem 5 together. Which part is hard?',
    ],
    learn: [
      'I don’t get part (2) of problem 5… can you explain it?',
      'Hi! Could you show me how to solve (2)?',
    ],
    share: ['What did you get for problem 5 (2)?', 'Hi! Let’s compare answers for (2)'],
  },
  stuckPoint: [
    'I don’t get how to use the answer from (1) in (2)',
    'I got stuck on the working after plugging in…',
  ],
  sharePoint: [
    'I got a = 3. What about you?',
    'I plugged in the answer from (1) and got a = 3. Same?',
  ],
  correct: ['Correct! a = 3 is right', 'Yes, a = 3! Spot on'],
  wrong: [
    'So close! Moving −4 across makes it +4, so 3a = 9',
    'Hmm, try working it out again. Plugging in x = 2 should give 3a − 4 = 5',
  ],
};

/** Why an earthquake emergency kit matters — the first 3 days are on you. */
const KIT: QuestionPack = {
  scripts: {
    teaching: [
      [
        L('What should go in an emergency kit first?'),
        T('Water and food! About 3 liters of water per person per day'),
        L('Three days of that is pretty heavy…'),
        T('That’s why families split it up to carry'),
        T('A flashlight and a power bank matter too'),
        L('Medicine and glasses too?', 1),
        T('Yes, people forget those but you need them'),
        L('Deciding where the family meets up matters too'),
        L('I’ll check our backpack at home tonight!'),
      ],
      [
        L('Can’t we just get supplies at the shelter?'),
        T('After a big quake, help can take about 3 days to arrive'),
        L('Wait, that long?'),
        T('Roads get damaged and there are so many people'),
        L('So until then we have to manage on our own', 1),
        T('Right. That’s why 3 days of water and food matter'),
        L('So it’s not for “someday”, it’s for “right away”'),
        L('Now I finally get why it matters!'),
      ],
      [
        L('Where should we keep the emergency kit?'),
        T('Somewhere easy to grab, like by the front door'),
        L('Ours is at the back of a closet…'),
        T('If a quake hits at night, you want to reach it in the dark'),
        L('A backpack keeps your hands free', 1),
        T('Yes. Make sure it’s not too heavy to carry while escaping'),
        L('I’ll move it to the door and try carrying it!'),
      ],
      [
        L('Besides water and food, what else do we need?'),
        T('Things only you need matter too. Like medicine or glasses'),
        L('Oh, people with contacts need spares'),
        T('Yes. Also write down your family’s phone numbers'),
        L('If your phone dies you won’t know the numbers', 1),
        T('Exactly. Decide on a family meeting point too'),
        L('I’ll talk it over with my family! Thanks'),
      ],
    ],
    checking: [
      [
        S('Now I’m not sure we even have a kit at home'),
        S('Ours is by the front door', 1),
        S('So keeping it easy to grab is important'),
        S('Don’t forget to check expiry dates', 1),
        S('Apparently you should eat and replace the food sometimes'),
        S('Good idea, I’ll try that at home', 1),
      ],
      [
        S('If you had to pick the top 3 items, what would they be?'),
        S('Water, food and a flashlight', 1),
        S('I swapped the flashlight for a power bank'),
        S('Your phone can be a light too', 1),
        S('But if the battery dies… having both feels safer'),
        S('True. Let’s write down why too', 1),
      ],
      [
        S('How do you keep emergency food from expiring?'),
        S('There’s a way called rolling stock', 1),
        S('How does it work?'),
        S('You eat it day to day and buy more to replace it', 1),
        S('Then it never goes out of date!'),
        S('Maybe we’ll try that at home', 1),
      ],
    ],
    stuckTeaching: [
      {
        before: [
          L('It won’t all fit in the backpack… what comes first?'),
          T('It all looks important. I can’t decide either'),
          L('And water is so heavy', 1),
          T('Shall we ask the teacher?'),
        ],
        afterTeacher: [
          T('Thank you! So things that keep you alive come first'),
          T('Water, medicine and a light go in first, the rest later'),
          L('So we just set priorities!'),
          L('That clears it up, thanks!'),
        ],
        afterSelf: [
          T('The teacher looks busy. Let’s rank things by what keeps us alive'),
          L('Then water, medicine and a light first?'),
          T('Yeah, the rest can fill the gaps'),
          L('Once we ranked them, it all fit! Thanks'),
        ],
      },
      {
        before: [
          L('How many liters of water should we have?'),
          T('How much per day was it… I forgot'),
          L('I can’t find it in the textbook either', 1),
          T('Let’s check with the teacher'),
        ],
        afterTeacher: [
          T('Thank you! So it’s 3 liters per person per day'),
          L('That’s 9 liters for 3 days!'),
          T('Four times that for a family of four'),
          L('That’s a lot… I’ll check at home!'),
        ],
        afterSelf: [
          T('The teacher looks busy, so let’s look it up in the handbook'),
          L('Found it! 3 liters per person per day'),
          T('So 9 liters for 3 days'),
          L('We found it ourselves!'),
        ],
      },
    ],
    stuckChecking: [
      {
        before: [
          S('Do we need a radio? Isn’t a phone enough?'),
          S('But you can’t charge it in a blackout', 1),
          S('I can’t decide which is right'),
          S('Let’s ask the teacher', 1),
        ],
        afterTeacher: [
          S('Thank you! So having both is safer'),
          S('The radio is for when phones don’t work', 1),
          S('Thinking about different situations is the point'),
          S('Let’s put that in our summary!', 1),
        ],
        afterSelf: [
          S('The teacher looks busy. Let’s think about a blackout'),
          S('If the phone dies, we lose all news', 1),
          S('So having both is safer'),
          S('Let’s write that!', 1),
        ],
      },
      {
        before: [
          S('How should we sum up why it “matters”?'),
          S('Just listing items won’t be enough', 1),
          S('Hmm, I don’t know how to write it'),
          S('Want to ask the teacher?', 1),
        ],
        afterTeacher: [
          S('Thank you! So we write why we need it'),
          S('“To survive on our own until help arrives”', 1),
          S('Nice, that sums it up!'),
        ],
        afterSelf: [
          S('The teacher looks busy. Let’s think about why we need it'),
          S('“To survive on our own until help arrives”?', 1),
          S('That’s good! Let’s use it'),
        ],
      },
    ],
    squadTeaching: [
      {
        before: [
          L('The emergency kit won’t all fit in the backpack…'),
          T('I can’t decide what comes first either'),
          L('The water is so heavy', 1),
          T('Let’s ask the Helper Squad!'),
        ],
        coach: [
          'Helper Squad here! Start with what keeps you alive: water, medicine and a light',
          'Plan on 3 liters of water per person per day. If it’s heavy, share the load with family',
        ],
        afterHelper: [
          T('Thanks! So life-saving things go first'),
          L('And the family can split the water'),
          T('The rest goes in the space that’s left'),
          L('Now I get the priorities, thanks!'),
        ],
        afterSelf: [
          T('The Helper Squad look busy. Let’s start from what keeps us alive'),
          L('So water, medicine and a light first?'),
          T('Yes, and the family shares the heavy things'),
          L('We decided it ourselves!'),
        ],
      },
      {
        before: [
          L('Can’t we just get everything at the shelter?'),
          T('Hmm, I can’t really explain why not…'),
          L('I can’t sum up why we pack our own', 1),
          T('Want to ask the Helper Squad?'),
        ],
        coach: [
          'Helper Squad here! After a big quake, help can take about 3 days to arrive',
          'That’s why you keep at least 3 days of supplies yourself',
        ],
        afterHelper: [
          T('Thanks! So there’s a reason for 3 days'),
          L('If roads break, supplies can’t get through'),
          T('We keep what we need right away ourselves'),
          L('Now I see why it matters!'),
        ],
        afterSelf: [
          T('No helper yet. Let’s read the column in the textbook'),
          L('It says help can take 3 days to arrive!'),
          T('So we pack 3 days’ worth ourselves'),
          L('Now the reason makes sense!'),
        ],
      },
    ],
    squadChecking: [
      {
        before: [
          S('How long does emergency food actually last?'),
          S('Ours might be past its date…', 1),
          S('Let’s ask the Helper Squad'),
        ],
        coach: [
          'Helper Squad here! Eat it and buy more as you go, so nothing expires',
          'It’s called rolling stock. Swapping it about once a month works well',
        ],
        afterHelper: [
          S('Thanks! So we eat it and replace it'),
          S('Then it never runs out of date', 1),
          S('I’ll tell my family tonight!'),
        ],
        afterSelf: [
          S('The Helper Squad look busy. Let’s check the handout'),
          S('It says “rolling stock”!', 1),
          S('Eat it and buy more. That makes sense!'),
        ],
      },
    ],
  },
  keywords: [
    '水',
    '食料',
    '食べ物',
    '非常食',
    '懐中電灯',
    'ライト',
    '電池',
    'バッテリー',
    '充電',
    '薬',
    'メガネ',
    'めがね',
    '眼鏡',
    '集合場所',
    'ラジオ',
    'リュック',
    '3日',
    '三日',
    'リットル',
    '期限',
    'ローリングストック',
    '避難所',
    '笛',
    '毛布',
    '玄関',
    '支援',
    '停電',
    'water',
    'food',
    'flashlight',
    'torch',
    'battery',
    'powerbank',
    'charger',
    'medicine',
    'glasses',
    'meetingpoint',
    'radio',
    'backpack',
    '3days',
    'threedays',
    'liter',
    'litre',
    'expir',
    'shelter',
    'whistle',
    'blanket',
    'frontdoor',
    'blackout',
  ],
  steps: [
    {
      hint: [
        'Water and food first! Help can take about 3 days to arrive',
        'It’s about getting through the first 3 days after a big quake on your own',
      ],
      steer: [
        'What do you think should go in first?',
        'How many days of supplies do you think you need?',
      ],
      ask: ['What should go in an emergency kit first?', 'Why do we have to prepare it ourselves?'],
      got: [
        'Oh, so the 3 days before help arrives are what matter!',
        'I see, water and food come first!',
      ],
      status: ['We’re deciding what goes in the kit!', 'We’re talking about why it matters!'],
    },
    {
      hint: [
        'Don’t forget a flashlight, a power bank, medicine and glasses',
        'A note with family phone numbers and a meeting point help a lot too',
      ],
      steer: [
        'Besides water and food, what do you personally need?',
        'If you get separated from your family, how would you reach them?',
      ],
      ask: [
        'What else do we need besides water and food?',
        'What if we get separated from our family?',
      ],
      got: [
        'So medicine and a contact note matter too. And we pick a meeting point?',
        'A light and batteries too. Should the family pick a meeting point?',
      ],
      status: [
        'We’re listing items besides water and food!',
        'We’re talking about how to reach our families!',
      ],
    },
    {
      hint: [
        'Last, keep it by the front door and check the dates now and then',
        'Rolling stock helps too: eat it day to day and buy more',
      ],
      steer: ['Where in the house should the kit go?', 'How can we stop the food from expiring?'],
      ask: ['Where should we keep it?', 'How do we stop things from expiring?'],
      got: [
        'Keep it by the door and check it sometimes!',
        'If we eat it and buy more, it never expires!',
      ],
      status: [
        'We’re summing up where to keep it and how to check it!',
        'We’re almost done with our summary!',
      ],
    },
  ],
  openings: {
    teach: [
      'Hi! Let’s work out what goes in the kit together. What are you wondering about?',
      'Any part of the emergency kit question that’s hard? Water and food come first',
    ],
    learn: [
      'I’m not sure what goes in an emergency kit… can you help?',
      'Hi! Could you tell me why an emergency kit matters?',
    ],
    share: [
      'Hi! What do you think matters most in a kit?',
      'Do you have a kit at home? What’s in it?',
    ],
  },
  stuckPoint: [
    'I don’t know what to prioritize first',
    'I don’t really get why we need to prepare it ourselves…',
  ],
  sharePoint: [
    'I think water, food and a flashlight are the top 3. You?',
    'We keep a backpack by our front door. What about your home?',
  ],
  correct: [],
  wrong: [],
};

/** Reading p.118 — feelings shown through actions (and scenery), with evidence. */
const READING: QuestionPack = {
  scripts: {
    teaching: [
      [
        L('Where do I even look for feelings in the text?'),
        T('Look for lines that don’t say “sad” directly'),
        T('Like “stared blankly out the window” on p.118'),
        L('So actions show the feelings?'),
        T('Exactly! Imagine how they felt in that moment'),
        L('Lonely, or kind of unsure…?', 1),
        T('Good. Link it to the paragraph before as evidence'),
        L('“Their steps grew heavy” might be one too'),
        L('Okay, I’m really getting it now!'),
      ],
      [
        L('What’s the difference between scenery and feelings?'),
        T('Scenery describes places, feelings describe the mind'),
        L('So “the sky suddenly went dark” is scenery?'),
        T('Yes. But sometimes feelings are layered onto it'),
        L('Like a dark sky showing worry?', 1),
        T('That’s it! Read it with the feelings around it'),
        L('So scenery can hide feelings too'),
        L('Now I get the difference! Thanks'),
      ],
      [
        L('I found the line, but I don’t know how to explain why…'),
        T('Write which line shows which feeling'),
        L('“Their steps grew heavy” shows not wanting to go?'),
        T('Nice! Add what happened in the paragraph before'),
        L('It was right after their fight', 1),
        T('Exactly, that’s your evidence'),
        L('So line, feeling and event go together!'),
        L('I can write it now! Thanks'),
      ],
      [
        L('“Let out a small sigh”… what feeling is that?'),
        T('Disappointment? Could be relief too'),
        L('Wait, a sigh can mean both?'),
        T('Yes. That’s why you look at what happened just before'),
        L('Just before, the tests got handed back…', 1),
        T('If the score was bad, it’s disappointment'),
        L('So context decides it. I see!'),
      ],
    ],
    checking: [
      [
        S('How many lines did you find?'),
        S('Three, like “their steps grew heavy”', 1),
        S('Nice! I mixed them up with scenery'),
        S('Some scenery lines carry feelings too', 1),
        S('So “the sky suddenly went dark” counts?'),
        S('I think so! Let’s write down why', 1),
      ],
      [
        S('Which line did you pick?'),
        S('“Stared blankly out the window”', 1),
        S('I picked “their steps grew heavy”. Both are actions'),
        S('Feelings showing in actions is the link', 1),
        S('We could put that in our summary'),
        S('Nice, let’s write it together', 1),
      ],
      [
        S('How did you write the reason?'),
        S('I wrote “because they’d just had a fight”', 1),
        S('I only wrote the feeling, not what happened'),
        S('Adding the event makes the evidence clearer', 1),
        S('True. I’ll add it!'),
        S('Glad we compared!', 1),
      ],
    ],
    stuckTeaching: [
      {
        before: [
          L('I can’t find any lines showing feelings on p.118'),
          T('I looked for words like “sad” too, but nothing…'),
          L('Where should we look?', 1),
          T('Shall we ask the teacher?'),
        ],
        afterTeacher: [
          T('Thank you! So feelings are shown through actions'),
          T('Like “stared blankly out the window”'),
          L('I found “their steps grew heavy” too!'),
          L('Now I know how to look, thanks!'),
        ],
        afterSelf: [
          T('The teacher looks busy. Let’s look for actions that show feelings'),
          L('What about “stared blankly out the window”?'),
          T('That’s it! It feels lonely'),
          L('We found it ourselves!'),
        ],
      },
      {
        before: [
          L('Is it “their steps grew heavy” or “the sky suddenly went dark”?'),
          T('They both seem to show feelings…'),
          L('We only pick one, right?', 1),
          T('I’m torn. Let’s ask the teacher'),
        ],
        afterTeacher: [
          T('Thank you! So we pick the character’s action'),
          L('Then it’s “their steps grew heavy”'),
          T('We can note the sky as scenery separately'),
          L('That clears it up, thanks!'),
        ],
        afterSelf: [
          T('The teacher looks busy. Let’s reread the question'),
          L('It says “from the character’s actions”!'),
          T('So the answer is “their steps grew heavy”'),
          L('The hint was in the question!'),
        ],
      },
    ],
    stuckChecking: [
      {
        before: [
          S('Does “the sky suddenly went dark” count as feelings?'),
          S('It’s scenery, so I don’t think so', 1),
          S('But I can feel worry in it'),
          S('We can’t decide. Let’s ask the teacher', 1),
        ],
        afterTeacher: [
          S('Thank you! So it’s scenery with feelings layered on'),
          S('Then we write it as scenery and explain the feeling', 1),
          S('So we were both right!'),
          S('That clears it up!', 1),
        ],
        afterSelf: [
          S('The teacher looks busy. Let’s read the textbook’s notes'),
          S('It says “feelings layered onto scenery”!', 1),
          S('So we write it both ways'),
          S('Let’s go with that!', 1),
        ],
      },
      {
        before: [
          S('How long should our answer be?'),
          S('Is one line enough?', 1),
          S('Adding the reason makes it long'),
          S('Let’s ask the teacher', 1),
        ],
        afterTeacher: [
          S('Thank you! So 2–3 sentences is fine'),
          S('Line, feeling, reason: three sentences', 1),
          S('That should work!'),
        ],
        afterSelf: [
          S('The teacher looks busy. Let’s check our notes from last class'),
          S('We wrote 2–3 sentences last time', 1),
          S('Then let’s keep it about that long!'),
        ],
      },
    ],
    squadTeaching: [
      {
        before: [
          L('I can’t tell which line to pick as a feeling'),
          T('Me neither, it gets mixed up with the scenery'),
          L('Everything on p.118 looks like feelings now…', 1),
          T('Let’s ask the Helper Squad!'),
        ],
        coach: [
          'Helper Squad here! Look for actions or looks, not words like “sad”',
          'Like “their steps grew heavy”. Imagine how they feel, and it’s easier to spot',
        ],
        afterHelper: [
          T('Thanks! So we read feelings from actions'),
          L('“Stared blankly out the window” could be one too'),
          T('Yes, it shows loneliness'),
          L('Now I know how to find them, thanks!'),
        ],
        afterSelf: [
          T('The Helper Squad look busy. Let’s look only at action lines'),
          L('“Their steps grew heavy” feels like one!'),
          T('That’s it. It shows not wanting to go'),
          L('So we look for action lines!'),
        ],
      },
      {
        before: [
          L('I found the line, but I can’t write the reason'),
          T('How do we make it count as evidence?'),
          L('All I can write is “just because”…', 1),
          T('Let’s ask the Helper Squad'),
        ],
        coach: [
          'Helper Squad here! Write which line, what feeling, and why you read it that way',
          'For the “why”, use what happened in the paragraph before',
        ],
        afterHelper: [
          T('Thanks! So we split it into three parts'),
          L('In the paragraph before, there’s a fight with a friend'),
          T('That makes a convincing reason!'),
          L('I can write it now, thanks!'),
        ],
        afterSelf: [
          T('No helper yet. Let’s reread the paragraph before'),
          L('It’s right after a fight with a friend!'),
          T('That’s the reason for the feeling'),
          L('We wrote it ourselves!'),
        ],
      },
    ],
    squadChecking: [
      {
        before: [
          S('We picked different lines'),
          S('Can both of them be right?', 1),
          S('Let’s ask the Helper Squad to check'),
        ],
        coach: [
          'Helper Squad here! There can be more than one line that shows feelings',
          'If you can each say what feeling it shows, you’re both right',
        ],
        afterHelper: [
          S('Thanks! So we were both right'),
          S('Then let’s explain our reasons', 1),
          S('Comparing them helps us read deeper!'),
        ],
        afterSelf: [
          S('The Helper Squad look busy. Let’s each give our reason'),
          S('If we can explain it, both count', 1),
          S('Comparing helped us read deeper!'),
        ],
      },
    ],
  },
  keywords: [
    '窓',
    'ぼんやり',
    '足取り',
    '行動',
    '情景',
    '景色',
    '気持ち',
    '心情',
    '心理',
    'さびし',
    '寂し',
    '不安',
    '悲し',
    '根拠',
    '理由',
    '段落',
    'ため息',
    '暗く',
    '描写',
    '118',
    'window',
    'stare',
    'steps',
    'heavy',
    'action',
    'scene',
    'feeling',
    'emotion',
    'lonely',
    'sad',
    'evidence',
    'reason',
    'paragraph',
    'sigh',
    'sky',
    'dark',
    'describ',
  ],
  steps: [
    {
      hint: [
        'Look for lines that don’t say “sad” directly. Look for actions',
        'Lines like “stared blankly out the window” on p.118 show feelings through actions',
      ],
      steer: [
        'Which lines on p.118 describe what a character does?',
        'Found an action that seems to show a feeling?',
      ],
      ask: ['Where do I look for feelings in the text?', 'What kind of line shows a feeling?'],
      got: [
        'Oh, so I look for lines about actions!',
        'I see, lines that don’t say the feeling directly!',
      ],
      status: ['We’re looking for lines that show feelings!', 'We’re rereading p.118!'],
    },
    {
      hint: [
        'Imagine how they felt while doing that',
        '“Their steps grew heavy” shows they didn’t want to go',
      ],
      steer: [
        'What feeling can you read from that line?',
        'In that moment, are they happy? Lonely?',
      ],
      ask: [
        'How do I work out the feeling from the line?',
        'What feeling is “stared blankly” showing?',
      ],
      got: [
        'So it’s loneliness, or feeling unsure?',
        'The action shows they didn’t want to go. Right?',
      ],
      status: [
        'We’re reading the feelings from the lines we found!',
        'We’re talking about how the character feels!',
      ],
    },
    {
      hint: [
        'Last, link it to what happened in the paragraph before as evidence',
        'Write which line, what feeling and why, and you’re done',
      ],
      steer: [
        'Does the paragraph before say why they felt that way?',
        'Which event will you use as evidence?',
      ],
      ask: ['How do I write the reason?', 'Where do I find the evidence?'],
      got: ['So what happened before is the evidence!', 'Line, feeling and reason go together!'],
      status: ['We’re writing up our evidence!', 'We’re almost done writing!'],
    },
  ],
  openings: {
    teach: [
      'Hi! Where are you stuck with the feelings? Actions often show them',
      'Let’s search p.118 together! Which part is hard?',
    ],
    learn: [
      'I don’t get how to find lines showing feelings… can you help?',
      'Hi! How do you find lines that show feelings on p.118?',
    ],
    share: ['Hi! Which line did you pick?', 'How many lines showing feelings did you find?'],
  },
  stuckPoint: [
    'I can’t tell which lines show feelings',
    'I found a line, but I can’t explain the reason…',
  ],
  sharePoint: [
    'I picked “their steps grew heavy”. You?',
    'I went with “stared blankly out the window”. Same?',
  ],
  correct: [],
  wrong: [],
};

/** Any question outside the demo plan. */
const GENERIC: QuestionPack = {
  scripts: {
    teaching: [
      [
        L('How should I think about this part?'),
        T('Start by listing what the question gives you'),
        L('Okay, I wrote them down!'),
        T('Nice. Go step by step from there and you’ll get it'),
        L('Got it, thanks!'),
      ],
      [
        L('I don’t really get what the question is asking…'),
        T('Let’s reread the question together'),
        T('Underline what it’s asking you'),
        L('Underlining it made it clearer'),
        T('Nice. Now list what you can use'),
        L('I think I can do it! Thanks'),
      ],
    ],
    checking: [
      [
        S('What answer did you get?'),
        S('Same as you!', 1),
        S('Let’s check we did it the same way'),
        S('Yep, it matches', 1),
      ],
      [
        S('How did you solve it?'),
        S('I listed the conditions first', 1),
        S('I drew a diagram'),
        S('A diagram makes it easier!', 1),
      ],
    ],
    stuckTeaching: [
      {
        before: [
          L('I have no idea where to start'),
          T('I’m not sure either…'),
          T('Shall we ask the teacher?'),
        ],
        afterTeacher: [
          T('Thank you! So we sort out the conditions first'),
          L('Listing them made it clearer!'),
          L('I get it now, thanks!'),
        ],
        afterSelf: [
          T('The teacher looks busy. Let’s list the conditions'),
          L('Listing them made it clearer!'),
          L('We did it ourselves!'),
        ],
      },
    ],
    stuckChecking: [
      {
        before: [
          S('Our answers are different…'),
          S('Which one is right?', 1),
          S('Let’s ask the teacher'),
        ],
        afterTeacher: [
          S('Thank you, teacher!'),
          S('Our working went different ways', 1),
          S('That clears it up!'),
        ],
        afterSelf: [
          S('The teacher looks busy. Let’s check again'),
          S('Oh, I missed one condition', 1),
          S('Now our answers match!'),
        ],
      },
    ],
    squadTeaching: [
      {
        before: [
          L('I have no idea where to start'),
          T('I’m stuck there too…'),
          T('Let’s ask the Helper Squad'),
        ],
        coach: [
          'Helper Squad here! First, write down the conditions in the problem',
          'Underline what it’s asking, and you’ll see what to use',
        ],
        afterHelper: [
          T('Thanks! Let’s write down the conditions'),
          L('Writing them out helps!'),
          L('Got it, thanks to you!'),
        ],
        afterSelf: [
          T('The Helper Squad look busy. Let’s write the conditions down'),
          L('Writing them out helps!'),
          L('We did it ourselves!'),
        ],
      },
    ],
    squadChecking: [
      {
        before: [
          S('Our answers are different…'),
          S('Which one is right?', 1),
          S('Let’s ask the Helper Squad'),
        ],
        coach: [
          'Helper Squad here! Compare how you worked it out, not just the answers',
          'Where you split is usually where a condition got missed',
        ],
        afterHelper: [
          S('Thanks! Let’s compare our working'),
          S('Oh, I missed one condition', 1),
          S('Now our answers match!'),
        ],
        afterSelf: [
          S('The Helper Squad look busy. Let’s go over it again'),
          S('Oh, I missed one condition', 1),
          S('Now our answers match!'),
        ],
      },
    ],
  },
  keywords: [
    '条件',
    '答え',
    '式',
    '図',
    '確かめ',
    '順番',
    '問題文',
    '線を',
    'condition',
    'answer',
    'equation',
    'diagram',
    'check',
    'underline',
  ],
  steps: [
    {
      hint: [
        'First, sort out what the question gives you',
        'Underline what the question is asking',
      ],
      steer: ['What do we know from the question?', 'Can you say what it’s asking in a few words?'],
      ask: ['What should I think about first?', 'Which part of the question should I look at?'],
      got: ['Oh, so I list the conditions!', 'I see, underline what it’s asking!'],
      status: ['We’re sorting out the conditions!', 'We’re rereading the question!'],
    },
    {
      hint: [
        'Use the conditions one by one, step by step',
        'A diagram or table can make it clearer',
      ],
      steer: ['Which condition can we use first?', 'What happened when you drew it?'],
      ask: ['After listing them, how do I go on?', 'How do I draw the diagram?'],
      got: [
        'Using them one by one gets me closer. Like this?',
        'The diagram made it clearer! Is this right?',
      ],
      status: ['We’re working through it step by step!', 'We’re drawing a diagram!'],
    },
    {
      hint: [
        'Last, check the answer fits the conditions',
        'Put your answer back into the question to be sure',
      ],
      steer: ['Does your answer fit the conditions?', 'Have you checked it?'],
      ask: ['How do I check my answer?', 'What should I do last?'],
      got: ['I checked and it’s right!', 'It fits all the conditions!'],
      status: ['We’re checking our answer!', 'We’re almost done!'],
    },
  ],
  openings: {
    teach: [
      'Hi! Which part is hard? Let’s think it through',
      'Tell me if anything’s unclear! Start by sorting the conditions',
    ],
    learn: ['Hi! I’m a bit lost… can you explain?', 'Could you tell me where to start?'],
    share: ['Hi! What answer did you get?', 'Tell me how you solved it!'],
  },
  stuckPoint: ['I don’t know where to start', 'I listed the conditions but I can’t go on…'],
  sharePoint: ['I listed the conditions first. What about you?', 'I drew a diagram. Same way?'],
  correct: [],
  wrong: [],
};

export const EN: DemoContent = {
  questions: [MATH, KIT, READING],
  fallback: GENERIC,
  banks: {
    greet: ['Hi there!', 'Hi! Let’s do our best', 'Hello!'],
    ack: {
      casual: ['Okay!', 'Ah, okay.', 'Mm-hm.'],
      polite: ['Thanks for telling me.', 'Okay, thank you.', 'Thanks for writing.'],
      thoughtful: ['Hmm, okay.', 'Let me think about that.', 'I’m listening.'],
    },
    fillers: {
      casual: ['Oh, ', 'Hey, '],
      polite: ['Um, ', 'Okay, '],
      thoughtful: ['Hmm, ', 'Let me see… '],
    },
    selfOk: ['I’ve already solved it, so I’m fine!', 'I’m okay!'],
    onTrack: ['Yes, keep going!', 'Nice, that’s right!', 'That’s the one!'],
    clarify: [
      'Sorry, can you explain a bit more?',
      'Could you say it another way?',
      'Hmm, it hasn’t clicked yet.',
    ],
    together: ['Then let’s figure it out together!', 'I’m unsure there too. Let’s work on it!'],
    notYet: ['Nice! I’m still not very sure myself…', 'Lucky you, it’s still fuzzy for me…'],
    offTopic: [
      'Let’s talk about that later! Let’s finish this first.',
      'Sounds fun! But let’s get this done first.',
      'Let’s get back to the question.',
    ],
    keepGoing: [
      'Let’s take it one step at a time!',
      'No rush, let’s go slowly.',
      'Looking good, keep it up!',
    ],
    close: ['Great! I’ll tap done then.', 'Nice, you got it! I’ll tap done too.'],
    welcome: ['You’re welcome! Glad we did it together. I’ll tap done.', 'Anytime! I’ll tap done.'],
    closeLearner: ['Thanks, I get it! I’ll tap done.', 'I get it thanks to you! I’ll tap done.'],
    afterDone: [
      'I tapped done! Let’s wait for the next question.',
      'Nice work!',
      'Tell me if anything else is unclear.',
    ],
    humanChecked: ['You tapped done! I’ll tap it too.', 'Nice work! I’ll tap done too.'],
    humanCalled: [
      'You called the teacher. Let’s keep thinking till they come!',
      'Let’s keep trying until the teacher gets here.',
    ],
    squad: {
      callToo: [
        'Still no helper… let’s call the teacher too',
        'Everyone looks busy. Let’s ask the teacher as well',
      ],
      welcome: [
        'Thanks for coming! We’re stuck on what we wrote above',
        'Thanks, Helper Squad! We can’t get past the part above…',
      ],
      thanksBye: [
        'Thanks for coming! We’ll try the rest ourselves',
        'Thank you! We’ll keep going on our own from here',
      ],
      hello: ['Helper Squad here! Where are you stuck?', 'Here to help! Which part is hard?'],
      bye: ['Great! I’ll head back now. Good luck!', 'Glad it clicked! Call me again anytime'],
    },
    teacher: {
      stuck: [
        'We’re a bit stuck… could you help us?',
        'We’re still stuck, so we’re waiting for you!',
      ],
      wait: ['Okay, we’ll wait!', 'Got it, we’ll wait!'],
      finish: ['Okay, we’ll tap done!', 'Got it, we’re finishing up!'],
      done: ['We’ve solved it!', 'Yes, we’re all good now!'],
      praise: ['Thank you!', 'Thanks, that makes me happy!'],
      encourage: ['We’ll do our best!', 'Okay, we’ll keep going!'],
      hint: ['Thank you, we’ll try that!', 'Oh, we’ll give it a try!'],
      other: ['Okay!', 'Got it!', 'Thank you!'],
    },
  },
};
