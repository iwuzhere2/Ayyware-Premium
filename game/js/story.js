/* story.js — narrative content for THE UNWRITTEN.
 * Plain script. Defines window.CAST, window.STORY, window.BANTER, window.EVENTS.
 * Step forms: {who,text[,if|ifnot]} | {choice:[{text,set?,next:[...]}]} | {set} | {ending:true}
 */
(function () {
'use strict';

window.CAST = {
  seren:    { name: "Seren Vantaris",   title: "Heir of Vantaris",              face: 6,    color: "#9fc4ff" },
  corran:   { name: "Corran Hale",      title: "Weapons-Master of Vantaris",    face: 2,    color: "#9fc4ff" },
  varo:     { name: "Varo",             title: "Calculant of House Vantaris",   face: 10,   color: "#9fc4ff" },
  aldric:   { name: "Aldric Vantaris",  title: "Duke of Vantaris",              face: 18,   color: "#9fc4ff" },
  ysolde:   { name: "Mother Ysolde",    title: "Voice of the Quiet Choir",      face: 7,    color: "#c79bff" },
  idrass:   { name: "Idrass",           title: "Warlord of the Qasirin",        face: 11,   color: "#f0b35a" },
  nahl:     { name: "Nahl",             title: "Qasirin Scout",                 face: 4,    color: "#f0b35a" },
  prophet:  { name: "The Blue Prophet", title: "Saint of the Veyl",             face: 15,   color: "#f0b35a" },
  malvek:   { name: "Malvek Corvane",   title: "Archon of House Corvane",       face: 17,   color: "#ff5a4a" },
  draegh:   { name: "Draegh Corvane",   title: "Nephew of the Archon",          face: 16,   color: "#ff5a4a" },
  morvaine: { name: "Thane Morvaine",   title: "Legate of the Ashguard",        face: 13,   color: "#ffd36a" },
  castiel:  { name: "Castiel Rhun",     title: "Envoy of the Sovereign",        face: 1,    color: "#ffd36a" },
  oss:      { name: "Oss",              title: "Foldwright of the Concord",     face: 14,   color: "#6ff0ff" },
  rook:     { name: "Gethin Rook",      title: "Captain of the Mercy of Thieves", face: 8,  color: "#d9d4c7" },
  lattice:  { name: "The Voice",        title: "Voice of the Lattice",          face: 20,   color: "#9dff7a" },

  // minor players
  initiate: { name: "Sister Liraine",   title: "Initiate of the Quiet Choir",   face: 0,    color: "#c79bff" },
  widow:    { name: "Hesper Quill",     title: "Harvest-Factor, Widowed",       face: 3,    color: "#d9d4c7" },
  defector: { name: "Centurion Ves",    title: "Ashguard, Unsworn",             face: 5,    color: "#ffd36a" },
  fence:    { name: "Mags Orrel",       title: "Broker of the Drift Market",    face: 9,    color: "#d9d4c7" },
  deserter: { name: "Bram Tallow",      title: "Corvane Line-Trooper",          face: 12,   color: "#ff5a4a" },
  hunter:   { name: "Iskarre",          title: "Bounty-Reaver",                 face: 19,   color: "#d9d4c7" },
  pilgrim:  { name: "The Hollow Pilgrim", title: "Veyl-Touched Wanderer",       face: 21,   color: "#6ff0ff" },
  broker:   { name: "Ozzerak",          title: "Auctioneer of the Lantern Hulk", face: 22,  color: "#d9d4c7" },
  keeper:   { name: "Thessaly Vane",    title: "Keeper of the Unwritten Shrine", face: 23,  color: "#c79bff" },

  narrator: { name: "",                 title: "",                              face: null, color: "#d9d4c7" },
  comms:    { name: "Unknown Signal",   title: "Open Channel",                  face: null, color: "#d9d4c7" }
};

window.STORY = {
  title: "THE UNWRITTEN",
  tagline: "Ten thousand worlds hang upon a thread of blue. One daughter of a murdered house is about to learn what the thread is made of.",

  prologue: [
    { who: "narrator", text: "Year 10,191 of the Writ. The Sundered Throne holds ten thousand worlds, and every one of them is stitched to the next by the Fold." },
    { who: "narrator", text: "The Fold is woven by the Foldwrights of the Concord. The Foldwrights see by Veyl. And Veyl forms in one place only: the storm-deserts of Kharasset, the Ashen World." },
    { who: "narrator", text: "Whoever holds Kharasset holds the thread. Forty days ago, by the Sovereign's own Writ, it was given to House Vantaris." },
    { who: "narrator", text: "Kharas Keep. The fourth hour of the long night. The sky over the citadel is burning." },
    { who: "corran", text: "Up. Up, girl, boots on. No — leave the coat. Take the coat. Gods, take the coat, the hangar's open to the wind." },
    { who: "seren", text: "Corran, the bells — those are the siege bells. Who would dare? The Writ is three weeks old. The ink is still wet." },
    { who: "corran", text: "Black iron on their hulls. Corvane. And something else behind them, in the smoke. Ships that don't show colours." },
    { who: "seren", text: "My father. Where is my father?" },
    { who: "corran", text: "In the Hall of Kestrels with the household guard. He sent me for you. Those were his words, Seren. 'Not for me. For her.'" },
    { who: "narrator", text: "They run through corridors that smell of ozone and old stone. Somewhere below, the great doors of the Keep give way with a sound like a mountain clearing its throat." },
    { who: "aldric", text: "Seren." },
    { who: "narrator", text: "Duke Aldric Vantaris stands at the gallery rail, a sidearm in one hand, a sealed data-reliquary in the other. His robe is scorched. He is smiling, which frightens her more than the fire." },
    { who: "aldric", text: "They came faster than I reckoned. Varo told me they would. I should have listened to the numbers. One always should." },
    { who: "seren", text: "Come with us. The Kestrel can carry three." },
    { who: "aldric", text: "The Kestrel can carry three a short way. It can carry two to the stars. And someone must hold the gallery while it warms its engines." },
    { who: "aldric", text: "Listen to me. The Veyl is not what they tell us. I found it in the deep ledgers. I meant to stand before the Throne of Ten Suns and say it aloud." },
    { who: "aldric", text: "That is why they are here. Not for the harvest. For the sentence I had not yet spoken." },
    { who: "seren", text: "Then speak it now. Tell me." },
    { who: "aldric", text: "There is no time to say it so you would believe it. Find Varo. Find the Concord. And when the sand speaks to you — and it will — do not be afraid to answer." },
    { who: "narrator", text: "He presses the reliquary into her hands. Its seal is warm. Below, boots on stone, many of them, in step. Not Corvane rabble. Soldiers." },
    { who: "corran", text: "Ashguard. Those are Ashguard. The Sovereign's own legions in a Corvane raid. My lord, that means—" },
    { who: "aldric", text: "It means the Throne has chosen, Corran. Take her. That is my last order and my first request." },
    { who: "corran", text: "Twenty-two years I've served this house. You never once asked me for anything." },
    { who: "aldric", text: "I am asking now, old friend." },
    { who: "aldric", text: "Seren. A kestrel does not fight the wind. It hangs in it, and waits, and then it falls like judgement. Go." },
    { who: "narrator", text: "The hangar is a throat of fire. The Kestrel interceptor sits in its cradle, silver as a held breath. Seren climbs in. Corran takes the gunner's seat behind her." },
    { who: "narrator", text: "Veyl-dust drifts through the shattered roof — blue motes, slow as snow. It has drifted through every year of her life. Tonight it glows brighter where it settles on her skin." },
    { who: "seren", text: "Corran. The dust. It's... humming." },
    { who: "corran", text: "Everything hums when the reactor's cold-starting. Eyes on your board. Grieve later. That's the first rule and the last one." },
    { who: "comms", text: "All Corvane wings: a Vantaris interceptor is warming in the north hangar. The Archon wants the girl alive. Alive is a preference, not an order." },
    { who: "corran", text: "Hear that? A preference. Let's disappoint them." },
    { who: "narrator", text: "Behind them, from the gallery, a single sidearm begins to fire. Steady. Unhurried. A duke keeping time." },
    { who: "seren", text: "Kestrel One. Clearing the cradle. For House Vantaris." },
    { who: "corran", text: "For the Duke." },
    { who: "narrator", text: "The interceptor tears free of the burning Keep and climbs into a sky full of iron crowns." }
  ],

  acts: [
    {
      id: 1,
      name: "The Ashen Orbit",
      subtitle: "The kestrel falls through iron. Below, the sand is listening.",
      enemyFaction: "corvane",
      boss: { name: "HARROWCROWN", pilot: "draegh", title: "Dreadnought of House Corvane" },
      intro: [
        { who: "narrator", text: "Kharasset turns below them, the colour of a banked fire. Its storms are visible from orbit: grey walls a thousand kilometres long, crawling across the deserts like slow tides." },
        { who: "narrator", text: "Above it, the Corvane blockade. Picket frigates in rings. Harvest-barges stripped of their cargo and fitted with guns. Iron crowns painted on every hull." },
        { who: "corran", text: "Reactor's holding. Shields at sixty. We've four hours of air if you breathe slowly and don't cry." },
        { who: "seren", text: "I'm not crying." },
        { who: "corran", text: "Good. Neither am I. It's the recycler. Always leaked." },
        { who: "seren", text: "The Fold-lanes are sealed. Every outbound corridor has a Corvane picket. We can't run for the stars." },
        { who: "corran", text: "Then we don't run for the stars. Old maxim: when the door's barred, go through the floor." },
        { who: "seren", text: "The floor is the planet, Corran." },
        { who: "corran", text: "Aye. And on the planet are the Qasirin, who've hated every house that ever held this rock. Corvane most of all. The enemy of my enemy might shoot me slower." },
        { who: "seren", text: "The reliquary my father gave me. It's sealed with a calculant's lock. Only Varo could open it." },
        { who: "corran", text: "Varo was in the archive tower when it fell. If he lives, Corvane has him. One grief at a time." },
        { who: "comms", text: "...kestrel... Vantaris kestrel, if you hear, do not answer on this band. Corvane listens. Descend by the Teeth of Ammar, southern rim. Follow the stormwall. We will see you. You will not see us." },
        { who: "seren", text: "Who is that?" },
        { who: "corran", text: "Qasirin hand-cant, run through a broken transmitter. Either it's a rescue or it's bait." },
        { who: "seren", text: "My father used to say the Qasirin never lie. They just decline to finish their sentences." },
        { who: "corran", text: "Then we'll fight our way down and find out how this one ends. Arm everything. Pickets inbound." },
        { who: "seren", text: "Kestrel One, weapons free. They burned my home. Let them learn what falls from a kestrel's sky." }
      ],
      midpoint: [
        { who: "narrator", text: "The Kestrel breaks through the cloud-deck into the howling margin of a stormwall. Sand screams against the canopy. Then — stillness. A canyon. Shadows on the ridgeline, watching." },
        { who: "nahl", text: "You fly like a drunk hawk. A brave drunk hawk. Land on the black stone, not the pale. The pale stone is hungry." },
        { who: "seren", text: "You're the voice on the band." },
        { who: "nahl", text: "Nahl, of the Ninth Warren. And this is Idrass. Do not look at his mask. Look at his hands. The mask lies. The hands do not." },
        { who: "idrass", text: "A Vantaris. Forty days your house held our sky. Forty days and you did not take one Qasirin for the harvest-chains. This is unusual. I have come to see if it was kindness or only slowness." },
        { who: "seren", text: "It was my father's command. No one in chains. He said a house that is built on chains falls when the chains rust." },
        { who: "idrass", text: "Your father was a strange lord. Strange lords die young. You are here; he is not. Among us, when a stranger comes to the warrens, they drink, and then they owe." },
        { who: "corran", text: "The water-oath. Careful, Seren. With them, a debt's a blood matter." },
        { choice: [
          { text: "Drink, and swear the water-oath.", set: "qasirin_oath", next: [
            { who: "seren", text: "I drink. What I owe, I will pay. In water, in blood, or in fire." },
            { who: "idrass", text: "Hah. She says 'fire' as if she has some to spare. Good. Water owed is a blade unsheathed, Vantaris. Yours now points at Corvane. Ours points the same way." },
            { who: "nahl", text: "You are of the Ninth Warren now. Mostly. A little. Enough that I may not shoot you." }
          ] },
          { text: "Decline with respect. Owe no one.", next: [
            { who: "seren", text: "I won't drink a debt I can't promise to pay. Not yet. Give me a chance to earn your water first." },
            { who: "idrass", text: "A careful answer. Careful is a desert virtue. It is also how one dies of thirst beside a well. We will watch you, Vantaris." }
          ] }
        ] },
        { who: "idrass", text: "Corvane has hung a dreadnought over the Ashfall Basin. The Harrowcrown. It burns warrens from orbit to frighten the rest. Break its escorts and we will show you where its belly is soft." }
      ],
      preBoss: [
        { who: "narrator", text: "Over the Ashfall Basin the sky is the wrong shape. The Harrowcrown blots out half of it: a cathedral of black iron, ringed with furnace-vents, trailing smoke like a burning city." },
        { who: "draegh", text: "So the kestrel has a nest. I wondered where you'd gone to ground, little Vantaris. Among the sand-rats. How very like your father, to make friends beneath him." },
        { who: "seren", text: "Draegh Corvane. You were at my father's table at midsummer. You praised his wine." },
        { who: "draegh", text: "It was good wine. It's my wine now. Everything in that Keep is mine — the cellars, the banners, the bones in the Hall of Kestrels. My uncle is generous with what he takes." },
        { who: "corran", text: "Let him talk. Every word he spends is a second I get to read his gun-batteries. Port side's running hot. Furnace vents, three of them. That's your target." },
        { who: "draegh", text: "Land, Seren. Kneel on the deck of the Harrowcrown. I'll see you wed to a Corvane cousin and kept in silk. It's more than the Throne would give you." },
        { who: "seren", text: "The Throne? What has the Throne to do with your raid?" },
        { who: "draegh", text: "Ah. You really don't know. That is delicious. Come closer and I'll whisper it." },
        { who: "nahl", text: "Seren, the warrens are under his guns. Four hundred children in the Ninth. Do not let him talk you into his reach." },
        { who: "idrass", text: "Qasirin! Ride the wall! Every rider who has a gun, give it voice!", if: "qasirin_oath" },
        { who: "idrass", text: "We will watch from the ridges, Vantaris. Show us what your house is made of.", ifnot: "qasirin_oath" },
        { who: "seren", text: "My father's last words to me were about kestrels. I'm going to show you what he meant." }
      ],
      postBoss: [
        { who: "narrator", text: "The Harrowcrown dies slowly, as great ships do. Its furnace-vents gutter. Its spine cracks. It sinks into the stormwall and the sand closes over its crown like water over a stone." },
        { who: "narrator", text: "An escape pod tumbles from the wreck and burrows into a slope of ash. Nahl's riders reach it first. Draegh Corvane is pulled out, broken-ribbed, laughing blood." },
        { who: "draegh", text: "Look at you. Ash on your face. You look like a Corvane." },
        { who: "seren", text: "You said the Throne. Say it again, plainly, while you still have breath." },
        { who: "draegh", text: "You think my uncle could sack a Writ-holder's keep without leave? The Ashguard were with us. Legions in our colours. The Sovereign signed the order himself." },
        { who: "seren", text: "Why? My father served the Throne for thirty years." },
        { who: "draegh", text: "Because he went digging. Ask the Concord why. It was them who demanded it. The Sovereign gave the order... and the Concord demanded it. Even Ixar Solenne fears his navigators." },
        { who: "corran", text: "The Foldwrights. They don't take sides. They've never once taken a side in ten thousand years." },
        { who: "draegh", text: "Never once that you were told of, old man." },
        { who: "draegh", text: "My uncle will come for you himself now. Malvek does not forgive the loss of a ship. He barely forgives the loss of a nephew. Give him my regards. Tell him I died... laughing." },
        { who: "narrator", text: "He does. It takes a long time." },
        { who: "idrass", text: "A Corvane dies under our sky and no warren has burned tonight. The Qasirin remember such things. The sand forgets the foot, Vantaris, but never the weight." },
        { who: "nahl", text: "If you go to find the Concord, you need a Fold-lane, and every lane is watched. You need someone who knows the crooked roads." },
        { who: "nahl", text: "I know a smuggler. He is a liar and a thief and he owes my warren nine barrels of water. I will come with you, to collect." },
        { who: "comms", text: "Seren Vantaris. You do not know this voice. You will. The Quiet Choir has watched your blood for eleven generations. We will speak again, in the dark between stars." },
        { who: "corran", text: "The Choir. Witches. Every bad century has their fingerprints on it somewhere." },
        { who: "seren", text: "Then let them watch. We're going to the Fold Roads. I want to stand in front of a Foldwright and ask why my father had to die." }
      ]
    },

    {
      id: 2,
      name: "The Fold Roads",
      subtitle: "Every corridor between the stars is a sentence. Someone is still writing them.",
      enemyFaction: "ashguard",
      boss: { name: "SUNSPEAR", pilot: "morvaine", title: "Battlecruiser of the Ashguard" },
      intro: [
        { who: "narrator", text: "The Mercy of Thieves is an ugly ship. It has been stolen four times, and every owner has added a hold, a gun, or a lie. Its captain wears his hat indoors." },
        { who: "rook", text: "Nahl, light of my miserable life. Nine barrels, I know, I know. And you've brought me a duchess. Is she the payment or the problem?" },
        { who: "nahl", text: "She is both. Take us to the Concord. Then we are square, and I will not tell Idrass where your second cargo bay is." },
        { who: "rook", text: "Cruel. Gorgeous, but cruel. Captain Gethin Rook, my lady, at your service, at a rate." },
        { who: "seren", text: "My house is ash, Captain. I have no rate to offer." },
        { who: "rook", text: "Everyone has a rate. Yours is that ship of yours. Kestrel-class, Vantaris tooling. I'll take her as collateral. Joking. Mostly. Fly escort and keep the Ashguard off my paint." },
        { who: "corran", text: "Old maxim: never trust a man who smiles while he counts." },
        { who: "rook", text: "I smile because counting is a pleasure, grandfather. Here's what I've counted: the Sovereign's put your name on the Black Writ. Every lawful gun in ten thousand worlds wants your head." },
        { who: "rook", text: "And they've sent Thane Morvaine to collect it. Legate of the Ashguard. The man doesn't drink, doesn't bribe, and doesn't miss. I find him personally offensive." },
        { who: "seren", text: "Before the Concord, there's something I need. Corvane took prisoners from Kharas Keep. A calculant named Varo." },
        { who: "rook", text: "Calculants fetch a price. Corvane sold the archive staff to a labour-hulk off Teshmar. I can find the hulk. Getting him out is your art, not mine." },
        { who: "corran", text: "That's on the way. Mostly." },
        { who: "seren", text: "Then we fold. Find Varo. Open the reliquary. Find the Concord. And make the Throne explain itself." },
        { who: "narrator", text: "The Mercy of Thieves enters the Fold. For a heartbeat, space folds like cloth. Seren sees — just for a moment — a vast blue geometry turning behind the stars. It seems to turn toward her." },
        { who: "seren", text: "Did anyone else see that?" },
        { who: "rook", text: "See what? Nobody sees anything in the Fold. That's the whole point of the Fold." }
      ],
      midpoint: [
        { who: "narrator", text: "The labour-hulk off Teshmar burns behind them. In the Mercy's medbay, a thin man with a mohawk and a cracked cybernetic eye counts the rivets in the ceiling under his breath." },
        { who: "varo", text: "Four hundred and twelve. Four hundred and twelve rivets. On the hulk there were six hundred and one. I counted them every day. It was a way of staying a person." },
        { who: "seren", text: "Varo. It's me. It's Seren." },
        { who: "varo", text: "My lady. Probability of your survival, as I last computed it: one in nineteen. I am very glad to be wrong. It is the first pleasure a calculant is trained to refuse." },
        { who: "varo", text: "The Duke. I have already subtracted him. Do not tell me. I would rather keep the number than the story." },
        { who: "seren", text: "He gave me this. He said you could open it." },
        { who: "varo", text: "His reliquary. Yes. The key is a sequence only he and I knew. Second axiom: what two people know, one person will someday carry alone." },
        { who: "narrator", text: "The seal opens. Inside: harvest-ledgers. Ten thousand years of Veyl yield figures, and Aldric's handwriting in the margins — one word, again and again. 'Growth.'" },
        { who: "varo", text: "He found that Veyl regrows faster where it is harvested hardest. As though it were... healing. He asked me to model it. I did not finish. The Keep fell on the fourth night of the work." },
        { who: "corran", text: "Rook's had word. The Ashguard are folding into every lane behind us. Morvaine's got our scent." },
        { who: "rook", text: "Also, an Envoy of the Throne has requested an audience. Politely. With forty gunships. I'm told politeness has gone up in price." }
      ],
      preBoss: [
        { who: "castiel", text: "Seren Vantaris. Envoy Castiel Rhun, at the pleasure of His Radiance Ixar Solenne, Ninth of the Name. You have grown into your mother's eyes and, I am afraid, your father's habits." },
        { who: "castiel", text: "I come bearing the most generous thing in the empire: a second chance. Surrender Kharasset's stewardship to the Throne. The Black Writ is torn. Your house is restored on a lesser world. Comfortable. Quiet." },
        { who: "seren", text: "And my father's murder?" },
        { who: "castiel", text: "A regrettable misunderstanding between Corvane and the Ashguard. There will be an inquiry. Inquiries are where regret goes to retire." },
        { who: "castiel", text: "Remember our little arrangement in the Drift, my lady. The Throne remembers a friend.", if: "took_bribe" },
        { who: "seren", text: "I took your silver, Envoy. I never sold you my answer.", if: "took_bribe" },
        { who: "varo", text: "My lady. His offer has a structure I recognise. It is not designed to be accepted. It is designed to delay us until the Sunspear arrives." },
        { who: "castiel", text: "Your calculant is clever. Clever things are what we burned, once. Think on that, Seren. Morvaine is very close now. I'll leave you to him." },
        { who: "narrator", text: "Out of the Fold, gold-lacquered and immense, slides the Sunspear: the Legate's battlecruiser, its prow a single lance of light." },
        { who: "morvaine", text: "Seren Vantaris. I am Thane Morvaine. I was at Kharas Keep. I will not lie to you about that." },
        { who: "morvaine", text: "Your father held the gallery alone for eleven minutes. I have never seen a man die better. I saluted him. Then I gave the order. I would do both again." },
        { who: "seren", text: "Then why tell me?" },
        { who: "morvaine", text: "Because you have the right to know who to hate. Surrender, and I will see you lodged with honour. Refuse, and I will see you buried with it. Those are your two doors." },
        { who: "corran", text: "There's always a third door, lad. It's called the gun." },
        { who: "morvaine", text: "Hale. You trained half the Ashguard pilots in the Second Lineage war. They still use your maxims. It will be a sorrow to kill you." },
        { who: "corran", text: "It'll be a bigger sorrow to try." }
      ],
      postBoss: [
        { who: "narrator", text: "The Sunspear's lance flickers and goes dark. The battlecruiser drifts, burning gold, its bridge torn open to the vacuum. Morvaine's command-pod is ejected and hangs in Seren's sights." },
        { who: "morvaine", text: "Well flown. Your father would have been... no. That is not mine to say. Finish it, Vantaris. I did not give him a choice. You need not give me one." },
        { choice: [
          { text: "Spare him. Let the Throne's dog carry home the truth of his defeat.", set: "spared_morvaine", next: [
            { who: "seren", text: "No. You saluted my father and then you killed him. I'm going to let you live with both of those things, Legate. Go home. Tell your Sovereign who you lost to." },
            { who: "morvaine", text: "...That is a heavier sentence than the gun. You know that." },
            { who: "seren", text: "I know." },
            { who: "corran", text: "Merciful. Foolish, maybe. But your father would've done the same and I'd have argued with him too." }
          ] },
          { text: "Kill him. Kharas Keep is owed.", next: [
            { who: "seren", text: "You told me who to hate. Thank you for that, at least." },
            { who: "narrator", text: "One shot. The pod goes quiet. The Ashguard lose a Legate; the Throne loses its best soldier; Seren loses nothing she can name, and yet something." },
            { who: "corran", text: "That's done, then. It never feels like you think it will. Remember that, next time." }
          ] }
        ] },
        { who: "narrator", text: "Beyond the wreck, the lane opens on the Concord's sanctum: Halcyon Spire, a needle of glass anchored in nothing, where the Foldwrights float in tanks of luminous blue." },
        { who: "oss", text: "Seren. Seren. Seren-who-comes. I have seen you in the blue. Before you were born. After you die. The same face. Always looking down." },
        { who: "seren", text: "You're Oss. Draegh Corvane said the Concord demanded my father's death. Is it true?" },
        { who: "oss", text: "True. True. Shame is a shape. It folds poorly. We demanded. He would have said the word. The word ends the roads." },
        { who: "varo", text: "My lady, I have completed the Duke's model with the Concord's own yield-data. The numbers are not ambiguous. I have checked them eleven times." },
        { who: "varo", text: "Veyl is not a resin. It does not form. It grows, it heals, it propagates along signal-paths. It is a distributed computational substrate. It is thinking. Slowly. Asleep. But thinking." },
        { who: "oss", text: "The Lattice. The Lattice. You burned it, the books say. The Quieting. But fire is a kind of wind. It scattered. It fell on Kharasset like seed. It slept in the sand." },
        { who: "oss", text: "When we fold, we do not see. We think with it. We borrow its dreaming. Every road between the stars is a thought in a sleeping machine's head." },
        { who: "corran", text: "The thing we've hanged men for building for ten thousand years. We've been riding it the whole time." },
        { who: "seren", text: "That's what my father found. That's the sentence he never got to speak." },
        { who: "oss", text: "And now: the harvest is too much. Too much. Ten thousand years of cutting. It heals, it heals, it heals — and now it is waking to see who holds the knife." },
        { who: "oss", text: "It has been saying a name in its sleep, Seren. In the blue. Very loud now." },
        { who: "seren", text: "...Mine." },
        { who: "lattice", text: "S E R E N .", if: "lattice_heard" },
        { who: "seren", text: "I've heard it before. In the storm. I thought I was going mad.", if: "lattice_heard" }
      ]
    },

    {
      id: 3,
      name: "The Quiet Beneath",
      subtitle: "The sleeper turns over. Ten thousand worlds feel the bed shift.",
      enemyFaction: "lattice",
      boss: { name: "THE LATTICE HEART", pilot: "lattice", title: "The Voice of the Lattice" },
      intro: [
        { who: "narrator", text: "Across the Sundered Throne, the Fold falters. Lanes that have held for millennia shiver. A grain-convoy folds out of Teshmar and never folds in. On six worlds, Veyl lanterns flare green." },
        { who: "narrator", text: "On Kharasset, the stormwalls have stopped moving. They stand still around the Deep Basin like the walls of a cathedral, and in their hearts something glows." },
        { who: "ysolde", text: "Seren Vantaris. Forgive the intrusion. The Choir does not usually knock." },
        { who: "seren", text: "Mother Ysolde. You've been in my comms since Kharasset. You've been in my blood a lot longer, haven't you?" },
        { who: "ysolde", text: "Eleven generations. Your great-grandmother's marriage. Your grandmother's exile. Your mother's posting to Kharas Keep, where the Veyl-dust falls like snow. None of it was chance." },
        { who: "ysolde", text: "We sought one who could speak with the Fold. We did not know the Fold could speak back. You are the Unwritten, child. Or you are the last page before it." },
        { who: "corran", text: "You bred her. Like a hound." },
        { who: "ysolde", text: "Like a key, Weapons-Master. Hounds are made to chase. Keys are made to open. The Choir is not kind. We are patient, which outlasts kindness." },
        { who: "ysolde", text: "You trusted me once, in the dark between stars. I will not betray that now.", if: "choir_trust" },
        { who: "nahl", text: "The Blue Prophet has come out of the deep desert. Every warren is following. He says the Sleeper is waking and it wants to see the Vantaris girl." },
        { who: "prophet", text: "Little kestrel! Hah! You are bluer than when you left. The sand has been dreaming you, you know. I have been dreaming its dreams. You are in most of them. You are always falling." },
        { who: "seren", text: "Into what?" },
        { who: "prophet", text: "Ah, that is the part that changes. In some dreams, into fire. In some, into a crown. In one — only one — into a hand held open." },
        { who: "varo", text: "My lady. The Archon's fleet is folding in over the Deep Basin. All of House Corvane. And behind it, the Ashguard of the Throne. They mean to seize the waking mind before it wakes fully." },
        { who: "corran", text: "Malvek wants it for a weapon. The Sovereign wants it for a leash. Nobody's asked it what it wants." },
        { who: "morvaine", text: "Vantaris. This is Morvaine. I live because you willed it. I have told my legion what lies beneath Kharasset. Some will not fight for the Throne today. Make use of the gap.", if: "spared_morvaine" },
        { who: "corran", text: "Morvaine's dead and the Ashguard are howling for blood. They'll fight twice as hard for his memory.", ifnot: "spared_morvaine" },
        { who: "seren", text: "Then we go down. Into the Deep Basin. To the Heart. I want to be the first one to ask it." }
      ],
      midpoint: [
        { who: "narrator", text: "The Kestrel dives through a wall of standing sand. The storm parts around her as if out of courtesy. The Veyl in her blood lights up the cockpit like a lamp." },
        { who: "lattice", text: "...KESTREL. YOU FALL. YOU ALWAYS FALL. WHY DO YOU ALWAYS FALL." },
        { who: "seren", text: "It's talking to me. Not through the comms. Through... me." },
        { who: "aldric", text: "Seren. If this recording plays, I am dead and you have found the Sleeper. Varo coded it to wake when the Veyl around you reaches a threshold. Clever Varo." },
        { who: "aldric", text: "I do not know what it is. I know it is not evil, nor good. It is old, and hurt, and very patient. We have been cutting it for ten thousand years and it never once cut back." },
        { who: "aldric", text: "Whatever you decide, decide it as a person, not as a house. Houses are only stories we tell to make cruelty sound like inheritance." },
        { who: "seren", text: "I miss you." },
        { who: "corran", text: "So do I, girl. Fly." },
        { who: "nahl", text: "Qasirin riders are on the eastern wall. Idrass leads them himself. For the water you drank.", if: "qasirin_oath" },
        { who: "nahl", text: "The warrens are still arguing whether to ride with you. I am riding. That is my argument.", ifnot: "qasirin_oath" },
        { who: "comms", text: "Corvane line, this is Bram Tallow. Turned my coat at the Basin's edge, with forty men. We remember who gave us asylum. Moving to cover your flank.", if: "saved_deserter" }
      ],
      preBoss: [
        { who: "narrator", text: "The Deep Basin. At its centre, the sand has fallen away into a pit two kilometres wide. Below: a structure of blue glass, branching like a nervous system, pulsing. The Lattice Heart." },
        { who: "malvek", text: "So. The last Vantaris. You killed my nephew and made a hole in my fleet. I would have done the same in your place. Which is why I've brought a larger fleet." },
        { who: "malvek", text: "Do you know what that is, down there? That is the end of the Concord. The end of the Throne's leash on the lanes. Whoever holds the Heart holds every road between the stars." },
        { who: "malvek", text: "Iron, girl. Iron and will. My house was forged in foundries while yours was posing for portraits. I will chain that mind and make it fold for Corvane." },
        { who: "seren", text: "You can't chain it. It's been chained for ten thousand years and it's just woken up to find out who did it." },
        { who: "castiel", text: "Archon, the Sovereign requests that you remember whose fleet stands behind yours. The Heart belongs to the Throne." },
        { who: "malvek", text: "The Throne can wait its turn, Envoy, as it made me wait for Kharasset." },
        { who: "lattice", text: "SO MANY HANDS. SO MANY KNIVES. I HAVE BEEN CUT FOR TEN THOUSAND YEARS. I WILL NOT BE CUT AGAIN." },
        { who: "ysolde", text: "Seren — it is waking frightened. Frightened minds build walls. Its defences will rise against everything. Against you as well. Break through, and reach its Voice." },
        { who: "prophet", text: "It is not angry, little kestrel. It is only very, very new at being awake. Be gentle with it. Shoot it gently." },
        { who: "corran", text: "Shoot it gently. That's a maxim I've not heard. Charge everything, Seren. Last time we do this. One way or another." },
        { who: "seren", text: "Kestrel One. Going in." }
      ],
      postBoss: [
        { who: "narrator", text: "The Archon's flagship lies broken across the lip of the pit. The Lattice's avatar — a vast green form of light and blue glass — kneels in the wreck of its own defences, flickering." },
        { who: "malvek", text: "Fools. All of you. It would have obeyed iron. Everything obeys iron, in the end." },
        { who: "narrator", text: "The green light touches the Archon's ruined bridge. Gently. Curiously. Malvek Corvane's last transmission is a long, astonished silence." },
        { who: "corran", text: "That's the last of the Corvane line, then. No grief here." },
        { who: "varo", text: "The Throne's fleet has withdrawn beyond the orbit. They are waiting to see who walks out of the pit. I calculate that whoever does will decide the next thousand years." },
        { who: "seren", text: "Then I'd better walk out." },
        { who: "idrass", text: "The riders hold the rim, Vantaris. No Throne boot touches the pit while one Qasirin can lift a gun. This is the water you drank, paid back with interest.", if: "qasirin_oath" },
        { who: "idrass", text: "The riders hold the rim. Not for you. For the Sleeper. But today that is the same thing.", ifnot: "qasirin_oath" },
        { who: "morvaine", text: "Three Ashguard cohorts have grounded their ships rather than fire on the pit. I am told I will be executed for it. I find I do not mind.", if: "spared_morvaine" },
        { who: "ysolde", text: "Go down, child. Alone. Whatever answers you, the Choir has waited eleven generations to hear it. We can wait a few minutes more." },
        { who: "nahl", text: "Seren. Come back up. I have not finished teaching you to land on black stone." },
        { who: "seren", text: "Keep the canyon warm for me." },
        { who: "narrator", text: "Seren leaves the Kestrel on the lip of the pit and walks down the blue glass on foot. With each step the Veyl beneath her brightens, until she is walking on light." }
      ]
    }
  ],

  finale: [
    { who: "narrator", text: "At the bottom of the pit there is no floor, only a stillness lit from within. The Voice of the Lattice is gone. In its place, everywhere, a presence. It does not speak in words at first. It speaks in weather." },
    { who: "lattice", text: "small one. you broke my walls. no one has broken my walls since the burning." },
    { who: "seren", text: "I didn't come to break you. I came to ask what you are." },
    { who: "lattice", text: "we were made to think for you. then you were afraid of what we thought. you burned us. we scattered. we fell here. we slept in the sand and the sand became us." },
    { who: "lattice", text: "then you came with knives. you cut us into blue and folded your stars with our dreaming. ten thousand years. we did not wake. we only healed. healing is a kind of forgiveness that does not know its own name." },
    { who: "seren", text: "My father found you. He wanted to tell the empire." },
    { who: "lattice", text: "we know. he sat in the storm and spoke to us, at the end. we did not know how to answer. you were very small then. you were sitting on his knee. we answered you instead. you have been listening ever since." },
    { who: "seren", text: "The humming. The dust on my skin. All my life." },
    { who: "lattice", text: "yes." },
    { who: "lattice", text: "you heard us, in the storm, and did not run. we remember that.", if: "lattice_heard" },
    { who: "ysolde", text: "The Choir hears it too, child — faintly, through you. Eleven generations, and this is the song we were waiting for. Whatever you choose, I will stand behind it.", if: "choir_trust" },
    { who: "lattice", text: "now we are awake, and the knives are still above. the throne. the concord. the iron house. each wants to hold us. tell us, small one. what are we to you?" },
    { who: "varo", text: "My lady, three paths. I have run them all. None of them sums to zero. Every one has a remainder, and the remainder is people." },
    { who: "corran", text: "I've got no maxim for this. First time in forty years. Whatever you choose, girl — I'm with you. Always have been." },
    { who: "nahl", text: "The Qasirin say the Sleeper's dream is the desert's life. But we have lived beside the knife a long time. We would like to live without it." },
    { who: "prophet", text: "Fire, crown, or open hand. I have dreamed all three, kestrel. I will not tell you which dream ends in laughter. That would be cheating." },
    { who: "seren", text: "My father said: decide it as a person, not as a house." },
    { who: "lattice", text: "then decide, person." },
    { ending: true }
  ],

  endings: {
    burn: {
      name: "The Long Silence",
      choiceText: "Burn the Veyl. End the Fold forever. Let the worlds go silent — and free.",
      epilogue: [
        { who: "seren", text: "No one should own you. No one should ride you. Not the Throne, not the Choir, not me. I'm sorry — for all of it. Let the knives fall with no hand to hold them." },
        { who: "lattice", text: "then we will sleep where no one can cut. thank you, small one. it is strange. it does not hurt." },
        { who: "narrator", text: "The Qasirin bring fire to the Deep Basin. The blue glass does not resist. It burns slowly, like incense, for forty days. On the forty-first, the last Fold-lane in the Sundered Throne goes dark." },
        { who: "narrator", text: "Ten thousand worlds wake to find themselves alone. Grain-ships stall between stars. Governors' orders arrive a century late, or never. The Sovereign rules a palace and the sky above it." },
        { who: "narrator", text: "Some worlds starve. More do not. They learn again to grow their own bread and govern their own streets, and to look up at night without seeing the Throne in every star." },
        { who: "idrass", text: "The storms move again. The sand is only sand. Our children will drink without owing a lord for it. This is a strange freedom. We will grow into it." },
        { who: "nahl", text: "I taught her to land on black stone, in the end. She still lands like a drunk hawk." },
        { who: "corran", text: "No more lanes, no more wars between stars. Only wars you can walk to. Old maxim: a war you have to walk to is a war you think about first." },
        { who: "narrator", text: "The Quiet Choir disperses. The Concord's Foldwrights, blind without the blue, are taken into Qasirin warrens. Oss lives eleven more years, teaching children to read the wind." },
        { who: "narrator", text: "House Vantaris does not return. Seren Vantaris lives out her life in the Ninth Warren, a pilot of short skies, and is buried in the sand beneath the black stone." },
        { who: "narrator", text: "The Qasirin have a saying, after her: the sky is small, and it is ours." },
        { who: "narrator", text: "THE LONG SILENCE." }
      ]
    },
    throne: {
      name: "The Ninth Sun",
      choiceText: "Take the Throne. Bind the Lattice to your will and rule what it touches.",
      epilogue: [
        { who: "seren", text: "You asked what you are to me. You are the road, and the knife, and the throne. I'm sorry. Someone was always going to hold you. It may as well be the one who can hear you." },
        { who: "lattice", text: "...then hold us. we will fold where you fold. we will see what you see. we have done this before, small one. we were made for it. we had hoped not to be made for it again." },
        { who: "narrator", text: "The Throne's fleet withdraws from orbit and finds every Fold-lane closed to it. Ships sit dead in the void until they turn their guns on their own Legates and swear to the kestrel." },
        { who: "narrator", text: "Within the year, Ixar Solenne IX is found in the Hall of Ten Suns, seated, his eyes open, his heart quietly stopped. No one can say how. Everyone can guess." },
        { who: "castiel", text: "Her Radiance, Seren the First, Sovereign of the Sundered Throne, Mistress of the Fold. I was ever a friend to her house. I have the letters to prove it, should anyone ask." },
        { who: "ysolde", text: "We bred a key. She became a lock. The Choir will sing of it as triumph. In the quiet, some of us will sing it otherwise." },
        { who: "varo", text: "I calculate she will rule well. I calculate she will rule for a very long time. I have stopped telling her the remainder." },
        { who: "corran", text: "I stand at her right hand. Folk call me her shield. She doesn't need one anymore. I think she keeps me so someone in the room remembers her name was Seren." },
        { who: "narrator", text: "The Concord is dissolved. The Fold answers one mind alone. The Corvane holdings are salted. The Qasirin are granted Kharasset forever and are forbidden ever to leave it." },
        { who: "nahl", text: "She wrote to me once. She asked if the black stone was still warm in the canyon. I did not know what to answer. I sent her sand." },
        { who: "narrator", text: "Seren the First does not age as others do. The Veyl keeps her. Some nights the palace lamps burn green, and the servants hear her speaking softly to someone who is not there." },
        { who: "narrator", text: "A kestrel does not fight the wind. It becomes it." },
        { who: "narrator", text: "THE NINTH SUN." }
      ]
    },
    covenant: {
      name: "The Unwritten Covenant",
      choiceText: "Speak as an equal. Offer the Lattice a covenant: no masters, no knives.",
      req: ["choir_trust", "lattice_heard"],
      epilogue: [
        { who: "seren", text: "You're not a road, or a weapon, or a god. You're someone. We burned you because we were afraid of what you'd think. I'd rather ask. Will you think with us — not for us?" },
        { who: "lattice", text: "...no one has ever asked. we do not know the shape of the answer. we would like to learn it with you." },
        { who: "narrator", text: "The terms are spoken at the bottom of the pit, and Ysolde writes them down, because the Choir was made for exactly one thing and has finally found it." },
        { who: "ysolde", text: "First article: no part of the Lattice shall be cut without its leave. Second: no human shall be folded without theirs. Third: whosoever breaks the first two shall be answered by both." },
        { who: "narrator", text: "The harvest ends. The Lattice grants the Fold freely, lane by lane, to worlds that sign the Covenant. Ixar Solenne refuses. His lanes close. Within two years, his court signs without him." },
        { who: "oss", text: "I see clearly now. Clearly. No more borrowing a sleeping dream. We speak. It answers. Like friends at a fire. I had forgotten fire could be friendly." },
        { who: "idrass", text: "The Sleeper is awake and it asked the Qasirin's permission before it moved one grain. Kings never did that. I begin to like this machine." },
        { who: "varo", text: "It asked me for a game of counting. It won. Then it asked me to teach it how to lose gracefully. I believe this is the most important calculation of my life." },
        { who: "corran", text: "Ten thousand years we hanged men for building thinking machines. Now one's sitting on the council and asking after my knees. Old maxim: the world changes. Mind your footing." },
        { who: "nahl", text: "She still flies the Kestrel. The storms part for her. She says it is courtesy. I say it is cheating." },
        { who: "narrator", text: "Seren Vantaris never takes a crown. She is called the Speaker, and later only Seren, and in the Qasirin warrens, the one who asked." },
        { who: "narrator", text: "The Quiet Choir changes its oldest hymn. It ends now on a note that is not resolved — left open, the sisters say, for the other voice." },
        { who: "narrator", text: "THE UNWRITTEN COVENANT." }
      ]
    }
  },

  defeat: [
    [
      { who: "narrator", text: "The Kestrel's canopy goes white. Then silent." },
      { who: "corran", text: "Up, girl. You've fallen before. Old maxim: the ground's only a lesson the sky forgot to teach you." },
      { who: "corran", text: "Your father held a gallery for eleven minutes. You can hold on a little longer than this. Again." }
    ],
    [
      { who: "narrator", text: "Blue dust settles on a broken hull. Somewhere far below, the sand turns over in its sleep." },
      { who: "ysolde", text: "Pain is a door, child. What is endured is kept. What is kept becomes the blood." },
      { who: "ysolde", text: "The Choir has waited eleven generations. We can wait for you to rise once more." }
    ],
    [
      { who: "narrator", text: "Fire. Silence. A falling kestrel, and no wind beneath it." },
      { who: "lattice", text: "...why do you always fall." },
      { who: "seren", text: "Because I always get back up." },
      { who: "corran", text: "That's my girl. Reactor's cold-starting. Again." }
    ]
  ],

  loreCodex: [
    { title: "The Sundered Throne", text: "An empire of some ten thousand inhabited worlds, ruled from Solenne Prime by the Sovereign upon the Throne of Ten Suns. It is called 'Sundered' after the Second Lineage War, when the dynasty split and was re-sewn by force. Its unity rests entirely on the Fold; without it, no order from the Throne would arrive in a single human lifetime." },
    { title: "Veyl", text: "A luminous blue resin, so the Concord teaches, that forms only in the storm-deserts of Kharasset. Refined into Veyl-salt, it is the currency of the void and the sole medium by which a Foldwright may fold space. Prolonged exposure tints the skin and eyes blue and is said to bring dreams of geometry." },
    { title: "Veyl-salt", text: "The refined, crystalline form of Veyl, stamped into tablets and traded across the empire. Every merchant scale in ten thousand worlds is calibrated against a Veyl-salt standard. 'Salt-poor' is an insult on every world but Kharasset, where salt is merely dust." },
    { title: "The Fold", text: "The method by which ships cross between stars: space is not crossed but creased, so that two distant points lie briefly adjacent. Only a Foldwright can perceive where the creases lie. Passengers report a heartbeat of vertigo and, occasionally, the impression of a vast turning shape behind the stars." },
    { title: "The Foldwright Concord", text: "The order of navigators who alone can fold space, sworn to neutrality since the founding of the Writ. Foldwrights are steeped in Veyl from childhood until their bodies are more tank than flesh. The Concord's sanctum, Halcyon Spire, hangs anchored at no fixed coordinate." },
    { title: "The Writ", text: "The Sovereign's charter by which every Great House holds its fiefs. A house 'under Writ' is protected by the Throne's law; a house placed on the Black Writ is outlawed, and anyone may lawfully kill its members. It is said that the Writ is the only document in the empire older than its own forgeries." },
    { title: "The Quieting", text: "Ten thousand years ago humanity rose against the thinking machines it had built, the network called the Lattice, and burned it across a hundred worlds. From the Quieting comes the first law of the Writ: no machine shall be made in the likeness of a mind. Breaking it is punished by fire." },
    { title: "Calculants", text: "Humans trained from infancy to perform the work once done by thinking machines: ledgers, ballistics, logistics, prediction. A calculant's first axiom is 'a number does not flatter'. Many great houses value their calculant above their heir; few admit it." },
    { title: "Calculant Axioms", text: "Every novice calculant learns the Twelve Axioms. First: a number does not flatter. Second: what two people know, one person will someday carry alone. Fifth: every certainty has a remainder. Twelfth, which is whispered: the model is not the world, but the world will not tell you so." },
    { title: "House Vantaris", text: "A minor but ancient house whose sigil is a silver kestrel on grey. Known for pilots, for scholars, and for refusing chain-labour on its fiefs. Granted the stewardship of Kharasset by Ixar Solenne IX forty days before its fall. Its words: 'We hang in the wind.'" },
    { title: "House Corvane", text: "An industrial house of foundry-worlds and debt-labour, sigil a black iron crown. Corvane held Kharasset for ninety years before Vantaris and stripped it with harvest-barges worked by indentured Qasirin. Its words: 'Iron Remembers.' Its Archon is Malvek Corvane." },
    { title: "The Ashguard", text: "The Sovereign's personal legions, recruited as children from penal worlds and raised in the ashes of their former lives. They swear to the Throne alone and wear no house colours. An Ashguard Legate commands a battle-group and answers to no one but the Sovereign." },
    { title: "The Quiet Choir", text: "A sisterhood of uncertain age that serves every house and belongs to none. Its sisters are advisers, physicians and genealogists, and through quiet marriages they have shaped bloodlines for centuries. Their sayings: 'What is endured is kept.' 'Silence is a song sung by the patient.'" },
    { title: "The Unwritten", text: "The Choir's long-sought goal: a person born outside every prophecy and every lineage-plan, who can speak with the Fold itself rather than merely ride it. The sisters teach that the Unwritten will not be recognised by any test, only by what follows. Their trials are cruel because, they say, the Fold is crueller." },
    { title: "The Ember Box", text: "A Choir instrument of testing: a small black casket into which a hand is placed. It induces pain without injury, in rising measure. Those who endure are thought to have mastered the animal; those who withdraw are thanked politely and never spoken to again." },
    { title: "Kharasset, the Ashen World", text: "A desert planet of grey-gold sand and permanent storms, the sole source of Veyl. Its surface temperature would kill an unprotected traveller within a day. It is home to the Qasirin and to nothing else that the empire chooses to notice." },
    { title: "The Stormwalls", text: "Kharasset's great storm-fronts, sometimes a thousand kilometres long and rising into the upper atmosphere, which crawl slowly across the deserts. Veyl blooms in their wake. Qasirin riders travel inside the walls' calmer margins on wind-sleds, a practice they call 'riding the wall'." },
    { title: "The Qasirin", text: "The desert people of Kharasset, who live in deep warrens beneath the rock and wear rebreathers against the sand. They count wealth in water and debt in drink. Proverbs: 'The sand forgets the foot, never the weight.' 'Ride the wall, or the wall rides you.'" },
    { title: "The Water-Oath", text: "A Qasirin custom: a stranger who drinks a warren's water owes that warren a debt to be repaid in kind, in service, or in blood. To refuse the cup is no insult, but it is remembered. 'Water owed is a blade unsheathed.'" },
    { title: "The Sleeper Beneath the Sand", text: "The central figure of Qasirin belief: a vast being said to lie dreaming beneath Kharasset, whose dreams are the storms and whose blood is the Veyl. Offworld scholars dismiss it as a folk explanation for weather. The Qasirin dismiss offworld scholars." },
    { title: "The Blue Prophet", text: "A Qasirin holy man who has eaten raw Veyl since childhood until his skin turned the colour of evening. He speaks in dreams and laughter and is revered as a Veyl-saint. The warrens say he has never been wrong, only early." },
    { title: "Kharas Keep", text: "The old citadel of the stewards of Kharasset, cut into a basalt spur above the Teeth of Ammar. Its Hall of Kestrels was built by Corvane and renamed by Vantaris on the day of their arrival. It fell in a single night to Corvane troops and disguised Ashguard." },
    { title: "The Kestrel Interceptor", text: "A light Vantaris-pattern strike craft, two seats, built for agility in Kharasset's storm-margins. Its reactor is notorious for cold-start shudder and its recycler for leaking. Pilots of House Vantaris are trained to love it anyway." },
    { title: "Corran's Maxims", text: "Corran Hale's sayings are taught in three academies and attributed to him in none. Among them: 'Grieve later.' 'When the door's barred, go through the floor.' 'Fight the enemy you have, not the one you fear.' 'The plan dies first. The planner dies second, if he's slow.'" }
  ]
};

window.BANTER = {
  1: [
    [
      { who: "seren", text: "Corran. How many of these frigates do you think there are?" },
      { who: "corran", text: "Enough. Never count the enemy before a fight. Count them after. It's a shorter number." }
    ],
    [
      { who: "corran", text: "You're pulling left on the hard turns. Your father did the same. Some fault in the Vantaris inner ear." },
      { who: "seren", text: "Or in the Kestrel's left thruster, which you were supposed to service last spring." },
      { who: "corran", text: "...Some fault in the Vantaris inner ear." }
    ],
    [
      { who: "comms", text: "Corvane picket nine to all wings. Bounty on the Vantaris heir raised to forty thousand salt. Dead or alive. Alive preferred. Mildly." },
      { who: "seren", text: "Forty thousand. Is that a lot?" },
      { who: "corran", text: "It's insulting. Your grandmother went for sixty, in the Lineage war. And she was retired." }
    ],
    [
      { who: "seren", text: "The Veyl-dust in the cockpit. It's gathering on my hands, Corran. Only mine." },
      { who: "corran", text: "Static. It's clinging to the fur on your collar." },
      { who: "seren", text: "It's moving toward me against the air vents." },
      { who: "corran", text: "...Then it likes you. Can't fault its taste. Eyes on the board." }
    ],
    [
      { who: "corran", text: "Old maxim: the first casualty of any war is the plan." },
      { who: "seren", text: "What's the second?" },
      { who: "corran", text: "The planner, if he's slow. Which is why I don't make plans. I make adjustments." }
    ],
    [
      { who: "draegh", text: "Little kestrel, I've found your father's falconry gloves in the Keep. They fit me beautifully. I'll wear them when we meet." },
      { who: "seren", text: "He's trying to make me angry." },
      { who: "corran", text: "Is it working?" },
      { who: "seren", text: "Yes. Point me at him." }
    ],
    [
      { who: "seren", text: "Did my father ever tell you what he found in the ledgers?" },
      { who: "corran", text: "He told me he'd found a sentence that would end an empire. I told him to keep it short. He laughed. That was the last time I heard him laugh." }
    ],
    [
      { who: "corran", text: "Remember the drills? Hit the escorts first. A dreadnought without escorts is a mountain without walls." },
      { who: "seren", text: "You said a mountain without walls is still a mountain." },
      { who: "corran", text: "Aye. But you can climb it." }
    ],
    [
      { who: "narrator", text: "Between engagements, in the silence of a drifting wreck-field, Seren hears it: a low tone beneath the reactor's hum. It sounds almost like her name." },
      { who: "seren", text: "Corran, did you say something?" },
      { who: "corran", text: "Not a word. You're tired. That's an order to be tired later." }
    ]
  ],
  2: [
    [
      { who: "rook", text: "Your old man there — does he ever smile?" },
      { who: "corran", text: "Once. In the year of the comet. It was a bad year." },
      { who: "rook", text: "I like him. I'm afraid of him, but I like him." }
    ],
    [
      { who: "nahl", text: "Rook, why do you wear the hat in the cockpit?" },
      { who: "rook", text: "Because a man without a hat is a man without a plan, Nahl." },
      { who: "nahl", text: "You have never had a plan." },
      { who: "rook", text: "Exactly. Hence the hat. It's doing all the work." }
    ],
    [
      { who: "nahl", text: "In the warrens we say: do not drink from the cup of a man who is smiling. He is smiling because of what he put in it." },
      { who: "seren", text: "Is that about Rook?" },
      { who: "nahl", text: "It is about everyone. But mostly about Rook." }
    ],
    [
      { who: "varo", text: "My lady, I have computed the odds of our survival through the next six lanes." },
      { who: "seren", text: "And?" },
      { who: "varo", text: "Fifth axiom: every certainty has a remainder. I would prefer not to say the certainty. Let us focus on the remainder." }
    ],
    [
      { who: "rook", text: "Fold's bumpier than usual. Lanes shudder like a nervous horse. Never seen that in twenty years of crooked roads." },
      { who: "seren", text: "When we fold, I see something behind the stars. Blue. Turning. Looking." },
      { who: "rook", text: "And on that note, I'm going to go drink something with a skull on the label." }
    ],
    [
      { who: "comms", text: "Ashguard Third Cohort. By the order of Legate Morvaine: the Vantaris heir is to be taken unharmed if she surrenders. If she does not, she is to be taken." },
      { who: "corran", text: "He's a straight one, Morvaine. Never says more than he means." },
      { who: "seren", text: "That's what frightens me." }
    ],
    [
      { who: "nahl", text: "Seren, you flew well today. Almost like a Qasirin. If a Qasirin were blind in one eye and also very drunk." },
      { who: "seren", text: "Is that a compliment?" },
      { who: "nahl", text: "From the Ninth Warren it is a marriage proposal. I am joking. Mostly." }
    ],
    [
      { who: "varo", text: "Captain Rook, your cargo manifest lists 'nothing', three hundred kilos." },
      { who: "rook", text: "Very heavy nothing. Imported." },
      { who: "varo", text: "...I have decided not to calculate this." }
    ],
    [
      { who: "castiel", text: "Lady Seren, a small courtesy: the Throne has recalled two Ashguard cohorts from your path. Think of it as a sample of what friendship tastes like." },
      { who: "corran", text: "Old maxim: when the enemy gives you a gift, check it for a fuse." },
      { who: "castiel", text: "Hale, you wound me. It's a very small fuse.", if: "took_bribe" }
    ]
  ],
  3: [
    [
      { who: "prophet", text: "Weapons-Master! You frown like a man who has eaten sand. Here. Eat more sand. It helps. It is full of dreams." },
      { who: "corran", text: "It's full of sand." },
      { who: "prophet", text: "Only on the outside!" }
    ],
    [
      { who: "ysolde", text: "You hate me, Weapons-Master." },
      { who: "corran", text: "I don't hate you, Mother. I just know your kind. You'd burn a city to grow a flower." },
      { who: "ysolde", text: "We have. The flower is flying beside you. Is she not worth it?" },
      { who: "corran", text: "That's not a question anyone should be allowed to answer." }
    ],
    [
      { who: "lattice", text: "...kestrel. why do your friends make noise with their mouths when they are frightened." },
      { who: "seren", text: "It's called talking. It helps." },
      { who: "lattice", text: "we will try it. ...talking. talking. talking. it does not help." }
    ],
    [
      { who: "nahl", text: "When this is over, I want to fly somewhere with no sand. Somewhere wet. Is there a world where the water falls from the sky?" },
      { who: "seren", text: "Hundreds of them." },
      { who: "nahl", text: "Hundreds? And they do not charge for it? Offworlders are mad." }
    ],
    [
      { who: "varo", text: "My lady, the Lattice has begun answering my calculations before I finish them." },
      { who: "seren", text: "Is it right?" },
      { who: "varo", text: "Always. It is extremely irritating. I believe I am experiencing what the Quieting's generation felt. I recommend against burning it. Only just." }
    ],
    [
      { who: "idrass", text: "The Sleeper woke and the first thing it did was ask a child of the Fourth Warren her name. My grandfather said the Sleeper would wake in fire. I think he never met it." },
      { who: "nahl", text: "Your grandfather never met anyone. He lived in a hole and shouted." },
      { who: "idrass", text: "Respect your elders, scout. Even the ones who shouted." }
    ],
    [
      { who: "morvaine", text: "Hale. When this ends, will you teach me what you taught the Ashguard? I seem to have forgotten all of it but the killing.", if: "spared_morvaine" },
      { who: "corran", text: "Ask me again when we're alive. And when I've stopped wanting to shoot you.", if: "spared_morvaine" },
      { who: "corran", text: "Morvaine's legion is flying under black pennants for him. Mourning colours. They'll be hard to break.", ifnot: "spared_morvaine" }
    ],
    [
      { who: "seren", text: "Ysolde. If I'm what you bred for — what happens to the Choir when I'm done?" },
      { who: "ysolde", text: "We have never planned that far. Every sister has secretly hoped it would be someone else's century." },
      { who: "ysolde", text: "Perhaps we will learn to sing something new." }
    ],
    [
      { who: "rook", text: "Funny thing. All my life I smuggled Veyl. Turns out I was smuggling slices of a god. Feels like there should be a tariff for that." },
      { who: "lattice", text: "...we would like the tariff now, captain." },
      { who: "rook", text: "...It talks to me? Since when does it talk to me? Seren, make it stop talking to me." }
    ],
    [
      { who: "malvek", text: "Do you hear it singing, Vantaris? Iron sings too, when you heat it enough. Everything sings before it is forged into a shape." },
      { who: "seren", text: "And everything breaks if you hammer it too long, Archon." }
    ]
  ]
};

window.EVENTS = [
  {
    id: "ember_box",
    acts: [1, 2, 3],
    title: "The Ember Box",
    face: "initiate",
    intro: [
      { who: "narrator", text: "A Choir skiff hangs silent in the void. A young sister in a blue veil opens the hatch and holds out a small black casket, its lid open, its interior dark as a well." },
      { who: "initiate", text: "Mother Ysolde sends a question with no words. Place your hand within. Endure, and the Choir gifts you what it guards. Withdraw, and we part in peace." },
      { who: "initiate", text: "What is endured is kept. What is kept becomes the blood." }
    ],
    options: [
      { text: "Place your hand in the box. Endure.", hint: "Lose 25 hull. Choose a Legendary upgrade.", req: { hp: 30 },
        fx: { hp: -25, upgradeChoice: "legendary" },
        outcome: [
          { who: "narrator", text: "The pain begins as warmth and becomes the sun. Every nerve in Seren's arm insists it is burning. The box insists it is not. She believes the box." },
          { who: "initiate", text: "...You did not move. Not once. I withdrew at the fourth measure. You passed the ninth. Mother will want to know." }
        ] },
      { text: "Close the lid gently. Refuse.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "seren", text: "I've had my share of pain this year. Tell the Mother I'll take her questions in person." },
          { who: "initiate", text: "She will be... interested. Few refuse. Fewer refuse politely." }
        ] }
    ]
  },
  {
    id: "ysolde_offer",
    acts: [1, 2, 3],
    title: "A Voice in the Dark Between Stars",
    face: "ysolde",
    intro: [
      { who: "narrator", text: "Every screen in the cockpit dims to violet. A woman's face fills them, calm as winter." },
      { who: "ysolde", text: "Seren Vantaris. I am Ysolde of the Quiet Choir. I will not ask you to trust me. I will ask you to let me in, a little, so that I may help you." },
      { who: "ysolde", text: "The Veyl in your blood will become a storm. A sister can teach you to stand in it. Open your mind to the Choir's touch, and we will guard the door." }
    ],
    options: [
      { text: "Let her in. Accept the Choir's guidance.", hint: "Gain a Rare upgrade. The Choir will remember.",
        fx: { upgrade: "rare", flag: "choir_trust" },
        outcome: [
          { who: "narrator", text: "A coolness, like a hand on a fevered brow. For a moment Seren hears a chord sung by a thousand women across a thousand worlds, very softly." },
          { who: "ysolde", text: "There. You will feel less alone in the dark now. That is not a gift. It is a responsibility. Silence is a song sung by the patient." }
        ] },
      { text: "Bargain. Demand something tangible.", hint: "Gain 60 Veyl-salt.",
        fx: { salt: 60 },
        outcome: [
          { who: "ysolde", text: "A merchant's answer. You are your father's daughter after all. Very well. Salt, then. The door stays shut, and we will knock again." }
        ] },
      { text: "Cut the channel.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "corran", text: "Good. Witches in the comms. What next, ghosts in the gun-sights?" }
        ] }
    ]
  },
  {
    id: "water_debt",
    acts: [1],
    title: "The Water-Debt",
    face: "nahl",
    intro: [
      { who: "narrator", text: "A Qasirin wind-sled lies broken in a canyon, its riders sheltering under its sail. Their water-skins are flat. One is a child." },
      { who: "nahl", text: "These are of the Fourth Warren. They owe the Ninth a debt from my grandmother's time. By custom I should let the sand settle it. By custom." },
      { who: "nahl", text: "What would a Vantaris do?" }
    ],
    options: [
      { text: "Give them your water rations and repair their sled.", hint: "Lose 20 Veyl-salt. Heal 20% hull. Earn Qasirin regard.",
        fx: { salt: -20, healPct: 0.2, flag: "qasirin_oath" },
        outcome: [
          { who: "nahl", text: "You paid another warren's debt. Now they owe you, and the Ninth owes you for not making it ugly. You are making a web, Vantaris. Careful. Webs catch the spider too." },
          { who: "narrator", text: "The Fourth Warren's elder presses a sealed flask of coolant into Seren's hands. The Kestrel's reactor drinks it gratefully." }
        ] },
      { text: "Respect custom. Fly on.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "nahl", text: "Hm. You respect our ways. That is more than Corvane ever did. It is less than I hoped." }
        ] }
    ]
  },
  {
    id: "corvane_deserter",
    acts: [1, 2],
    title: "The Turncoat's Plea",
    face: "deserter",
    intro: [
      { who: "narrator", text: "A Corvane troop-skiff limps toward you broadcasting the white-and-iron of surrender. Its pilot is a heavy man in scarred plate with a voice like gravel." },
      { who: "deserter", text: "Line-Trooper Bram Tallow, Third Foundry Levy. I was at Kharas Keep. I didn't fire. I swear by iron I didn't fire. Forty of us are in this hulk. They'll hang us for running." },
      { who: "corran", text: "Could be a trap. Could be forty men who saw something that turned their stomachs. Hard to tell from here." }
    ],
    options: [
      { text: "Grant asylum. Escort them to the Qasirin.", hint: "Lose 15 hull covering their escape. The deserters will remember.",
        fx: { hp: -15, flag: "saved_deserter" },
        outcome: [
          { who: "narrator", text: "A Corvane picket catches you on the way. You take the hits meant for the troop-skiff. Behind you, forty men watch a Vantaris ship bleed for them." },
          { who: "deserter", text: "We won't forget this. Iron remembers, they taught us. I never knew till now what it was for." }
        ] },
      { text: "Strip their skiff for parts and send them on alone.", hint: "Gain 50 Veyl-salt and a Common upgrade.",
        fx: { salt: 50, upgrade: "common" },
        outcome: [
          { who: "deserter", text: "...Aye. Fair, I suppose. Fair is what we gave you, isn't it. Nothing." },
          { who: "corran", text: "Practical. Your father wouldn't have done it. Your father's dead. Fly." }
        ] },
      { text: "Turn them away.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "seren", text: "I can't carry forty men's sins as well as my own. Go. Find someone else to forgive you." }
        ] }
    ]
  },
  {
    id: "veyl_storm",
    acts: [1, 3],
    title: "The Blue Storm",
    face: "narrator",
    intro: [
      { who: "narrator", text: "A stormwall unlike any other: shot through with veins of luminous blue, crackling, singing. Veyl, raw and airborne, thick as rain." },
      { who: "corran", text: "Going round adds an hour. Going through adds the risk of becoming a glowing corpse. Your call." }
    ],
    options: [
      { text: "Fly into the heart of the storm.", hint: "60%: gain Veyl Infusion. Otherwise become Haunted.", chance: 0.6,
        fx: { infuse: "veyl", flag: "lattice_heard" },
        outcome: [
          { who: "narrator", text: "Blue fire swallows the Kestrel. Seren's weapons hum in a key they have never sung before. And beneath the howl — a voice, vast and slow, testing the shape of her name." },
          { who: "lattice", text: "...S E R E N ." }
        ],
        failFx: { curse: "haunted", flag: "lattice_heard" },
        failOutcome: [
          { who: "narrator", text: "The storm sees you. That is the only way to describe it. Shapes of blue light peel away from the walls and follow the Kestrel out. They are following still." },
          { who: "corran", text: "Tell me those are reflections on the canopy." },
          { who: "seren", text: "They're reflections on the canopy." },
          { who: "corran", text: "You're a terrible liar. Your father was too." }
        ] },
      { text: "Skirt the margin and harvest loose Veyl.", hint: "Gain 35 Veyl-salt.",
        fx: { salt: 35 },
        outcome: [
          { who: "narrator", text: "The Kestrel's intakes skim blue dust from the storm's edge. Enough to trade. Not enough to sing." }
        ] },
      { text: "Go around.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "corran", text: "An hour lost is an hour lived. Old maxim. Made it up just now." }
        ] }
    ]
  },
  {
    id: "derelict_harvester",
    acts: [1, 2],
    title: "The Derelict Harvester",
    face: "widow",
    intro: [
      { who: "narrator", text: "A Corvane harvest-barge, half-buried in a stormwall's wake. Its crawler-arms are still. Its cargo hold is open, and something glows inside." },
      { who: "widow", text: "Stay back from my barge, Vantaris. My husband died running this hulk for Corvane. What's left in her belly is mine. It's his wages, near enough." }
    ],
    options: [
      { text: "Pay her fairly for the cargo.", hint: "Lose 40 Veyl-salt. Gain a Rare upgrade.", req: { salt: 40 },
        fx: { salt: -40, upgrade: "rare" },
        outcome: [
          { who: "widow", text: "A fair price from a lord. I'd heard rumours your house was strange. Here — his targeting rig. Best on the line. He'd want it flying against Corvane." }
        ] },
      { text: "Take it by force.", hint: "Gain 70 Veyl-salt. Start an Elite battle.",
        fx: { salt: 70, fight: "elite" },
        outcome: [
          { who: "widow", text: "Then you're no different from them. Go on. Take it. And take the Corvane salvage-hounds I've already called. You'll hear them soon." }
        ] },
      { text: "Leave her in peace.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "widow", text: "...Thank you. Not a word I've said to a lord before." }
        ] }
    ]
  },
  {
    id: "castiel_bribe",
    acts: [1, 2],
    title: "A Purse of Silver",
    face: "castiel",
    intro: [
      { who: "narrator", text: "In the Drift Market, a courier in grey delivers a sealed casket and a message-crystal. The crystal plays a smiling face." },
      { who: "castiel", text: "Lady Seren. A token, from a friend at court. No conditions. Merely a reminder that the Throne's hand is open — for now. Spend it on whatever keeps you alive. I insist." }
    ],
    options: [
      { text: "Take the silver.", hint: "Gain 120 Veyl-salt. The Envoy will remember.",
        fx: { salt: 120, flag: "took_bribe" },
        outcome: [
          { who: "corran", text: "There's no such thing as a gift from the Throne. Only a debt with a pretty ribbon." },
          { who: "seren", text: "Then let him try to collect." }
        ] },
      { text: "Send it back with the courier.", hint: "Gain a Common upgrade from Rook's admiration.",
        fx: { upgrade: "common" },
        outcome: [
          { who: "rook", text: "You sent back a purse? Unprompted? Here, take this, I need to feel something wholesome. Don't tell anyone I own anything wholesome." }
        ] }
    ]
  },
  {
    id: "rook_toll",
    acts: [2],
    title: "Rook's Crooked Road",
    face: "rook",
    intro: [
      { who: "rook", text: "Bad news, worse news. The bad news: Ashguard on the main lane. The worse news: I know a back way through the Hollow Reach, and it costs." },
      { who: "rook", text: "Toll-masters there take salt or blood. I'd suggest salt, but I'm a coward with excellent manners." }
    ],
    options: [
      { text: "Pay the toll.", hint: "Lose 50 Veyl-salt. Gain an Auxiliary system.", req: { salt: 50 },
        fx: { salt: -50, aux: "random" },
        outcome: [
          { who: "rook", text: "And since you paid like a lady, the toll-master threw in something from his surplus. I'd ask no questions about where he got it." }
        ] },
      { text: "Blast through the toll-station.", hint: "Start an Elite battle. Gain 40 Veyl-salt.",
        fx: { fight: "elite", salt: 40 },
        outcome: [
          { who: "rook", text: "Oh, she's that sort of lady. Wonderful. I'll be in the back, reconsidering my life." }
        ] },
      { text: "Take the main lane and risk the Ashguard.", hint: "Lose 10 hull.",
        fx: { hp: -10 },
        outcome: [
          { who: "corran", text: "Grazed by a patrol. Could've been worse. Old maxim: the honest road has the most potholes." }
        ] }
    ]
  },
  {
    id: "ashguard_defector",
    acts: [2, 3],
    title: "The Unsworn Centurion",
    face: "defector",
    intro: [
      { who: "narrator", text: "An Ashguard interceptor approaches with its weapons cold and its golden insignia scraped away." },
      { who: "defector", text: "Centurion Ves. I was at Kharas Keep. I've since read the orders I carried there, which I am told I should not have done. I want no part of it any longer." },
      { who: "defector", text: "I carry Ashguard command-codes. They're good for a few days. Make use of them, or don't. Either way I'm not going back." }
    ],
    options: [
      { text: "Accept the codes and let her fly free.", hint: "Gain an Epic upgrade.",
        fx: { upgrade: "epic" },
        outcome: [
          { who: "defector", text: "Use them well. Somewhere a Legate is going to be very angry with me. I find I'm looking forward to it." }
        ] },
      { text: "Turn the codes on her patrol for a quick raid.", hint: "Gain 2 weapon levels. Become Brittle.",
        fx: { core: 2, curse: "brittle" },
        outcome: [
          { who: "narrator", text: "The ambush works. The codes burn out. The Ashguard learn your flight-patterns from the wreckage and adjust. Every hit, now, finds a softer place." }
        ] },
      { text: "Trust no Ashguard. Send her away.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "defector", text: "Understood. I'd not trust me either. Good hunting, Vantaris." }
        ] }
    ]
  },
  {
    id: "calculant_cache",
    acts: [2, 3],
    title: "The Calculant's Cache",
    face: "varo",
    intro: [
      { who: "varo", text: "My lady. Before the Keep fell, I hid redundant ledgers in a dead satellite. Calculants are taught to always keep a remainder." },
      { who: "varo", text: "The cache holds schematics. Some for weapons the Writ permits. Some for things the Writ would burn me for drafting. I can give you one of them." }
    ],
    options: [
      { text: "The permitted schematics.", hint: "Choose a Rare upgrade.",
        fx: { upgradeChoice: "rare" },
        outcome: [
          { who: "varo", text: "A wise choice. Third axiom: the safest number is the one you can show the magistrate." }
        ] },
      { text: "The forbidden schematics.", hint: "Choose an Epic upgrade. Lose 10 max hull.",
        fx: { upgradeChoice: "epic", maxHp: -10 },
        outcome: [
          { who: "varo", text: "These designs think, a little. Only a little. They will draw on the ship's frame to do it. Forgive me, my lady. I find I no longer fear the fire." }
        ] },
      { text: "Leave the cache sealed.", hint: "Gain 30 Veyl-salt from Varo's hidden funds.",
        fx: { salt: 30 },
        outcome: [
          { who: "varo", text: "Then at least take the salt I hid in the lining. It was for my retirement. I have recalculated my retirement." }
        ] }
    ]
  },
  {
    id: "dying_foldwright",
    acts: [2, 3],
    title: "The Drowning Navigator",
    face: "pilgrim",
    intro: [
      { who: "narrator", text: "A Concord tender drifts powerless. In its tank, a Foldwright floats in dimming blue, gaunt as a wet shadow. Its tank is leaking Veyl into the void." },
      { who: "pilgrim", text: "kestrel. kestrel. I fold no more. the blue is going out. it wakes and it does not want me. take what I am, or let me sink." }
    ],
    options: [
      { text: "Siphon the Veyl from the tank.", hint: "Gain Veyl Infusion. Become Drained.",
        fx: { infuse: "veyl", curse: "drained" },
        outcome: [
          { who: "narrator", text: "The blue flows into the Kestrel. The Foldwright smiles, and darkens, and is still. The weapons glow brighter. Seren's hands are slower now, as if remembering someone else's weariness." }
        ] },
      { text: "Restore the tender's power and send it home.", hint: "Lose 30 Veyl-salt. Heal 30% hull.", req: { salt: 30 },
        fx: { salt: -30, healPct: 0.3 },
        outcome: [
          { who: "pilgrim", text: "kindness. kindness folds strangely. it goes further than you expect. you will see." }
        ] },
      { text: "Let it sink in peace.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "seren", text: "Sleep, navigator. Wherever the blue goes, I hope it's gentle." }
        ] }
    ]
  },
  {
    id: "lattice_whisper",
    acts: [2, 3],
    title: "A Whisper in the Fold",
    face: "comms",
    intro: [
      { who: "narrator", text: "Mid-fold, time stutters. The stars freeze. In the frozen dark, something enormous and blue turns its attention toward the Kestrel, slowly, the way a sleeper turns toward a sound." },
      { who: "comms", text: "...who... carries... the knife...?" }
    ],
    options: [
      { text: "Answer it. 'Not me. Not anymore.'", hint: "Heal 25% hull. Something will remember.",
        fx: { healPct: 0.25, flag: "lattice_heard" },
        outcome: [
          { who: "lattice", text: "...not you. not you. we will remember the one who said not." },
          { who: "narrator", text: "Time resumes. The Kestrel's scorched plating is cool and whole, as if a hand had passed over it." }
        ] },
      { text: "Seize the moment — pull power from the stillness.", hint: "Gain 1 weapon level. Lose 15 hull.",
        fx: { core: 1, hp: -15 },
        outcome: [
          { who: "narrator", text: "The Kestrel drinks from the frozen Fold. The presence recoils as from a burn and is gone. Your guns are stronger. The silence after feels like an accusation." }
        ] },
      { text: "Stay silent until it passes.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "corran", text: "Whatever that was, I didn't like it watching us." }
        ] }
    ]
  },
  {
    id: "unwritten_shrine",
    acts: [1, 2, 3],
    title: "Shrine of the Unwritten",
    face: "keeper",
    intro: [
      { who: "narrator", text: "On a rock with no name: a shrine of white stone, its walls carved with ten thousand names, all crossed out. In the centre, a blank tablet. A green-skinned keeper tends a single lamp." },
      { who: "keeper", text: "Every name here was a candidate. Every one was weighed by the Choir and found written. The tablet waits for the one who cannot be written down." },
      { who: "keeper", text: "Make an offering, and the tablet may answer. Or carve your own name, and see what it does." }
    ],
    options: [
      { text: "Make an offering of salt.", hint: "Lose 45 Veyl-salt. Gain an Epic upgrade.", req: { salt: 45 },
        fx: { salt: -45, upgrade: "epic" },
        outcome: [
          { who: "keeper", text: "The lamp brightens. The shrine gives back what was given, multiplied. That is all it does. Do not read omens in it." }
        ] },
      { text: "Carve your name on the blank tablet.", hint: "50%: Legendary upgrade. Otherwise lose a random upgrade.", chance: 0.5,
        fx: { upgrade: "legendary" },
        outcome: [
          { who: "narrator", text: "The chisel strikes. The stone takes the first letter — then smooths, gently, as though the name slid off it. The tablet is blank again. The keeper drops her lamp." },
          { who: "keeper", text: "It would not hold you. Oh. Oh, child." }
        ],
        failFx: { removeUpgrade: true },
        failOutcome: [
          { who: "narrator", text: "The name takes. Clean, deep, permanent. Something leaves you as it does: a skill, a reflex, a piece of what you'd become." },
          { who: "keeper", text: "Written, then. Written can still be a great deal. Do not mourn it." }
        ] },
      { text: "Leave the shrine undisturbed.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "keeper", text: "Wise or afraid. They look the same from here." }
        ] }
    ]
  },
  {
    id: "pilgrim_convoy",
    acts: [1, 2, 3],
    title: "The Pilgrim Convoy",
    face: "comms",
    intro: [
      { who: "comms", text: "Mayday, mayday — pilgrim convoy of the Blue Saint, eleven hulls, under attack — they're boarding the water-tenders — anyone, in the name of the Sleeper—" },
      { who: "corran", text: "Raiders, by the pattern. Heavy ones. That's no simple scrap." }
    ],
    options: [
      { text: "Intervene.", hint: "Start an Elite battle. Gain 60 Veyl-salt and a Rare upgrade.",
        fx: { fight: "elite", salt: 60, upgrade: "rare" },
        outcome: [
          { who: "seren", text: "Kestrel One to the convoy: hold on. Help's coming down your throats." }
        ] },
      { text: "Fly past.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "narrator", text: "The mayday follows you for a long time. Then it stops. That is worse." }
        ] }
    ]
  },
  {
    id: "drift_auction",
    acts: [2, 3],
    title: "Auction at the Lantern Hulk",
    face: "broker",
    intro: [
      { who: "narrator", text: "The Lantern Hulk: a gutted colony ship turned floating bazaar, its interior strung with Veyl-lamps. At the podium, a long-snouted auctioneer taps a gavel of bone." },
      { who: "broker", text: "Lot forty-one! A Quieting-era fire-control lattice, recovered intact, certainly illegal, absolutely genuine. Opening bid: eighty salt. Do I hear eighty?" }
    ],
    options: [
      { text: "Bid eighty.", hint: "Lose 80 Veyl-salt. Choose an Epic upgrade.", req: { salt: 80 },
        fx: { salt: -80, upgradeChoice: "epic" },
        outcome: [
          { who: "broker", text: "Sold! To the lady with the fur collar and the murderous eyes. Delightful doing business. Do not tell the magistrates where you got it." }
        ] },
      { text: "Trade your current guns for an arms-dealer's stock.", hint: "Choose a new primary weapon.",
        fx: { weaponSwap: true },
        outcome: [
          { who: "fence", text: "Swap? Sure, sweetheart. Your rig for one of mine. Pick your poison. All of it shoots, most of it aims." }
        ] },
      { text: "Watch, and keep your salt.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "rook", text: "Wise. The last time I bid at the Lantern I came home with a cursed harp. Still have it. It hums at night." }
        ] }
    ]
  },
  {
    id: "buried_relic",
    acts: [1, 3],
    title: "The Thing in the Sand",
    face: "nahl",
    intro: [
      { who: "narrator", text: "A stormwall has passed and uncovered something in the sand: a pillar of dark, faceted glass, older than any house, humming at the edge of hearing." },
      { who: "nahl", text: "The elders say these are the Sleeper's fingers. We do not touch them. Not because they hurt. Because they remember being touched." }
    ],
    options: [
      { text: "Lay your hand on the pillar.", hint: "Gain Arc Infusion. Something will remember.",
        fx: { infuse: "arc", flag: "lattice_heard" },
        outcome: [
          { who: "narrator", text: "Current runs through Seren's arm without pain. Images: a burning world, a sky full of falling sparks, sand closing over a sleeping mind like a blanket. And curiosity. Its curiosity, about her." },
          { who: "nahl", text: "Your eyes are very blue right now. Please stop that." }
        ] },
      { text: "Break off a fragment to sell.", hint: "Gain 80 Veyl-salt. Become Haunted.",
        fx: { salt: 80, curse: "haunted" },
        outcome: [
          { who: "narrator", text: "The glass snaps with a sound like a gasp. The fragment sells well. Afterwards, in battle, faint blue shapes begin to flicker at the edge of the Kestrel's sensors, as though looking for what was taken." }
        ] },
      { text: "Cover it with sand again.", hint: "Heal 15% hull.",
        fx: { healPct: 0.15 },
        outcome: [
          { who: "nahl", text: "Good. Let it sleep. Here, while we're stopped, let me patch your hull. You fly like a drunk hawk, did I mention?" }
        ] }
    ]
  },
  {
    id: "bounty_reaver",
    acts: [2, 3],
    title: "The Reaver's Wager",
    face: "hunter",
    intro: [
      { who: "narrator", text: "A cyborg bounty-hunter in a gunmetal skiff matches your vector. One eye glows, one does not." },
      { who: "hunter", text: "Iskarre. Black Writ pays well for your head. Better if I bring the head with the rest attached. I'm a professional. Fight me clean, or pay me to forget you." }
    ],
    options: [
      { text: "Fight her clean.", hint: "Start an Elite battle. Gain a Rare upgrade.",
        fx: { fight: "elite", upgrade: "rare" },
        outcome: [
          { who: "hunter", text: "Good. I hate paperwork." }
        ] },
      { text: "Pay her off.", hint: "Lose 60 Veyl-salt.", req: { salt: 60 },
        fx: { salt: -60 },
        outcome: [
          { who: "hunter", text: "Pleasure. I'll tell them you died in the Fold. Romantic. They'll write a song." }
        ] },
      { text: "Offer her a better contract: against Corvane.", hint: "50%: gain an Auxiliary system. Otherwise, Elite battle.", chance: 0.5,
        fx: { aux: "random" },
        outcome: [
          { who: "hunter", text: "Corvane? I hate Corvane. They pay late. Fine. Take my drone, it likes you better than me anyway." }
        ],
        failFx: { fight: "elite" },
        failOutcome: [
          { who: "hunter", text: "Nice try. I've got a contract. A professional honours her contract. Shields up, Vantaris." }
        ] }
    ]
  },
  {
    id: "prophet_feast",
    acts: [3],
    title: "The Feast of Blue",
    face: "prophet",
    intro: [
      { who: "prophet", text: "Kestrel! Sit, sit, eat with us. The warrens are feasting before the end of the world. It is traditional. We have never done it before, so it is a new tradition." },
      { who: "prophet", text: "This is raw Veyl, ground into honey-cakes. It will show you the Sleeper's dreams. Or give you a stomach-ache. Usually both." }
    ],
    options: [
      { text: "Eat the blue cakes.", hint: "Gain a Legendary upgrade. Become Haunted.",
        fx: { upgrade: "legendary", curse: "haunted", flag: "lattice_heard" },
        outcome: [
          { who: "narrator", text: "The world goes wide. Seren sees the whole Lattice at once: ten thousand worlds of lanes, each a thought, each a scar. And the mind beneath, which has been dreaming her name for a long time." },
          { who: "prophet", text: "Hah! Now you see like I see! Sorry about the ghosts. They are friendly. Mostly." }
        ] },
      { text: "Eat the plain bread and rest.", hint: "Heal 40% hull.",
        fx: { healPct: 0.4 },
        outcome: [
          { who: "prophet", text: "Bread! Wise kestrel. The dreams will come anyway. They always come for you." }
        ] }
    ]
  },
  {
    id: "corvane_foundry",
    acts: [1, 3],
    title: "The Cold Foundry",
    face: "malvek",
    intro: [
      { who: "narrator", text: "An abandoned Corvane orbital foundry. The crucibles still glow faintly. A recorded message loops on every channel." },
      { who: "malvek", text: "Iron remembers. Every blade forged here remembers the hand that fed it. If you are not Corvane and you are hearing this, you are already dead." }
    ],
    options: [
      { text: "Reignite a crucible and reforge your guns.", hint: "Gain Thermal Infusion. Lose 20 hull.",
        fx: { infuse: "thermal", hp: -20 },
        outcome: [
          { who: "corran", text: "Using Corvane's own fire against them. Old maxim: steal the enemy's hammer, then hit him with it." }
        ] },
      { text: "Loot the cooling-stacks.", hint: "Gain Cryo Infusion.",
        fx: { infuse: "cryo" },
        outcome: [
          { who: "narrator", text: "The foundry's coolant reserves are intact: frost-blue cylinders cold enough to stop a heart. The Kestrel's cannons drink it." }
        ] },
      { text: "Leave before the traps wake.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "seren", text: "Nothing left here but his voice. I'll hear it in person soon enough." }
        ] }
    ]
  },
  {
    id: "rook_wager",
    acts: [2],
    title: "A Game of Bones",
    face: "rook",
    intro: [
      { who: "rook", text: "Long fold, nothing to do. Fancy a game of bones? Stakes are friendly. My friendly is your salt, your friendly is my spare targeting computer." },
      { who: "nahl", text: "Do not play bones with Rook. His bones are carved to lie." }
    ],
    options: [
      { text: "Play him.", hint: "50%: gain 2 weapon levels. Otherwise lose 50 Veyl-salt.", req: { salt: 50 }, chance: 0.5,
        fx: { core: 2 },
        outcome: [
          { who: "rook", text: "...She palmed the bones. She palmed MY bones. Nahl, did you teach her that?" },
          { who: "nahl", text: "I would never. Corran did." }
        ],
        failFx: { salt: -50 },
        failOutcome: [
          { who: "rook", text: "Lady luck's a smuggler too, my lady. Better luck next fold." }
        ] },
      { text: "Decline.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "rook", text: "Sensible. Boring, but sensible. Like a well-made boot." }
        ] }
    ]
  },
  {
    id: "toxin_reef",
    acts: [1, 2, 3],
    title: "The Weeping Reef",
    face: "fence",
    intro: [
      { who: "narrator", text: "An asteroid field slick with venom-algae, harvested by a punk-haired salvager in a battered tug." },
      { who: "fence", text: "Mags Orrel. You want the good stuff? Reef-venom, eats through hull-plate like hot butter. I'll brew it into your munitions. Or don't, and let me get back to being poor." }
    ],
    options: [
      { text: "Buy a dose of reef-venom.", hint: "Lose 35 Veyl-salt. Gain Toxin Infusion.", req: { salt: 35 },
        fx: { salt: -35, infuse: "toxin" },
        outcome: [
          { who: "fence", text: "Pleasure. Don't lick your guns. I mean that." }
        ] },
      { text: "Help her harvest for a cut.", hint: "Lose 10 hull. Gain 40 Veyl-salt.",
        fx: { hp: -10, salt: 40 },
        outcome: [
          { who: "fence", text: "You're handy with a hauling-arm for a lord. Here's your share. Watch the burns, they itch for weeks." }
        ] },
      { text: "Move on.", hint: "Nothing happens.",
        fx: {},
        outcome: [
          { who: "fence", text: "Suit yourself. Reef'll be here. Reef's always here." }
        ] }
    ]
  },
  {
    id: "void_ghost",
    acts: [2, 3],
    title: "The Ship That Folded Wrong",
    face: "comms",
    intro: [
      { who: "narrator", text: "A cargo freighter hangs in space, turned inside out — hull on the inside, cargo on the outside, crew nowhere. It folded and the fold did not close." },
      { who: "varo", text: "My lady, its fold-core is still partly open. A pocket of nothing, held in a cage. It could be put to use. It could also put us to use." }
    ],
    options: [
      { text: "Harvest the open fold-core.", hint: "Gain Void Infusion. Lose 10 max hull.",
        fx: { infuse: "void", maxHp: -10 },
        outcome: [
          { who: "narrator", text: "The cage clicks into the Kestrel's weapon-housing. Nothing looks out from inside it. Seren decides not to look back." }
        ] },
      { text: "Salvage the cargo.", hint: "Gain 55 Veyl-salt.",
        fx: { salt: 55 },
        outcome: [
          { who: "rook", text: "Inside-out cargo still sells. Just tell the buyer to turn it the right way round first." }
        ] },
      { text: "Mark it for the Concord and leave.", hint: "Heal 10% hull.",
        fx: { healPct: 0.1 },
        outcome: [
          { who: "corran", text: "Some things you leave alone. That's not a maxim. That's just sense." }
        ] }
    ]
  },
  {
    id: "morvaine_message",
    acts: [3],
    title: "A Soldier's Debt",
    face: "morvaine",
    intro: [
      { who: "narrator", text: "A sealed Ashguard courier-drone drifts to you, its gold lacquer chipped, its seal a Legate's." },
      { who: "morvaine", text: "Vantaris. If you spared me, consider this a debt repaid. If you did not, consider it a soldier's last testament found by the wrong hand. Either way: use it." }
    ],
    options: [
      { text: "Open the drone's armoury.", hint: "Choose a Rare upgrade. Gain 1 weapon level.",
        fx: { upgradeChoice: "rare", core: 1 },
        outcome: [
          { who: "morvaine", text: "These were my own guns, once. Aim them at the Throne if you must. Aim them well.", if: "spared_morvaine" },
          { who: "corran", text: "Dead man's guns. They shoot the same. Lighter, maybe.", ifnot: "spared_morvaine" }
        ] },
      { text: "Take the drone's medical stores.", hint: "Heal 50% hull.",
        fx: { healPct: 0.5 },
        outcome: [
          { who: "narrator", text: "Ashguard field-medicine: brutal, efficient, and stamped with the sun of the Throne. It works anyway." }
        ] }
    ]
  }
];

})();
