/* content ported from the original single-file version */

export const FW: Record<string,{name:string;use:string;segs:[string,number,string][]}> = {
  PREP:{name:'PREP',use:'Answer a question or give an opinion',segs:[['Point',12,'Your answer in one line'],['Reason',27,'Why'],['Example',50,'A real case'],['Point',60,'Say it again']]},
  WSN:{name:'What → So what → Now what',use:'Give an update',segs:[['What',15,'The fact'],['So what',35,'Why it matters'],['Now what',60,'Next step / the ask']]},
  PPF:{name:'Past → Present → Future',use:'Introduce yourself',segs:[['Past',20,'Where you were'],['Present',40,'What you do now'],['Future',60,'Where you are going']]},
  STORY:{name:'Story',use:'Be memorable',segs:[['Setup',15,'Who, where, when'],['Conflict',42,'What went wrong; details + emotion'],['Resolution',60,'How it ended, what changed']]},
  XY:{name:'X is like Y',use:'Explain something hard simply',segs:[['The thing',10,'Name it plainly'],['It is like…',40,'Compare to something familiar'],['Back to it',60,'Map the comparison back']]},
  ONE:{name:'1-1-1',use:'Any answer, with a roadmap',segs:[['Takeaway',12,'The one main point'],['One detail',48,'The single best support'],['Takeaway',60,'Repeat it, they remember the last thing']]},
  SIDES:{name:'Argue both sides',use:'Argue for it, then flip and argue against it',segs:[['For',30,'Make the strongest case that it is true'],['Against',60,'Switch! Now argue the opposite']]}
};

export const TOPICS: Record<string,string[]> = {
  PREP:['Why should we hire you?','Is college still worth it?','Remote work or office?','Should phones be banned in schools?','One habit everyone should start','The best advice you ever got','Is social media good for young people?','Should everyone learn to code?'],
  WSN:['The status of something you are working on this week','A number that changed recently and what you will do about it','Your savings this month: what, so what, now what','Your sleep lately','Your fitness this month','How your last project went'],
  PPF:['Tell me about yourself','Introduce yourself to a new team','Your career so far','How your interest in your field started','Introduce yourself at a meetup','Who you are, in a job interview'],
  STORY:['The most embarrassing moment you can laugh about now','A time you got lost','Your first day at a new place','Something that went badly but turned out fine','The best trip you have taken','Something small that happened today','A time a stranger helped you','The time you almost gave up'],
  XY:['How the internet works, to a 10-year-old','What an API is, to your parents','How the stock market works','What AI can and cannot do','How YouTube decides what to recommend','What a database is','How compound interest works','Why practice needs feedback'],
  ONE:['How do I get better at speaking?','How do I grow on social media?','How do I stay consistent at the gym?','How should I prepare for an interview?','How do I learn to code fast?','How do I make friends in a new city?']
};

export const ROT: (string|null)[] = [null,'PREP','WSN','PPF','STORY','XY','ONE'];

export const FOCUS: (string|null)[] = [null,'Pauses','Fewest words','Volume','Variation + emotion','Enunciation','Body: controlled + expressive'];

export const PASS: string[] = [
  'I am extremely excited to be here today. Particularly because, practically speaking, this is the first time I have properly prepared. So, let me tell you exactly what happened, and why it matters.',
  'Every morning the market opens at nine fifteen. By nine sixteen, most people have already made their first mistake. They react. They do not think. And the difference between reacting and thinking is the whole game.',
  'Communication is not about sounding smart. It is about changing what someone thinks, feels or does. If nothing changes, nothing was communicated. That is the only test that matters.',
  'Red leather, yellow leather. Unique New York. She sells sea shells by the sea shore. Truly rural. A proper copper coffee pot. Specifically, statistically, particularly.'
];

export const PAUSED: string = 'I want to tell you one thing today. / It took me years to learn it. / I practised every day, / and nothing changed. / Then I started watching myself back. // <mark>It is not what you say. / It is what they remember.</mark>';

export const LADDER: string[] = ['Shopkeeper, street-food seller, cab driver','Friends and family: tell a proper story','Colleagues: give an update (What / So what / Now what)','Message a stranger on LinkedIn, get on a call','Cold call someone','Present something that matters','Public speaking or on camera'];

export const HUB: [string,[string,string,string][]][] = [
  ['Hear',[['Volume','Would the back of a room hear me?','Speak louder than feels natural.'],['Enunciation','Every syllable clear?','Open my mouth and sound out every syllable.'],['Pauses','Did points land?','Stop for a beat at every full stop.'],['Variation','Pace and volume changed?','Change pace or volume at least three times.'],['Body','Controlled and expressive?','Keep hands open and still between gestures.']]],
  ['Understand',[['One point','Repeatable in one line?','Decide my one point before I start.'],['Fewest words','Any waffle?','Say it in half the words.'],['X is like Y','Compared anything hard?','Use one comparison for the hardest part.'],['Roadmap','Knew where I was going?','State the takeaway first, then go.']]],
  ['Believe',[['Natural','A person, not a script?','Talk like a conversation, not a recital.'],['Proof','A story behind claims?','Back my main claim with a real example.'],['Honesty','Admitted a limit?','Admit one thing I am unsure of.'],['In sync','Face and tone match words?','Let my face match what I am saying.']]]
];

export const DECK: [string,string,string][] = [
  ['HIMYM','PREP','Was Ted the real villain of How I Met Your Mother?'],
  ['HIMYM','STORY','Retell the best Barney Stinson scheme as if it happened to your friend'],
  ['HIMYM','XY','Explain the Bro Code to someone who has never seen the show'],
  ['HIMYM','PREP','Defend the ending of HIMYM, or tear it apart'],
  ['HIMYM','PPF','Introduce Marshall Eriksen as your new teammate'],
  ['HIMYM','ONE','What is the one thing HIMYM gets right about friendship?'],
  ['Breaking Bad','STORY','Walter White goes from chemistry teacher to Heisenberg: tell it in 60 seconds'],
  ['Breaking Bad','PREP','Was Walt ever a good man?'],
  ['Breaking Bad','WSN','As Gus Fring, give your managers an update on the restaurant chain'],
  ['Breaking Bad','XY','Explain why Jesse is the heart of the show, using a comparison'],
  ['Breaking Bad','ONE','As Saul Goodman, pitch your legal services in one minute'],
  ['Breaking Bad','PREP','Breaking Bad or Better Call Saul: which is better?'],
  ['Friends','PREP','Were Ross and Rachel on a break? Make the case'],
  ['Friends','STORY','Retell your favourite Thanksgiving episode as if you were at the table'],
  ['Friends','PPF','Introduce Chandler Bing in a job interview'],
  ['Friends','XY','Explain Joey\'s acting career to an investor'],
  ['Friends','ONE','Which Friends character are you, and why?'],
  ['Friends','PREP','Has Friends aged well?'],
  ['Attack on Titan','PREP','Was Eren right?'],
  ['Attack on Titan','WSN','Report the fall of Wall Maria as a news anchor'],
  ['Attack on Titan','XY','Explain the Nine Titans to someone who has never watched anime'],
  ['Attack on Titan','STORY','Tell Levi\'s backstory like a campfire story'],
  ['Attack on Titan','PREP','Is Erwin the best leader in anime?'],
  ['Attack on Titan','ONE','What is Attack on Titan really about?'],
  ['Hajime no Ippo','XY','Explain the Dempsey Roll to someone who has never watched boxing'],
  ['Hajime no Ippo','STORY','Commentate Ippo\'s first title fight, round by round'],
  ['Hajime no Ippo','PREP','Should Ippo come back to boxing?'],
  ['Hajime no Ippo','PPF','Introduce Takamura as a guest speaker'],
  ['Hajime no Ippo','ONE','What can Ippo teach you about discipline?'],
  ['Hajime no Ippo','WSN','Give Coach Kamogawa an update on your training camp'],
  ['Sport','STORY','Commentate the last over of a World Cup final'],
  ['Sport','PREP','Cricket or football: which takes more skill?'],
  ['Sport','XY','Explain the offside rule using a queue at a shop'],
  ['Sport','PREP','Messi or Ronaldo?'],
  ['Sport','WSN','Tell your team why you lost the match and what changes next week'],
  ['History','STORY','Tell the story of the Apollo 13 rescue'],
  ['History','XY','Explain the fall of Rome as if it were a company going bust'],
  ['History','PREP','Which invention changed the world the most?'],
  ['History','PPF','Introduce yourself as a famous historical figure'],
  ['Tech','XY','Explain how a stock trade actually happens'],
  ['Tech','PREP','Will AI replace software engineers?'],
  ['Tech','WSN','Give a status update on a project that is running late'],
  ['Tech','ONE','How should a beginner learn to code?'],
  ['Tech','XY','Explain the cloud to your grandparents'],
  ['Courtroom','PREP','Defend Walter White in court'],
  ['Courtroom','PREP','Defend Ross: "We were on a break"'],
  ['Courtroom','PREP','Defend Eren Yeager before a world tribunal'],
  ['Courtroom','PREP','Prosecute Ted Mosby for wasting nine years of our time'],
  ['Life','STORY','The best meal you have ever had'],
  ['Life','PREP','Is it better to rent or to buy a home?'],
  ['Life','ONE','What would you tell your 15-year-old self?'],
  ['Life','WSN','Your week in review'],
  ['Life','PREP','Morning person or night owl?']
];

export const MOTIONS: string[] = ['Homework should be banned','Cities are better places to live than villages','Books are better than their movies','Social media does more good than harm','Working from home beats the office','College is worth the money','Money can buy happiness','Everyone should learn to code','AI will create more jobs than it destroys','Cash will disappear within twenty years','Breakfast is the most important meal of the day','Video games are good for children','Exams are a good measure of ability','Travel is the best education','It is better to be a generalist than a specialist','Tea is better than coffee','Space exploration is worth the cost','Junk food should be taxed','Everyone should learn to cook','Failure teaches more than success','Public transport should be free','Phones should be banned in schools','Mornings are better than nights','Reading fiction makes you a kinder person','Children should get paid for chores','Four-day work weeks should be the norm','Learning a second language should be compulsory','Being early is better than being on time','Zoos should be closed','Handwriting still matters'];

export const PROMPTS: {t:string;s:string}[] = [
  {t:'Why we put things off',s:'Most people think procrastination is about laziness. It is not. It is about feelings. When a task makes us feel bored, anxious or unsure, our brain looks for a quick escape, and the phone is always there. The fix is not more willpower. The fix is making the first step so small that it feels silly to avoid it. Open the document. Write one line. Put on your shoes. Once you start, the feeling that stopped you usually fades.'},
  {t:'The ocean we have not seen',s:'We have mapped the surface of the Moon in more detail than the floor of our own oceans. Below a few hundred metres, sunlight disappears completely. The water is freezing, the pressure is crushing, and yet life is everywhere. There are fish that make their own light, worms that live beside boiling vents, and creatures nobody has ever named. Every deep-sea expedition finds something new. The largest unexplored place on Earth is not a jungle or a desert. It is right beneath the waves.'},
  {t:'A short history of coffee',s:'Legend says coffee was discovered by a goat herder who noticed his goats dancing after eating red berries from a certain bush. True or not, coffee spread from Ethiopia to Yemen, where it kept people awake during long nights of prayer. From there it travelled to Turkey, to Europe, and eventually around the world. Coffee houses became places where people met, argued and shared news. Today, billions of cups are poured every single day, and most of us barely remember a morning without one.'},
  {t:'How a bridge stays up',s:'A bridge is a constant argument between two forces. One force pushes things together; the other pulls them apart. Engineers call them compression and tension. A stone arch works because every block pushes against its neighbours, passing the weight down into the ground. A suspension bridge works the other way: huge steel cables pull, carrying the road like a hammock. When you drive across a bridge, you are trusting thousands of careful calculations to win that argument, every second, without rest.'},
  {t:'The case for walking',s:'Walking is the most underrated habit there is. It costs nothing, needs no equipment, and almost anyone can do it. A thirty-minute walk improves your mood, helps your heart, and clears your head in a way that sitting never will. Many great thinkers walked every day to solve problems. When you are stuck, do not stare harder at the screen. Stand up. Step outside. Walk until the answer finds you. More often than not, it will.'},
  {t:'Learning a new language',s:'Learning a language as an adult feels slow, clumsy and embarrassing. You know exactly what you want to say, but the words will not come. That discomfort is not a sign that you are failing. It is the sign that you are learning. Children make mistakes all day long and nobody laughs at them. Give yourself the same kindness. Speak badly, speak often, and listen to the corrections. One day you will catch yourself thinking in the new language, and you will not remember when it happened.'},
  {t:'A city at night',s:'At night, a city becomes a different place. The traffic thins out. The shop shutters come down. Street lights paint everything in orange and shadow. A tea stall stays open on the corner, and a few drivers gather there, talking quietly. Somewhere, a train passes, and the sound rolls across the empty roads. The city that felt so loud and rushed a few hours ago now feels calm, almost gentle, as if it is finally taking a breath.'},
  {t:'Small habits, big results',s:'If you improve by just one percent every day, after a year you are not one percent better. You are many times better. Small habits work the same way that interest works on money: slowly at first, then all at once. The trouble is that the early results are invisible, so most people quit. They expect change in a week. Real change takes months. The people who win are not the most talented. They are the ones who keep showing up when nothing seems to be happening.'},
  {t:'Why music moves us',s:'A few notes can make you cry, dance or remember a summer from ten years ago. Scientists still do not fully understand why. Part of the answer is prediction. Your brain is always guessing what comes next, and a good song plays with those guesses. It sets up a pattern, makes you wait, and then delivers, or surprises you. That little moment of tension and release feels wonderful. Music is, in a way, a conversation with your own expectations.'},
  {t:'The art of listening',s:'Most of us do not listen to understand. We listen to reply. While the other person is still talking, we are already preparing our answer. Real listening is rarer, and much more powerful. It means staying quiet a little longer, asking one more question, and repeating back what you heard before you share your view. People can feel the difference immediately. When someone truly listens to you, you trust them more. And trust is the start of every good conversation.'},
  {t:'Trees talk to each other',s:'Under a forest floor, trees are connected by a vast network of roots and fungi. Through this network, they can share water, sugar and even warning signals. When one tree is attacked by insects, its neighbours may start producing chemicals to protect themselves. Older trees can feed younger ones growing in the shade. A forest, it turns out, is not a crowd of individuals competing for light. It behaves more like a community, quietly looking after its own.'},
  {t:'The printing press',s:'Before the printing press, every book was copied by hand. A single Bible could take a scribe more than a year. Books were rare, expensive and owned by very few people. Then, in the fifteenth century, movable type changed everything. Suddenly a page could be printed hundreds of times in a day. Ideas spread faster than ever before. More people learned to read. Within a few generations, science, religion and politics were transformed, all because words became cheap to copy.'},
  {t:'Your first job',s:'Your first job teaches you things no classroom can. You learn that being on time matters more than being clever. You learn how to deal with a difficult customer, a strict manager or a boring task that still has to be done well. You learn what it feels like to earn your own money and how quickly it disappears. Most of all, you learn about yourself: what you enjoy, what drains you, and what kind of work you never want to do again.'},
  {t:'Rain',s:'There is a particular smell just before the rain arrives. The air grows heavy, the light turns grey, and the birds go quiet. Then the first drops land, fat and slow, darkening the dust on the road. Within a minute, everything is moving: people running for shelter, children running into it, water rushing along the gutters. And when it is over, the world looks washed and new, as if someone pressed a reset button on the whole city.'},
  {t:'Going to space',s:'Getting into orbit is mostly a problem of speed. A rocket does not just go up; it goes sideways incredibly fast, around twenty-eight thousand kilometres an hour. At that speed, it keeps falling towards Earth but keeps missing it. That is what an orbit is: falling forever. Astronauts on the space station float not because there is no gravity, but because they are falling together with the station. Space travel is, in the end, the art of falling very carefully.'},
  {t:'Tongue twisters',s:'Red leather, yellow leather. Unique New York. She sells sea shells by the sea shore. Truly rural. A proper copper coffee pot. Specifically, statistically, particularly. Six slippery snails slid slowly seaward. Fresh fried fish, fish fresh fried. The sixth sick sheik\'s sixth sheep is sick.'}
];

export const STOP = new Set<string>('the and that this with you your for are was were have has had not but they them their there then than what when where which who will would could should about into from just like really very some been being because also its it\'s i\'m don\'t can\'t our out one all any can get got she her him his how why too yes yeah okay'.split(' '));
