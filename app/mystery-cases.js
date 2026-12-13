// Mystery for two: the cases. Each phone gets different clues, and nothing travels between the phones.
// A case is a list of chapters. In each chapter: clues for the first phone (a) and for the second phone (b), then one question
// both phones ask. A clue alone settles nothing. The two phones' clues together settle the question.
// A clue is {label, text} or {label, log:[[time, what happened], ...]}. An answer is {t, right:true} or {t, hint}.
export const CASES=[{
 id:'empty-frame',name:'The Empty Frame',kind:'Art theft',minutes:25,
 intro:{label:'The case',text:'Opening night at the Morel Gallery. Just before ten, the frame of Blue Hour, the star of the show, hangs empty in the back room. Nobody has left the building.'},
 people:{label:'Four people had a reason',log:[['Vera Morel','owns the gallery.'],['Anton Reiss','painted Blue Hour.'],['Mrs Hale','wanted to buy it and was refused.'],['Tomas','is the night guard.']]},
 chapters:[
  {a:[
    {label:'The guard’s log',log:[['9:10','Walked the back room. Every frame full.'],['9:50','The lights went out.'],['9:54','Lights back on.'],['9:55','A guest calls out. The frame of Blue Hour is empty.']]},
    {label:'The electrician',text:'“Nothing is wrong with the wiring. Someone pulled the main fuse out by hand, and pushed it back in four minutes later.”'}],
   b:[
    {label:'The caterer',text:'“I carried glasses through the back room at 9:40. The blue painting was still there. Mrs Hale stood right in front of it.”'},
    {label:'A guest',text:'“I stood by the blue painting from a quarter to ten, waiting for my husband. Then everything went black and someone brushed past me. When the lights came back I was looking at an empty frame.”'}],
   q:'When was Blue Hour taken?',
   answers:[
    {t:'Before 9:10',hint:'One of you holds the guard’s log. Read out what it says about 9:10.'},
    {t:'Between 9:10 and 9:40',hint:'Someone saw the painting at 9:40. Ask the other phone who.'},
    {t:'While the lights were out',right:true},
    {t:'After 9:55',hint:'By 9:55 the frame was already empty. Put the log beside what the guest says.'}],
   after:'Four minutes of darkness, from 9:50 to 9:54. And the dark was no accident: someone pulled the fuse.'},
  {a:[
    {label:'The fuse box',text:'The fuse box is in the office. The office opens onto the back room and is kept locked. There are two keys. Vera Morel carries one. Tomas, the guard, carries the other.'},
    {label:'Mrs Hale',text:'“The office? I have never set foot in it. I spent the evening looking at a painting I was not allowed to buy.”'}],
   b:[
    {label:'Three guests',text:'“Tomas stood at the front door from a quarter to ten until ten. We were talking to him the whole time. In the dark too.”'},
    {label:'Vera Morel',text:'“My key? I lent it to Anton at half past nine. He said his jacket was in the office. He gave it back to me at ten.”'}],
   q:'Who could have pulled the fuse?',
   answers:[
    {t:'Vera Morel',hint:'Vera carries a key. Ask the other phone where her key was at ten to ten.'},
    {t:'Anton Reiss',right:true},
    {t:'Mrs Hale',hint:'The office was locked. Who held the two keys, and where were those keys?'},
    {t:'Tomas, the guard',hint:'Tomas carries a key. Ask the other phone where Tomas stood in the dark.'}],
   after:'Only two keys open the office. The guard was at the front door. Vera’s key was in Anton’s pocket from half past nine until ten.'},
  {a:[
    {label:'The empty frame',text:'The canvas was not cut. Four clips at the back of the frame were turned by hand and the painting was lifted out whole. Whoever did it knew this frame.'},
    {label:'Tomas, the guard',text:'“From ten o’clock I looked into every bag and under every coat that went out. No painting. The only one I waved through was the courier. He comes every week.”'}],
   b:[
    {label:'Found in the office',text:'Behind the filing cabinet: the wooden stretcher of Blue Hour, bare. The canvas has been taken off it, tack by tack.'},
    {label:'The courier’s slip',text:'10:05. Collected from the office: one cardboard tube, marked “drawings”. Booked this afternoon by A. Reiss. Deliver tonight.'}],
   q:'How did Blue Hour leave the gallery?',
   answers:[
    {t:'Under a guest’s coat',hint:'One of you has the guard’s word on coats and bags. And a painting on its stretcher is large.'},
    {t:'Rolled up in a tube, with the courier',right:true},
    {t:'Through a back door',hint:'Nobody mentions a back door. Tell each other what was found in the office, and what was collected from it.'},
    {t:'It never left. It is hidden in the office',hint:'The stretcher is still in the office. The canvas is not. What left the office at 10:05?'}],
   after:'A canvas off its stretcher rolls up as small as a poster. The tube was booked that afternoon. This was planned.'},
  {a:[
    {label:'A letter in Vera’s desk',text:'“Dear Ms Morel, we confirm the private sale of Blue Hour to our client for 90,000, to be collected after your opening. As agreed, the artist need not be told the price.”'},
    {label:'The gallery’s contract',text:'“The artist receives one half of the sale price of every work sold by the gallery.”'}],
   b:[
    {label:'Vera to Anton, last week',text:'“Blue Hour is sold. 20,000. Your half, 10,000, follows next month. Be happy, it is a good price for you.”'},
    {label:'Anton to Mrs Hale, 9:20 tonight',text:'“You will have it by midnight. My price, and no gallery.”'}],
   q:'Why was Blue Hour taken?',
   answers:[
    {t:'For the insurance money',hint:'Nobody mentions insurance. Each of you holds a price for Blue Hour. Say them out loud.'},
    {t:'Because Vera cheated Anton on the price',right:true},
    {t:'Because Mrs Hale could not bear to lose it',hint:'Mrs Hale was promised the painting. She had no need to take it herself.'},
    {t:'Because the guard needed money',hint:'Tomas never left the front door. Compare the two prices you hold.'}],
   after:'Sold for 90,000. Anton was told 20,000. His half should have been 45,000, and Vera meant to pay him 10,000.'},
  {a:[
    {label:'Mrs Hale, at the door, 10:30',text:'“I am going home. I am expecting a delivery tonight.”'}],
   b:[
    {label:'The back of the courier’s slip',text:'Deliver to: E. Hale, 14 Linden Road. Before midnight.'}],
   q:'Make your accusation. What happened to Blue Hour?',
   answers:[
    {t:'Vera hid her own painting to sell it twice',hint:'Vera had already sold it once, for a great deal. And she did not hold her key in the dark.'},
    {t:'Mrs Hale took it in the dark and carried it out herself',hint:'The guard looked under every coat. And Mrs Hale was waiting for a delivery.'},
    {t:'Anton took his own painting back and sent it to Mrs Hale in a tube',right:true},
    {t:'Tomas cut the lights and passed it to the courier',hint:'Three guests were talking to Tomas in the dark. Who booked the courier?'}],
   after:''}],
 ending:{label:'Case closed',text:'Anton Reiss painted Blue Hour and built its frame himself. When he learned what it had really sold for, he made a plan. He borrowed Vera’s key, pulled the fuse, and in four minutes of darkness lifted his painting out of the frame. In the office he took the canvas off its stretcher and rolled it into a tube. At 10:05 a courier carried it past the guard. Mrs Hale had her painting by midnight. Vera Morel had a visit from the police, about a letter in her desk.'}
},{
 id:'harrow-hall',name:'A Toast at Harrow Hall',kind:'Murder',minutes:25,
 intro:{label:'The case',text:'Harrow Hall, the sixtieth birthday of Sir Edmund Harrow. At half past nine he stands, raises his glass for the toast, drinks, and falls dead across the table. His doctor says it is his heart. His nephew telephones the police.'},
 people:{label:'Four people were close to him',log:[['Lady Clara','is his wife.'],['Julian Harrow','is his nephew and heir.'],['Dr Pryce','is his doctor and oldest friend.'],['Mrs Odell','has kept the house for thirty years.']]},
 chapters:[
  {a:[
    {label:'The police surgeon',text:'“Not his heart, whatever was said at the table. Cyanide. Once it is swallowed it kills within a minute or two.”'},
    {label:'The dinner',text:'Soup, fish and roast were served to all six at table from the same dishes. Nobody else is ill.'}],
   b:[
    {label:'The maid',text:'“The wine at dinner came from the same bottles for everyone. For the toast the others had champagne, all from one bottle. Sir Edmund never touches champagne. He had his port, from his own decanter.”'},
    {label:'The vicar, a guest',text:'“He was telling a long story before the toast. I do not think he ate or drank a thing for a quarter of an hour.”'}],
   q:'What carried the poison?',
   answers:[
    {t:'The soup',hint:'Everyone ate the soup. One of you knows how fast this poison works.'},
    {t:'The wine at dinner',hint:'The others drank that wine too. One of you knows how fast this poison works.'},
    {t:'The champagne',hint:'Ask the other phone who drank champagne, and who did not.'},
    {t:'The port',right:true}],
   after:'Cyanide, in the port. Only Sir Edmund drinks port. The poison was meant for him and nobody else.'},
  {a:[
    {label:'Mrs Odell',text:'“I filled the decanter from a new bottle at six o’clock, and tasted a drop, as I always do. Then I set it on the sideboard in the library.”'},
    {label:'The maid',text:'“At 9:25 I fetched the decanter from the library, carried it straight to the table and poured his glass in front of everybody. Nobody else touched it.”'}],
   b:[
    {label:'Julian Harrow',text:'“My uncle had a glass of port in the library at seven, before the gong. I watched him pour it from that decanter. He was as well as ever.”'},
    {label:'The house',text:'The library is across the hall from the dining room. Dinner began at half past seven. From then on the library stood empty, and its door was not locked.'}],
   q:'When was the poison put in the decanter?',
   answers:[
    {t:'Before six, in the bottle',hint:'Mrs Odell tasted it at six. One of you has her word.'},
    {t:'Between six and seven',hint:'Someone drank from that decanter at seven. Ask the other phone who.'},
    {t:'During dinner, in the library',right:true},
    {t:'At the table, as it was poured',hint:'One of you knows who poured it, and how many people were watching.'}],
   after:'The port was good at seven and deadly at 9:25. In between it stood in the library, while everyone was supposed to be at dinner.'},
  {a:[
    {label:'The vicar',text:'“Lady Clara sat beside me and did not leave her chair from the soup to the toast. Two men went out during dinner. Julian at a quarter past eight. The doctor at twenty to nine.”'},
    {label:'The maid',text:'“At a quarter past eight I was in the hall with the trays. Mr Julian took a telephone call there, two minutes, right in front of me. He never went near the library door.”'}],
   b:[
    {label:'The cook',text:'“Mrs Odell was down in the kitchen with me from the soup until the toast. At twenty to nine the maid was down here too, fetching the pudding.”'},
    {label:'Dr Pryce',text:'“I went out at twenty to nine for my pills. They were in my coat, in the hall. Five minutes, perhaps. I saw nobody.”'}],
   q:'Who could have reached the decanter unseen?',
   answers:[
    {t:'Lady Clara',hint:'One of you has the vicar’s word on Lady Clara.'},
    {t:'Julian Harrow',hint:'Julian did leave the table. Ask who was in the hall with him.'},
    {t:'Dr Pryce',right:true},
    {t:'Mrs Odell',hint:'One of you has the cook’s word. Where was Mrs Odell all through dinner?'}],
   after:'Julian was watched. Lady Clara and Mrs Odell never came near. For five minutes at twenty to nine the hall was empty, and the doctor was in it.'},
  {a:[
    {label:'Sir Edmund to his solicitor, Friday',text:'“Come on Monday and bring an accountant. 30,000 is gone from the hospital fund. Only two people can sign its cheques, and I am one of them. Say nothing to anyone yet.”'},
    {label:'In Sir Edmund’s desk',text:'Julian owed 8,000 at cards. Here is the receipt: paid in full by his uncle, last week.'}],
   b:[
    {label:'The rules of the hospital fund',text:'“Cheques are signed by either trustee: Sir Edmund Harrow or Dr Simon Pryce.”'},
    {label:'Lady Clara',text:'“At tea on Friday Edmund told me he had a nasty surprise coming for an old friend on Monday. He would not say more. Dr Pryce was just coming in with the cake.”'}],
   q:'Why did Sir Edmund have to die?',
   answers:[
    {t:'So the missing money would stay hidden',right:true},
    {t:'So Julian could pay his debts',hint:'One of you holds a receipt. Julian’s debts were already paid.'},
    {t:'So Lady Clara would have the house',hint:'Lady Clara never left her chair. One of you holds a letter about Monday. The other knows who can sign.'},
    {t:'Because Mrs Odell was to be sent away',hint:'Nobody says so. One of you holds a letter about Monday. The other knows who can sign.'}],
   after:'Two men could sign. One of them had just sent for an accountant. On Monday the other would have been found out.'},
  {a:[
    {label:'The gardener',text:'“Dr Pryce asked me for the key to the potting shed on Saturday. Wasps in his roof, he said. That is where I keep the cyanide for the nests.”'}],
   b:[
    {label:'The potting shed',text:'The tin of cyanide is on its shelf. The seal is broken. The gardener swears he has not opened it since the summer.'}],
   q:'Make your accusation. Who poisoned the port?',
   answers:[
    {t:'Julian, to inherit Harrow Hall',hint:'Julian was watched for the whole two minutes. And his debts were already paid.'},
    {t:'Dr Pryce, alone in the hall at twenty to nine',right:true},
    {t:'Lady Clara, before dinner began',hint:'The port was good at seven. And Lady Clara never left her chair.'},
    {t:'Mrs Odell, when she filled the decanter',hint:'She tasted it at six and he drank it at seven. And she was in the kitchen all through dinner.'}],
   after:''}],
 ending:{label:'Case closed',text:'Dr Simon Pryce had taken 30,000 from the hospital fund he shared with his oldest friend. On Friday he overheard that an accountant was coming on Monday. He took cyanide from the potting shed. At twenty to nine, with the hall empty, he crossed to the library and emptied it into the port only Sir Edmund drinks. When his friend fell, he bent over him and said it was his heart. He would have signed the certificate himself, if Julian had not picked up the telephone.'}
},{
 id:'night-express',name:'The Night Express',kind:'Murder',minutes:25,
 intro:{label:'The case',text:'The night express from Vienna to Paris. At six in the morning the conductor brings coffee to compartment 7 and finds Viktor Lazar, a diamond dealer, dead on the floor with a paper knife in his chest. The train has not stopped since midnight. The murderer is still on board.'},
 people:{label:'Four people knew him',log:[['Countess Orlova','travels in the next compartment.'],['Paul Brandt','is his business partner.'],['Miss Ada Finch','is his secretary.'],['Karl','is the sleeping car conductor.']]},
 chapters:[
  {a:[
    {label:'The conductor’s log',log:[['11:30','Number 7 rings for mineral water.'],['12:40','Number 7 rings again. Mr Brandt is in there, shouting. I see Mr Brandt out. Mr Lazar locks his door behind us.'],['6:00','I knock with his coffee. No answer. I open with my key.']]},
    {label:'A doctor among the passengers',text:'“I saw him at a quarter past six. He died between midnight and three. I cannot say closer than that.”'}],
   b:[
    {label:'Countess Orlova',text:'“I was woken twice. At half past twelve by two men quarrelling next door. And at twenty to two by something heavy falling against my wall. After that, not a sound.”'},
    {label:'Paul Brandt',text:'“Yes, I quarrelled with Viktor at half past twelve. About money. The conductor put me out. Viktor was alive when I left, and still shouting.”'}],
   q:'When did Viktor Lazar die?',
   answers:[
    {t:'About half past twelve, in the quarrel',hint:'One of you holds the conductor’s log. Who was alive at 12:40?'},
    {t:'About twenty to two',right:true},
    {t:'About half past two',hint:'Someone heard something through a wall. Ask the other phone when.'},
    {t:'About five, near dawn',hint:'One of you has a doctor’s word. Read it out.'}],
   after:'Alive at 12:40, when the conductor put Brandt out. Dead before three. And at twenty to two, something heavy fell.'},
  {a:[
    {label:'Mr Weiss, a passenger',text:'“Toothache. I sat on the folding seat in the corridor from midnight until morning. After the conductor and the angry gentleman came out of number 7, nobody opened that door until the coffee at six.”'},
    {label:'The window of number 7',text:'Shut, and latched on the inside. The frost on the glass is untouched.'}],
   b:[
    {label:'The second door',text:'Number 7 has a second door, into number 8. It has a bolt on each side. This morning both bolts are drawn back.'},
    {label:'The compartment',text:'Nothing in number 7 is overturned. Mr Lazar was stabbed from the front, standing, by someone he let come close.'}],
   q:'How did the murderer reach Mr Lazar?',
   answers:[
    {t:'By the door from the corridor',hint:'Someone sat awake in the corridor all night. Ask the other phone.'},
    {t:'Through the window',hint:'One of you knows the state of the window.'},
    {t:'By hiding in number 7 before midnight',hint:'Then how did the murderer get out again? Tell each other about the doors.'},
    {t:'Through the door from number 8',right:true}],
   after:'The corridor was watched and the window was frozen shut. That leaves the door into number 8. And Lazar drew back his own bolt: he let his visitor in.'},
  {a:[
    {label:'The booking list',log:[['6','Countess Orlova'],['7','Mr V. Lazar'],['8','Mr P. Brandt'],['9','Miss A. Finch']]},
    {label:'Paul Brandt',text:'“When Karl put me out I went straight to bed and slept until the shouting at six. I am a heavy sleeper, as long as I am not over the wheels.”'}],
   b:[
    {label:'Karl, the conductor',text:'“At Vienna Mr Brandt asked to change. Number 8 is over the wheels and he cannot sleep there. Miss Finch gave him her number 9 and took number 8. I never corrected the list.”'},
    {label:'Countess Orlova',text:'“I am in number 6. Between my compartment and his there is a wall and nothing else. No door.”'}],
   q:'Who slept in number 8, behind the unbolted door?',
   answers:[
    {t:'Countess Orlova',hint:'One of you knows which compartment is hers, and what lies between.'},
    {t:'Paul Brandt',hint:'The list says so. Ask the other phone whether the list is right.'},
    {t:'Miss Ada Finch',right:true},
    {t:'Karl, the conductor',hint:'Karl has no berth on the list. Read the list out, then ask what happened at Vienna.'}],
   after:'The list was wrong. Brandt slept in number 9. Behind the unbolted door, in number 8, was Miss Finch.'},
  {a:[
    {label:'In Miss Finch’s handbag',text:'A passport. The name in it is not Finch. It is Adele Fink, born in Prague.'},
    {label:'Mr Lazar’s case',text:'His diamonds, sealed in their packets, all there. Nothing was taken from number 7.'}],
   b:[
    {label:'A newspaper cutting, ten years old',text:'Folded in a book in number 8: “Jeweller Josef Fink goes to prison for the theft of the Orlov diamonds. He swears his partner, V. Lazar, took them.” In pencil beside it: “Father died in prison, March.”'},
    {label:'Countess Orlova',text:'“The Orlov diamonds were my mother’s. I have always believed Lazar stole them and let another man pay for it. But I am seventy years old, and I do not walk through walls.”'}],
   q:'Why was Viktor Lazar killed?',
   answers:[
    {t:'For the diamonds in his case',hint:'One of you knows what is still in his case.'},
    {t:'For what he did to Josef Fink',right:true},
    {t:'So Brandt would own the firm alone',hint:'Brandt slept in number 9, and the corridor was watched. Say the name in the passport out loud.'},
    {t:'For the Countess’s lost diamonds',hint:'The Countess has no door into number 7. One of you has a passport, the other a newspaper cutting.'}],
   after:'Ada Finch is Adele Fink. Her father went to prison for a theft he swore was Lazar’s, and he died there.'},
  {a:[
    {label:'Under the berth in number 8',text:'Miss Finch’s dressing gown, rolled up tight. The right sleeve is stained dark.'}],
   b:[
    {label:'The paper knife',text:'It is Mr Lazar’s own, from his writing case. Miss Finch opened his letters with it every morning.'}],
   q:'Make your accusation. Who killed Viktor Lazar?',
   answers:[
    {t:'Miss Finch came through the door from number 8',right:true},
    {t:'Brandt came back after the quarrel',hint:'Brandt slept in number 9. The man in the corridor saw nobody at Lazar’s door.'},
    {t:'The Countess took her revenge',hint:'Between number 6 and number 7 there is a wall and nothing else.'},
    {t:'Karl let himself in with his key to rob him',hint:'Nothing was taken. And the corridor was watched all night.'}],
   after:''}],
 ending:{label:'Case closed',text:'Ada Finch was born Adele Fink. Her father went to prison for stealing the Orlov diamonds, swearing to the end that his partner Viktor Lazar had taken them, and he died there. She became Lazar’s secretary to find proof. At Vienna, chance gave her the compartment next to his. At twenty to two she knocked on the door between them. He drew back his bolt. She asked him one question about her father, and he laughed. The paper knife lay on his writing case.'}
},{
 id:'closing-night',name:'Closing Night',kind:'Murder',minutes:25,
 intro:{label:'The case',text:'The Royal Theatre, the last night of the thriller Midnight Caller. In the final scene the heroine fires a pistol at the villain, as she has on forty nights. Tonight Lionel Crane does not get up again. Someone has changed the blank for a real bullet.'},
 people:{label:'Four people were backstage',log:[['Marian Vale','is the leading lady. She fired.'],['Dexter Shaw','is Crane’s understudy.'],['Rosa Crane','is his wife. She sells the tickets.'],['Mr Hobbs','is the props master. He loads the pistol.']]},
 chapters:[
  {a:[
    {label:'The stage manager’s book',log:[['7:00','Hobbs loads a blank. I check it.'],['8:10','Act 1. The pistol is fired. All well.'],['9:00','Interval. Hobbs loads a new blank. I check it myself. He lays the pistol on the props table.'],['10:05','The last scene. Marian fires. Lionel falls.']]},
    {label:'Mr Hobbs',text:'“After nine I did not touch the pistol again. I was needed under the stage.”'}],
   b:[
    {label:'Marian Vale',text:'“I came off at ten, took the pistol from the props table as I do every night, and walked straight back on. Five minutes later I fired. I did not open it. I have never opened it in my life.”'},
    {label:'The stagehand at the curtain',text:'“She picked it up and went straight on. I held the curtain for her. Half a minute, no more. Then she was in front of six hundred people until she fired.”'}],
   q:'When was the real bullet put in the pistol?',
   answers:[
    {t:'Before the show',hint:'The pistol was fired in Act 1. One of you knows how that went.'},
    {t:'In the interval',hint:'One of you holds the stage manager’s book. Read out nine o’clock.'},
    {t:'On stage, in Marian’s hand',hint:'Someone watched Marian carry it on. Ask the other phone.'},
    {t:'During Act 2, on the props table',right:true}],
   after:'A blank at nine, checked. A bullet at five past ten. In between, the pistol lay on the props table for an hour, in the dark of the wings.'},
  {a:[
    {label:'Dexter Shaw',text:'Dexter plays the policeman. He was on stage from 9:05 until 9:50. Then he was in the dressing room, where the dresser sewed up his torn sleeve while he wore it, until the shot.'},
    {label:'The stage door keeper',text:'“Mrs Crane shuts the box office at nine. At half past she comes through my door with a flask of tea for her husband and takes it to the wings. Every night, in her long grey coat. Tonight too.”'}],
   b:[
    {label:'The call sheet, Act 2',text:'On stage throughout: Marian Vale and Lionel Crane. Under the stage, working the trapdoor and the smoke: Mr Hobbs and two stagehands, from nine until the end.'},
    {label:'A stagehand',text:'“I saw one person at the props table in Act 2. From behind, in the dark. A long coat, and a flask in one hand. About half past nine. I thought nothing of it.”'}],
   q:'Who stood at the props table during Act 2?',
   answers:[
    {t:'Marian Vale',hint:'One of you has the call sheet. Where was Marian for the whole act?'},
    {t:'Rosa Crane',right:true},
    {t:'Dexter Shaw',hint:'Dexter has a part in the play. Ask the other phone where he was.'},
    {t:'Mr Hobbs',hint:'One of you has the call sheet. Where was Hobbs?'}],
   after:'Marian was on the stage and Hobbs was under it. Dexter was on stage, and then with the dresser. The figure with the flask was Rosa Crane.'},
  {a:[
    {label:'The pistol and the bullet',text:'The stage pistol is a real revolver, a .32. It fires blanks and bullets alike. The bullet that killed Lionel Crane is old army issue, stamped 1918.'},
    {label:'Hobbs’s tin',text:'Blanks only, bought new this month, counted every night and kept locked. Tonight’s count is right.'}],
   b:[
    {label:'At the Cranes’ flat',text:'In the desk: Lionel’s revolver from the war, a .32, and a box of cartridges stamped 1918. The box is made for twelve. It holds eleven.'},
    {label:'The keys',text:'The flat has two keys. Lionel had one in his pocket. Rosa has the other.'}],
   q:'Where did the bullet come from?',
   answers:[
    {t:'From Hobbs’s tin',hint:'One of you knows exactly what is in the tin.'},
    {t:'From a gun shop, bought new',hint:'One of you knows the year stamped on the bullet.'},
    {t:'From the desk in the Cranes’ flat',right:true},
    {t:'From the theatre’s own store',hint:'Nobody mentions one. Ask the other phone what was found in a desk.'}],
   after:'An army bullet from 1918, out of a box that is one short. It came from Lionel Crane’s own desk. Two people had a key to that flat, and one of them is dead.'},
  {a:[
    {label:'A letter in Lionel’s dressing room',text:'From a film company: “We confirm two berths to New York on Saturday, for Mr L. Crane and Miss M. Vale. Welcome to pictures.”'},
    {label:'The playbill',text:'“Midnight Caller. Final performance tonight.” From tomorrow there is no part left for an understudy to step into.'}],
   b:[
    {label:'The dresser',text:'“Mrs Crane found the steamer tickets in his coat last Sunday. I saw her read them. She put them back, buttoned the coat and said nothing to anyone.”'},
    {label:'Mr Hobbs',text:'“Lionel got me my first job, twenty years ago. With him gone I do not know who will hire me.”'}],
   q:'Why did Lionel Crane have to die?',
   answers:[
    {t:'So Dexter Shaw could have his part',hint:'One of you holds the playbill. What happens to the play after tonight?'},
    {t:'Because Marian wanted to be rid of him',hint:'One of you holds a letter about Saturday. Who was going with him?'},
    {t:'Because Hobbs bore him a grudge',hint:'Hobbs only loses by this death. One of you knows what was in Lionel’s coat.'},
    {t:'Because he was leaving his wife',right:true}],
   after:'On Saturday Lionel Crane was sailing to New York with Marian Vale. His wife had known for a week, and had said nothing.'},
  {a:[
    {label:'In Rosa Crane’s coat pocket',text:'One blank cartridge, unfired, of the kind Hobbs loads.'}],
   b:[
    {label:'Mr Hobbs',text:'“My blank was gone from the pistol. Whoever put the bullet in took my blank out, and carried it away.”'}],
   q:'Make your accusation. Who killed Lionel Crane?',
   answers:[
    {t:'Hobbs loaded a real bullet',hint:'The stage manager checked at nine: a blank. And Hobbs keeps no real bullets.'},
    {t:'Marian Vale knew what she was firing',hint:'Marian never opened the pistol. And on Saturday she was sailing with him.'},
    {t:'Rosa Crane changed the blank for a bullet from home',right:true},
    {t:'Dexter Shaw changed the blank to get the part',hint:'Dexter was on stage, then with the dresser. And the play closed tonight.'}],
   after:''}],
 ending:{label:'Case closed',text:'For twenty years Rosa Crane sold the tickets while her husband took the bows. Last Sunday she found two steamer tickets in his coat. She took one cartridge from the box in his desk. On closing night she carried his flask of tea to the wings as always, stood at the props table in the dark, and changed the blank for the bullet. Then she walked back to the front of the house and let Marian Vale do the rest.'}
}];
