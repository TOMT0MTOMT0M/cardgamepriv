/** English patch notes (same order and structure as updates.data.ts : month → entries → points). Loaded only in English (views/infos.ts). */
import { NEW_YEAR_NOTE_AT, type UpdateMonth } from './updates.data';

export const UPDATES_EN: UpdateMonth[] = [
  {
    month: 'December 2026',
    entries: [
      {
        date: '31 Dec', title: '🎆 New Year: ×2 recharge and a god pack for 2027', tag: 'nouveau', showFrom: NEW_YEAR_NOTE_AT,
        points: [
          '⚡ From 31 December 12:00 to 1 January 12:00 (Paris time): ×2 recharge for everyone, one booster every 2 min 30.',
          '✨ Your very first booster opened in 2027 is a god pack (once only).',
        ],
      },
      {
        date: '18 Dec', title: '🆕 20 new Pop cards', tag: 'nouveau',
        showcase: [
          { id: 'pop-la-panthere-rose-la-panthere-rose', label: 'The Pink Panther' },
          { id: 'pop-darling-in-the-franxx-zero-two', label: 'Zero Two' },
        ],
        points: [
          '🖍️ Classic cartoons & preschool shows: The Pink Panther (6★) and the Inspector, Hello Kitty, The Muppet Show (Kermit, Miss Piggy, Fozzie), Betty Boop, Woody Woodpecker, Calvin and Hobbes, Mafalda, Little Brown Bear, Trotro.',
          '🐑 Animation: Wallace & Gromit, Shaun the Sheep.',
          '💗 Anime: action & dark fantasy: Darling in the Franxx — Zero Two (6★), Hiro, Ichigo.',
          '🎤 French music: Christine and the Queens.',
          '♪ New 6★ music: Mancini’s theme for the Pink Panther, “Kiss of Death” for Zero Two, the Roland-Garros jingle for the tennis 6★, the Dragon Quest Overture.',
        ],
      },
      {
        date: '18 Dec', title: '🍀 Luck, price curve, text size', tag: 'nouveau',
        points: [
          '🍀 Achievements › Luck: from luckiest to unluckiest. Your 6★ pulls compared with what the true odds of your boosters promised, counted from today (ranked after 50 boosters).',
          '📈 Card sheet: the curve of its last 20 market sales, with the lowest, the highest and the trend.',
          '🔠 Profile › Settings › Display: text size Normal, Large or Extra large, on phones (the whole game gets bigger).',
          '📲 Profile › Settings: “Install the app” puts the game on your home screen (on iPhone, the gesture is explained).',
          '🖤 On phones, the installed game now opens on the BÉBOU logo instead of the old grey pack.',
        ],
      },
      {
        date: '18 Dec', title: '🎯 The pity counter no longer gives things away early', tag: 'corrigé',
        points: ['🎯 With ×5, ×10, event boosters or when switching booster, the pity counter in the header moved as soon as you tapped “Open”: it now waits again for the opening to finish.'],
      },
      {
        date: '18 Dec', title: '⚙️ The opening animation is now in Settings', tag: 'amélioré',
        points: ['⚙️ The booster opening style (the tear and the ones earned with achievements) is now set in Profile › Settings, no longer in a booster’s sheet.'],
      },
      {
        date: '18 Dec', title: '⭐ 49 cards change stars', tag: 'amélioré',
        points: [
          '⭐ Legends moved up: Senna, Fangio, Lauda, Graf, Sampras, Agassi, Coppi, Indurain and Di Stéfano become 6★; Stewart, Clark, Häkkinen, Piquet and Fignon 5★; Kerber and Goolagong 4★.',
          '🎮 Dragon Quest: the Slime becomes 6★, Dragonlord and Zoma 5★, Erdrick 4★. The 5 Hextech skins at 1★ join the rest of the line at 5★. Hawkeye, Black Widow and Star-Lord (Marvel Rivals) become 4★.',
          '📺 Merry joins Pippin at 6★. Koh-Lanta: fewer 6★ (Dartois, Castel, Boucher and the poles challenge at 5★). Friends: supporting roles moved up (Gunther and Janice 4★).',
          '🔁 Cards you own get their new stars automatically.',
        ],
      },
      {
        date: '18 Dec', title: '📚 Albums: re-rated cards are back in their place', tag: 'corrigé',
        points: ['📚 A card whose stars had changed stayed with its old tier (a former 2★ turned 6★ among the 2★), and added cards ended up at the end of the album: every album is sorted from 6★ down to 1★ again. Pokémon (Pokédex order), Valorant, LoL and CS are unchanged.'],
      },
      {
        date: '17 Dec', title: '🏅 Album achievements: every title has its badge', tag: 'amélioré',
        points: ['🏅 The 108 unique titles from the rebuilt themes showed a “?” instead of their badge: each one now has its own (the Triforce, the Vice City palm tree, the lightsaber, the Eiffel Tower…).'],
      },
      {
        date: '16 Dec', title: '⚔️ Battle: you can finally see the cards', tag: 'amélioré',
        points: [
          '🃏 The replay reels now spin through the real cards pulled, with their design, and stop on the best one of each booster.',
          '📦 Under each player, the round’s booster is shown card by card (latest first), not just its rarity.',
          '🖥️ On computer, the arena is wider and the cards bigger.',
        ],
      },
      {
        date: '16 Dec', title: '⚔️ New: Battle replaces Pack Battle and Battle Royale', tag: 'nouveau', featured: true,
        lead: 'One game to face off at opening: everyone opens the same booster line-up, and the biggest star total takes every card. No need to be online at the same time any more.',
        points: [
          '🎮 Games › Battle: 1v1, teams (2v2, 3v3, 4v4) or free-for-all with up to 8 players.',
          '🪙 You stake coins (the shop price of the boosters), no longer your stored boosters. Your stake is locked as soon as you create or join.',
          '📦 The creator picks the line-up (1 to 10 boosters, the event booster during the event) and the latest start (1 to 24 h). Full before then: it starts right away. On time: it starts with the players present (2 minimum, otherwise everyone is refunded).',
          '📺 You don’t need to be there: “Your battle is ready” waits for you in the game, with a round-by-round replay and the result hidden until you watch it.',
          '🤝 In teams, the loot is split evenly. The team’s best player picks the 6★ cards they keep, the others go to their teammates.',
          '🏆 Your won 6★ cards show up in Big pulls with the BATTLE mark, and a battle ranking (wins, biggest win) is in the lobby.',
          '🔒 Public or friends only, a “Rematch” button at the end, and “Challenge” on a friend opens a friends battle. Pack Battles and Battle Royales still waiting are cancelled (nothing had been charged); your past games stay in My games.',
        ],
      },
      {
        date: '16 Dec', title: '🎉 The big overhaul: Video games, World, Sport and Pop culture', tag: 'nouveau', featured: true,
        lead: 'All four themes have been rebuilt: hundreds of new cards, albums grouped by universe, new unique titles and music for almost every 6★. You keep all your cards.',
        showcase: [
          { id: 'jv-final-fantasy-sephiroth', label: 'Video games' },
          { id: 'geo-tour-eiffel', label: 'World' },
          { id: 'spt-zinedine-zidane', label: 'Sport' },
          { id: 'pop-sangoku', label: 'Pop culture' },
        ],
        points: [
          '🎮 Video games: 857 new cards and 40 big albums by universe.',
          '🌍 World: 242 new cards, tidier albums and one 6★ in every album.',
          '🏅 Sport: 71 new cards from lesser-known sports and 57 albums instead of 113.',
          '🎬 Pop culture: 240 new cards and 34 big albums by universe.',
          '♪ 6★ music: almost all of them now play their own music when they drop — the Champions League anthem for football, “Parade” from the Paris Olympics for Olympians, each actor’s cult film theme, the character themes of game and anime heroes, nods for places and cars…',
          '📖 Each theme is detailed just below.',
        ],
      },
      {
        date: '16 Dec', title: '🪶 Lite mode for older phones', tag: 'nouveau',
        points: [
          '📱 New setting in Profile › Settings › Display: the game runs up to twice as fast on an older phone. The 3D is slightly softer, no more blur behind menus, profile decorations stay still.',
          '✨ Cards, rarities, 6★ animations and sounds stay the same. Off by default; if your phone struggles, the game suggests it once.',
        ],
      },
      {
        date: '16 Dec', title: '🎬 Pop culture: 240 new cards and 34 big albums', tag: 'nouveau',
        points: [
          '📚 Small Pop culture albums are merged into 34 big albums by universe (“Fantasy & sagas”, “Animation: Disney, DreamWorks & co”, “Horror & thrills”, “Classic anime”…). The film or show name is still printed on every card. You keep all your cards.',
          '🆕 240 new cards and 49 new universes: Divergent, Wicked, Arcane, The Count of Monte Cristo, Big Hero 6, Mean Girls, High School Musical, Hill House, Shadowhunters, The Penguin, Monster High, My Little Pony, Ninjago, Vagabond, Ashita no Joe… and 21 actors (Zoë Kravitz, Colin Farrell, Zac Efron, Lindsay Lohan…).',
          '✅ A small album you had already finished still counts in your completed albums.',
          '🏆 40 new unique titles: the first player to finish a big album at 100% wins its title forever.',
        ],
      },
      {
        date: '15 Dec', title: '🏅 Sport: 71 new cards and merged albums', tag: 'nouveau',
        points: [
          '📚 Small Sport albums are merged: 113 albums become 57 (“Nordic skiing & biathlon”, “Ice sports”, “Water sports”, “Martial arts & fencing”, “Competitions & trophies”…). You keep all your cards.',
          '🆕 71 new cards from lesser-known sports: the great sumo yokozuna, wrestling, kickboxing, Brazilian jiu-jitsu, NASCAR and endurance racing, the Dakar, padel, trail running, freediving, windsurfing, bowling, polo, lacrosse…',
          '💪 New “Strength & fitness” album: bodybuilding, strongman and CrossFit, with Ronnie Coleman at 6★.',
          '🏆 21 new unique titles: one per big album (“Special One”, “Sensei”, “Old Salt”…), one per group (“Ballon d’Or”, “Olympian”, “Undefeated”…) and “Sports Legend” for the whole theme.',
        ],
      },
      {
        date: '15 Dec', title: '🌍 World: 242 new cards and tidier albums', tag: 'nouveau',
        points: [
          '🆕 242 new cards: two albums, Space and Trees & flowers (new “Nature & space” group), a Dogs & cats album, plus more islands, cities, transport and theme parks.',
          '📚 Albums merged: islands go into “Seas, islands & lakes”, cities outside Europe into “World cities”, Monster and Red Bull into Drinks, Cheeses and Fruits & vegetables into “Market & local produce”, chefs into “French dishes & chefs”. You keep all your cards.',
          '🧹 2,163 filler cards removed (small towns, districts, obscure species): every removed card is refunded at the Forge price.',
          '⭐ Stars reviewed for Mammals and Sea life, and one 6★ in every World album.',
          '🏆 12 new unique titles: one per big album (“European Citizen”, “Great Traveller”…), one per group (“Noah’s Ark”, “Around the World”…), “Master of the World” for the whole World theme and “Gaming Legend” for the whole Video games theme.',
        ],
      },
      {
        date: '15 Dec', title: '🎮 Video games: 857 new cards and 40 big albums', tag: 'nouveau', featured: true,
        lead: 'Video games go from 182 small albums to 40 big albums, with 857 new cards and one unique title per album.',
        points: [
          '🆕 857 new cards, all full art: Honkai: Star Rail, Zenless Zone Zero, Wuthering Waves, Marvel Rivals, GTA VI, Detroit, Hollow Knight, Stardew Valley, Balatro… plus more characters for Zelda, Final Fantasy, Elden Ring, Minecraft and Monster Hunter. In Pop Culture: Winx, Snow White, Inside Out, Billy & Buddy, Kid Paddle…',
          '📚 The 182 small video game albums become 40 big albums by universe (“GTA, Red Dead & Mafia”, “Dark Souls & Elden Ring”…). You keep all your cards. The game’s name is still printed large on every card.',
          '✅ A small album you had already finished still counts in your completed albums. Your wishes and searches on an old album still work.',
          '🏆 35 new unique titles: the first player to finish a big album at 100% wins its title forever (“Triforce Bearer”, “King of Vice City”, “Trailblazer of the Astral”…).',
          '🖼️ If you had picked the cover of an old small album, pick it again on the big album.',
        ],
      },
      {
        date: '16 Dec', title: '♥ Wanted albums: the counter is right again', tag: 'corrigé',
        points: [
          '♥ Albums you wanted before the overhaul that have since been merged still counted toward your 10 wanted albums without showing in the list. The counter now only counts the albums you can see.',
          '🧹 Tick or untick any album: those old hidden wishes are removed and you get your slots back.',
        ],
      },
      {
        date: '14 Dec', title: '🖼️ Card images fixed faster', tag: 'amélioré',
        points: ['🖼️ When we replace a blurry or broken image, it now shows up in the game right away, without waiting for an update. Keep reporting them with 🖼.'],
      },
      {
        date: '14 Dec', title: '🤝 Trades, rebuilt from scratch', tag: 'amélioré',
        points: [
          '🤝 Offers you receive show the cards face to face: what you get, what you give, and who comes out ahead.',
          '♥ Wishes come first, on both sides: your wishes they own and theirs you own (♥ cards and albums), then duplicates, then the rest.',
          '📦 Group trade: when a player has several of your wishes, a single button offers all the cards at once.',
          '📱 On phones, a trade takes 3 full-screen steps: who with, what you want, what you give.',
          '🖥️ On a computer, their cards and yours sit side by side: drag a card onto the offer.',
          '💬 “Trade” is also in your private chats and on your cards.',
          '⏳ An offer with no reply closes after 7 days and frees your cards. Those already older than that close right away.',
        ],
      },
      {
        date: '14 Dec', title: '📱 The menu moves to the bottom, under your thumb', tag: 'amélioré',
        points: [
          '📱 On phones: Shop, Collection, Market, Games and Chat are always at the bottom of the screen. “More” opens Event, Leaderboard and Achievements. The chat button no longer hides anything.',
          '✅ Home: everything waiting for you is gathered at the top of the page (trades received, daily gift, calendar, achievements, missions, friend requests). One tap takes you there.',
          '⏭️ A “Skip” button during the animation of a 6★ card you open from your collection.',
          '🏆 Achievements: “Collect” is at the very top, and a single menu replaces the three rows of buttons.',
          '🧹 On phones: smaller titles, no more cut-off tabs, details by star folded in the collection, and messages show at the bottom instead of covering the tabs.',
          '💻 Tablets and phones held sideways: the menu used to vanish, it is now at the bottom there too. On computers, all 7 tabs are visible; Subscription, Updates, Tutorial and Suggestions move into “⋯” when space is short.',
          '🔥 Forge: the “Burn” bar no longer blends into the cards.',
          '🔢 The badge for trades received was showing on Event instead of Market: fixed.',
        ],
      },
      {
        date: '14 Dec', title: '🖼️ 48 new full-card pictures', tag: 'amélioré',
        points: [
          '🖼️ Darth Vader, Kratos, Batman, Lara Croft, Pain, Yuta Okkotsu, Lucy, Homer Simpson, Freddie Mercury, Shakira, Mike Tyson, David Beckham, Carlos Alcaraz, Dante, Chun-Li, Sub-Zero, Kinder Bueno and 31 others have a new full-card picture.',
          '⚔️ Warcraft: Peon is back to 1★ and Kael’thas to 2★. Your collection follows on its own.',
        ],
      },
      {
        date: '14 Dec', title: '📌 Offer board: picking your cards', tag: 'corrigé',
        points: [
          '📌 “Pick from my collection” opens right away, even with thousands of cards, and you can scroll through your whole collection.',
          '🛟 Your offer no longer closes by itself when the phone lags, and picked cards are marked in the grid.',
        ],
      },
      {
        date: '14 Dec', title: '🏁 The “Album complete” banner no longer loops', tag: 'corrigé',
        points: [
          '🏁 On phones, the game announced every album you had already finished, one by one, each time it opened. Now only an album you have just finished is celebrated, once, with a single banner.',
        ],
      },
      {
        date: '6 Dec', title: '✨ Profile: frames, backgrounds, banners and showcases redrawn', tag: 'amélioré',
        points: [
          '✨ Every photo frame is redrawn with depth, light and material: polished band, pearls, cat ears, rising flames, feathered wings, glossy hearts, laurel, neon tube, candy cane… Same idea, much nicer.',
          '🌌 Profile backgrounds, banners and showcase backgrounds get the same finish. Nothing to redo: whatever you picked stays picked.',
        ],
      },
      {
        date: '6 Dec', title: '🖼️ New 6★ cards go full art', tag: 'corrigé',
        points: [
          '🖼️ 27 6★ cards illustrated over the last few days now go full art, centred on the character: Tanjiro, Rengoku, Mihawk, Bakugo, WALL-E, Chandler, Navarro, Tengen Uzui, Oliver Kahn…',
        ],
      },
      {
        date: '6 Dec', title: '🎵 6★ music, Western anime names, new pictures', tag: 'amélioré',
        points: [
          '🈴 Over 1,100 anime characters now use their usual Western spelling: Tanjiro Kamado instead of Tanjirou Kamado, Kyojuro Rengoku, Satoru Gojo, Shoto Todoroki, Jotaro Kujo… Your cards stay the same, only their names are spelled differently.',
          '🎵 95 6★ cards now have their own music: Homura for Rengoku, Il vento d’oro for Giorno, Blizzard for Broly, The Rumbling for Eren, Binks’ Sake for Brook, To Zanarkand, Welcome to Los Santos, Mario, Zelda, Kirikou, Dallas, The Office…',
          '🖼️ 25 new pictures, including Tanjiro, Rengoku, Mihawk, Yoh Asakura, Navarro and Chandler.',
        ],
      },
      {
        date: '6 Dec', title: '🛒 Much faster market bulk buy', tag: 'corrigé',
        points: [
          '🛒 Market: “Buy all” buys the whole cart at once instead of one card after another.',
          '📦 Opening: the last card, even a 1★, 2★ or 3★, no longer closes at the pace of your taps on the previous cards: it reveals fully and stays a moment before a tap takes you to the recap.',
        ],
      },
      {
        date: '6 Dec', title: '♥ Trades: sort by wishes, and the Forge offers to sell or trade', tag: 'amélioré',
        points: [
          '♥ New trade: a “♥ my wishes” box on the “I ask” side (only the cards and albums you want) and “♥ their wishes” on the “I give” side. Even without the box, wishes come first in the list.',
          '🔨 Forge, with “Keep what players want”: tapping a 🤝 card offers to sell it at the market, trade it with a player who wants it, or forge it anyway.',
          '♥ “Trade with…”: next to each player, how many of your wishes they have as duplicates (♥ 3); those who have some come first.',
          '🤝 Opening recap: “♥ N from your wishes” and “🤝 N a player is after”. Just pulled a duplicate someone wants? “Offer” right from the recap.',
          '📦 Opening (×1, ×5, ×10): the last card stays big until you tap the screen, then the recap.',
          '🐛 Switching players during a trade no longer shows the previous player’s cards (and perfect matches) while loading.',
        ],
      },
      {
        date: '5 Dec', title: '🤝 Easier trades, market and albums, a reward for every login', tag: 'amélioré',
        points: [
          '🎁 Login streak: a gift every day (50 to 200 coins from day 1 to day 6), then 10 boosters on day 7. Day-7 boosters stay yours until you claim them.',
          '📦 Opening ×10 twice in a row now opens 10 boosters the second time too (one used to stay in reserve).',
          '🔨 Forge: cards other players want can now go up for trade (“Offer for trade”), not just for sale. New “Keep what players want” option: quick picks leave them out, and the setting stays on.',
          '🪙 Higher advised market prices (1★ 10, 2★ 30, 3★ 80, 4★ 200, 5★ 600, 6★ 2,000).',
          '🛒 Market: cards with the most stars come first by default, and a green “Owned” tag marks cards you already have. One-tap “My missing” filter, “Buy several” then “Buy all”, and you can change your sale’s price without taking it down.',
          '🏷️ Collection: “Sell” lists several duplicates at once at the advised price (from an album too). Long press (or right-click) a card to protect it. “New” filter for cards since your last visit. The binder flags cards that are no longer yours.',
          '📈 Card sheet: its last 5 market sales (price, stars, date).',
          '🤝 “For you”: perfect matches (each wants the other’s card) come first. On a received trade, “Edit and send back”, even with a player who isn’t your friend. Declined trade: “Offer something else”. Quick messages under a trade (“OK for 2 against 1?”, “Got anything else?”), sent privately.',
          '👀 A player’s profile: “Tradeable” filter on their collection (their duplicates you’re missing) and their wishlist, with “Offer”. Online friends at the top of the list, and “Invite a friend” on your profile.',
          '⏳ Trade listing: under 6 h left, a reminder and “Extend by 48 h”.',
          '📗 Album: “N more cards to finish the album”, with a link to the market, “Who has them as duplicates?” and “📌 I’m looking for this album” (shown on your profile). “Almost done” sort. Finishing an album gets a small celebration and a line in the feed.',
          '🏆 A more colorful leaderboard, with ▲▼ arrows since yesterday, a “By theme” board (Gaming, Pop, Sport, World) and “Find them at the market” under your missing cards. Stars take their rarity’s color everywhere.',
          '📅 A season recap at the end of every season (not just season 0).',
          '📦 ×10 recap: new cards first, then duplicates.',
          '🔔 Notifications: “Market” (auctions, sales, wishlist cards for sale) is set separately from “Trades”.',
          '📶 Settings: “Data saver”, nothing is downloaded ahead of time (handy on mobile data).',
          '☝️ Tapping the tab you’re on scrolls back to the top. Small vibrations on successful actions (Android).',
          '⚡ A profile you’ve already seen shows up instantly.',
          '🖼️ 7 new images: Ecaflip, Marshall Law, Kokomi, Golden Buzzer, Étoile mystérieuse, Télécommande and Jason Grandry.',
        ],
      },
      {
        date: '3 Dec', title: '🏆 Leaderboard redesigned, subscriber roulette', tag: 'amélioré',
        points: [
          '🎡 Subscribers: the daily free bet gives the number AND its colour. Your number comes up? The pot’s coins are doubled.',
          '🖼️ 17 new images: Ryu, Monika, Bonnie (FNAF), Fade, Akame, Shouyou Hinata, Killua Zoldyck, Joseph Joestar, Shiro, Megatron, Elliot Alderson, Chris Evans, Tom Holland, George Taylor, Nagui, Jean-Pierre Pernaut and Questions pour un champion.',
          '🪙 Shop boosters: 300 coins (was 250), event boosters 3,000 (was 2,500). Achievements, calendar and the Forge are unchanged.',
          '🏆 The leaderboard now matches the rest of the game: a cleaner podium, an easy-to-read player table, no more gold gradients or colored bars.',
        ],
      },
      {
        date: '3 Dec', title: '🌟 More 5★, rarer God pack', tag: 'amélioré',
        points: [
          '🌟 A 5★ or better in about 1 booster in 9 (was 1 in 11). 6★ and pity are unchanged.',
          '✦ The God pack is a real event again: 1 booster in 2,000 (was 1 in 1,000). Its contents are unchanged.',
        ],
      },
      {
        date: '2 Dec', title: '🖼️ 14 new images', tag: 'amélioré',
        points: [
          '🖼️ New images for Lord Farquaad, Andrew Neiman, Riza Hawkeye, Cooper, Dark Horse, Xilonen, Lust, Tengen Uzui, Christina Aguilera, Carlito, Oliver Kahn, Christophe Lemaitre, Country: Italy and Clément Faugier chestnut cream.',
        ],
      },
      {
        date: '1 Dec', title: '🦊 Invisible cards on Firefox', tag: 'corrigé',
        points: [
          '🦊 On Firefox, the front of some cards did not show: fixed.',
          '🖼️ New full-card image for Yoruichi Shihouin.',
        ],
      },
      {
        date: '1 Dec', title: '🎵 The right hit for 6★ artists', tag: 'amélioré',
        points: [
          '🎵 68 6★ artists now play a bigger hit: The Weeknd (Blinding Lights), Eminem (The Real Slim Shady), Michael Jackson (Billie Jean), Francis Cabrel (La corrida), Vianney (Je m’en vais)… Sinatra, Tupac, Johnny Cash, Niska and three others had a silent card: they now have their music.',
          '🎵 6★ singles: the original version replaces the covers (Still D.R.E., Snow, Waka Waka, Sweet Dreams, Can You Feel My Heart, Titanium, Crazy in Love, Je te donne); “Je serai (ta meilleure amie)” has its preview.',
          '📚 James Joyce, a writer, moves from World Music to Actors.',
        ],
      },
      {
        date: '1 Dec', title: '👥 Friends and referrals in your profile', tag: 'amélioré',
        points: [
          '👥 The Friends page is now the “Friends” tab of your profile: referral link, adding a friend, incoming requests and your list, all in one place. Incoming requests show on the tab.',
          '🧹 Profile: the “Leaderboard” tab (already in the menu) and the “My profile” line are gone.',
        ],
      },
      {
        date: '1 Dec', title: '🖼️ 9 cards with new art', tag: 'amélioré',
        points: [
          '🖼️ New image for Kirikou, Lucy Heartfilia, Lynyrd Skynyrd, Snoop Dogg, Patrick Sébastien, Bobby Fischer, Lamborghini Gallardo, Heinz Ketchup and Capybara.',
          '🖼️ All of them now fill the whole card.',
        ],
      },
      {
        date: '1 Dec', title: '🌈 More 6★ in boosters', tag: 'amélioré',
        points: [
          '🌈 A 6★ in about 1 booster in 45, pity included (was 1 in 61). Pity stays at 100 and your counter is kept. Other stars barely change.',
          '⚔️ Warcraft: Jaina is now 4★, Anduin and Garrosh 3★, Gul’dan and C’Thun 2★. Your collection follows automatically.',
        ],
      },
      {
        date: '1 Dec', title: '🎯 Pity at 100, simpler roulette', tag: 'amélioré',
        points: [
          '🎯 6★ pity: 100 boosters instead of 200. Your counter is kept.',
          '⚖️ In return, a 6★ drops a little less often before the pity: on average, still about 1 booster out of 60.',
          '🎰 Roulette: your square’s colour doubles the pot’s coins if your number comes up, nothing else. If nobody has the number, the pot carries over.',
          '🔒 Safer sign-in, and the Event tab banner is fixed.',
        ],
      },
      {
        date: '1 Dec', title: '🃏 Cleaner full-size cards, clearer trades', tag: 'amélioré',
        points: [
          '🃏 A card opened full size now only shows its name, its stars and a few large buttons. Album, date, protection, binder, cover: everything is under “More”.',
          '🔁 Trades: searching for a card no longer shows the ones you already have when “I’m missing” is ticked.',
          '✅ “You have it” appears on received and proposed trades, in the trade composer and on a market listing.',
          '❤️ A wish you already got no longer carries the ♥ on the market: it carries the ✓.',
        ],
      },
      {
        date: '1 Dec', title: '🎰 Requested cards, roulette, music and rankings', tag: 'nouveau',
        points: [
          '🃏 46 requested cards: Kokushibo, Yoriichi, Doma, Hawks, Thor and Venom at 6★, plus Perry, EVE, Averell, Sylvester… 6 wrong pictures replaced (Pogačar, Boromir, Donatello…).',
          '🏆 Rankings: 100% albums, King of games (wins and roulette pots) and Fortune (coins earned).',
          '🎯 Achievements: 2 more tiers for 5★ (1,250 and 2,000) and 6★ (500 and 1,000), with coins and boosters. Contracts no longer appear there.',
          '🎰 Roulette: the only colour you can turn on is your square’s, by paying double (green: only on 36). If your number comes up with its colour, the pot’s coins are doubled.',
          '☀️ Cards opened full size are much brighter.',
          '✨ A 6★ animation can no longer be skipped by a double tap, and its music starts with it, before the card.',
          '🎵 New music for 6★ cards from anime, films, series and cartoons. The 14 Wonders play their country’s anthem.',
          '🎟️ The event booster reserve takes the colour of the event.',
          '⚡ Big pulls: the feed scrolls faster, without stutter, and restarts as soon as you close a card.',
          '🔎 Market: the cards for sale are slightly smaller, so they look sharp.',
        ],
      },
      {
        date: '1 Dec', title: '⭐ The big star clean-up', tag: 'amélioré',
        points: [
          '⭐ Nearly 2,800 cards changed stars across the 4 themes: Verstappen, Kaido, Doc Emmett Brown and Coca-Cola go up, lesser-known cards go down. Your collection follows automatically.',
          '🧹 Duplicates merged (London, Rubius, Kevin Owens…) and 4 meaningless food cards removed: refunded at Forge price.',
          '✏️ Names fixed, including every “?” in the food albums.',
          '🎲 Boosters: big stars are rarer again. A 6★ in about 1 booster in 63 (was 40), a 5★ or better in 1 in 11 (was 8). The TV booster, pity and God pack are unchanged.',
        ],
      },
    ],
  },
  {
    month: 'November 2026',
    entries: [
      {
        date: '30 Nov', title: '🔫 2 Katowice 2014 stickers at 6★', tag: 'nouveau',
        points: ['🔫 iBUYPOWER (Holo) and Titan (Holo), Katowice 2014, join the Counter-Strike stickers at 6★.'],
      },
      {
        date: '30 Nov', title: '📺 TV: images and album fixed', tag: 'corrigé',
        points: ['🖼️ La France a un incroyable talent, Touche pas à mon poste ! and Cauchemar en cuisine: the title is no longer cut off.', '📺 Touche pas à mon poste ! moves to the “TV shows & magazines” album.'],
      },
      {
        date: '30 Nov', title: '🎨 Profile: coloured name, photo and banner framing', tag: 'nouveau',
        points: [
          '🎨 Customise › Colour: pick your name colour too. Your profile colour now surrounds the buttons and the showcase.',
          '🖼️ Photo or banner pencil › Reframe: move and zoom your image or GIF.',
          '🏁 The season 0 recap is in Leaderboard › Season.',
          '✨ Big draws slowly scroll on their own.',
        ],
      },
      {
        date: '30 Nov', title: '🔧 Subscription: “I have paid”', tag: 'corrigé',
        points: ['🔧 The “I have paid” button is no longer greyed out: the team is notified as soon as you tap it.'],
      },
      {
        date: '30 Nov', title: '🤝 Trades: you pick the card', tag: 'amélioré',
        points: [
          '🤝 “Offer” a duplicate to a player looking for it: you pick the card you get among their duplicates, your wishes first. “Compose it myself” for another card, other stars or several cards.',
          '💬 Same choice in the chat (“Offer a trade”) and in For you (“Give another card” shows all your duplicates).',
          '🎵 TV 6★ cards have their music: the show’s theme when it exists, otherwise a mood track.',
          '📰 Updates sorted by type, the big ones on top.',
        ],
      },
      {
        date: '30 Nov', title: '📱 Phone header', tag: 'corrigé',
        points: ['📱 During an event, the profile picture stays on the same line as your reserves.'],
      },
      {
        date: '30 Nov', title: '📺 Limited booster in the header', tag: 'amélioré',
        points: ['📺 The limited booster reserve and the time left are now at the top, left of your boosters: the shop banner is gone. Tap the pill to open its sheet.', '🏁 Leaderboard: a past season’s podium shows the real rank, ties included.'],
      },
      {
        date: '30 Nov', title: '📺 717 TV cards', tag: 'nouveau',
        points: [
          '📺 A new “Television” group in Pop Culture: 717 cards, 12 albums (Koh-Lanta, Fort Boyard, reality TV, game shows, talent shows, hosts, channels…), including 74 × 6★.',
          '🗳️ Your answers to the TV survey helped pick the cards.',
        ],
      },
      {
        date: '30 Nov', title: '♛ Album achievements: two filters', tag: 'amélioré',
        points: ['♛ In Achievements → Album achievements: “Leading” shows the titles you already hold or whose race you lead, “♥ I want” those of your wanted albums.'],
      },
      {
        date: '30 Nov', title: '🏁 Your season 0 recap', tag: 'nouveau',
        points: [
          '🏁 Season 0 is over: ranking locked on 30 November at 10 pm (Paris time), rewards handed out. Season 1 begins at midnight: everyone starts from zero on the season leaderboard (nothing counts between 10 pm and midnight).',
          '🎞️ Your season 0 recap opens once on its own: your rank, boosters opened, days played, your 6★, your finest card and more, in a few screens.',
          '👤 Watch it again anytime from your profile (“Season 0 recap”).',
        ],
      },
      {
        date: '30 Nov', title: '🎄 Version 3: the Christmas update', tag: 'nouveau', featured: true,
        lead: 'V3 is here, just in time for Christmas. Your collection is safe: cards, coins, boosters, achievements – nothing was lost.',
        points: [
          '📺 TV Pack: the limited booster, for one week (until 7 December, 10 pm Paris time). 1 free right away then 1 every hour (3 in reserve, 5 for subscribers), 2,500 coins each, without touching your normal boosters.',
          '🍀 TV Pack: much better rates – 2% 6★, 4% 5★ and 10% 4★ per card. A 6★ in about 1 booster out of 10, versus 1 out of 40 usually.',
          '🎨 New boosters: fully redesigned packs, one per theme, and the limited booster in the event’s colours. The card back follows: one single back, the same for every card. New pack openings to win: Roll-Down, Window…',
          '🎖️ New achievements: bigger rewards (up to 12,500 coins + 20 boosters), 27 very long tiers and pack openings to unlock.',
          '♛ Album achievements: be the first to complete a collection to win its unique title and badge, yours alone forever (Marvel MCU → “Avenger”). 83 titles up for grabs, in Achievements → Album achievements. Each title shows its badge, your % of cards and the player leading the race.',
          '👤 Rebuilt profile: Friends and Settings tabs (language, sound, vibrations, notifications, offline mode, account), header and showcase lined up, your unlocked background on the sides. Friends now live in the profile. Achievements now share the album achievements’ look.',
          '♥ Subscription: a “Pay with Wero” button that opens Wero directly (QR code on computer).',
          '🛒 Also: a rebuilt market, auctions, new notifications (details just below).',
          '🎄 Tomorrow, 1 December: the Advent calendar opens in the Event tab.',
        ],
      },
      {
        date: '30 Nov', title: '🛠️ Trades, market, Warcraft and music', tag: 'amélioré',
        points: [
          '🤝 Trades: “Ask” now lets you pick the card you give among your duplicates; the ones the other player wants come first.',
          '🛒 Market: 30 cards for sale per player (instead of 10), 50 for subscribers.',
          '⚡ Opening ×5 / ×10 with “Straight to 4★”: it now starts much faster.',
          '⭐ Warcraft: Deathwing is now 6★; Sylvanas and Thrall 5★; Jaina, Alexstrasza, Kil’jaeden, Onyxia, Sargeras, the Warglaives of Azzinoth, Xal’atath and Tyrande 4★; Garrosh, Varian, Doomhammer, Anduin, Alleria, Ner’zhul, Yogg-Saron and Ysera 3★; Gul’dan, Malygos and C’Thun 2★; Vol’jin 1★.',
          '⭐ Taro Sakamoto is now 6★. “Hélène Coursevent” is now Vereesa Windrunner.',
          '🎵 New music on 6★ video game cards (Pac-Man, Tekken, Resident Evil, Persona, Undertale…).',
          '🏆 November season: Hugo and Bébou Magizz finish joint 1st with the same rewards; the next players are 2nd and 3rd.',
        ],
      },
      {
        date: '28 Nov', title: 'V3: new market, auctions, event booster, achievements', tag: 'nouveau',
        points: [
          '🛒 Market redone: Buy · Sell · Trades · My activity. The card is the listing: price, gap to the suggested price, seller. Sell = your collection as a grid, duplicates first.',
          '🔨 Auctions: put a card up for auction (24, 48 or 72 h, closes at 9 pm). Your coins are held while you lead and returned right away if someone outbids you. A bid in the last 5 minutes extends the auction by 5 min.',
          '♥ A card you want put up for sale or auction notifies you (notification + badge). In chat, a shared card tells you if you’re missing it, with “Propose a trade”.',
          '⏳ Event booster: its own reserve, 1 free every hour (up to 3, 5 for subscribers), and it can be bought for 2,500 coins. It no longer uses a regular booster.',
          '🍀 Event booster: much better odds — 2% 6★, 4% 5★ and 10% 4★ per card (a 6★ in about 1 booster out of 10). One event a month, for a week.',
          '🎖️ Achievements: rewards reworked (in boosters, up to 12,500 coins + 20 boosters), 27 new very long tiers, and a preview of the booster openings to win.',
          '👤 Cleaner profiles: aligned header, bigger banner, the profile animation now shows over a GIF banner. “Challenge” button on a profile and on a friend’s row.',
          '👥 Add a friend: players show up from 2 letters. Pack Battle and Battle Royale: rules in 3 steps.',
          '🔔 New notifications: “your streak ends at midnight” (8 pm), finished missions or daily gift not collected yet (once a day at most), roulette result when you bet.',
          '⚡ Friends’ profiles: their collection stays on your phone and opens instantly after the first time. Club list: “recently active” instead of “online”.',
        ],
      },
      {
        date: '20 Nov', title: 'V3: Event tab, unique titles, roulette in colour', tag: 'nouveau',
        points: [
          '♥ Subscription at €5 a month to support the game (servers and development): +5 booster reserve, your own Bebou card, and the monthly vote. Paid with Wero, one month at a time. No advantage on pulls.',
          '🎄 New Event tab: the Advent calendar shaped like a Christmas tree, with its little tune, from 1 to 24 December. One door a day (coins or boosters), missed days can be caught up until the 31st, and door 24 hides a God Pack.',
          '❄️ Christmas cosmetics to win by opening doors: a badge, two titles and a frame.',
          '♛ Unique titles: the first player to complete Valorant, Naruto, Pokémon or League of Legends wins a title nobody else will ever get (Radiant, Hokage, Pokémon Master, Challenger). It shows next to their name, and every title is in Achievements → Album achievements.',
          '🎡 Roulette: the wheel and the mat are now red, black and a single green. Pay double to put a colour on your number: if nobody has the number that comes up, its colour takes the pot.',
        ],
      },
      {
        date: '14 Nov', title: '🚀 Version 2: the biggest update yet', tag: 'nouveau', featured: true,
        lead: 'Your collection is safe: cards, coins, boosters, achievements, binders – nothing was lost. And to celebrate: 🎁 50 free boosters for everyone.',
        points: [
          '💬 Chat: the lounge for everyone and private messages. Type @ and the first letter of a name to mention someone: they get a notification.',
          '🛒 Market: sell a card at a fixed price in coins or put it up for trade, right in “For you”. Buy other players’ cards: first to buy gets it.',
          '🤝 Trades: under each card, see who has it, who sells it, who wants it and its average price. “For you” sets up ready-made trades from your wishes, in one tap.',
          '🏆 Seasons: every month, a ranking of the new cards you win, with boosters for everyone at the end. The first one ends on 30 November.',
          '⏳ Booster of the moment: a limited edition, with its countdown at the top of the shop.',
          '🪙 Boosters for coins: buy as many as you want, still 250 coins each.',
          '🃏 New cards: over 3,000 more, {CARTES} to collect.',
          '✨ 6★ cards: each has its own staging, 6★ Music and anime cards play their clip, and nearly all are full art.',
          '🎲 Games: Pack Battle, Battle Royale and the Roulette, with its wheel, a replay of the draw and a reminder 10 min before.',
          '🎖️ Achievements: as badges, “2/7” and your progress; one tap shows what you’re missing.',
          '📊 Leaderboard: your rank, and what you need to pass the player just above you.',
          '🔊 Sound and opening: brand-new, softer sound and a more real booster tear.',
          '🔔 Notifications: full reserve, trades, friends, chat. On iPhone, add the game to your home screen first.',
          '🌍 English: the game switches to English on its own if your phone or PC isn’t in French (FR | EN button next to the sound).',
        ],
      },
      {
        date: '30 Nov', title: '🔒 Better protection for uploaded files', tag: 'corrigé',
        points: [
          '🛡️ Sending a drop picture can now only affect the file the game has just uploaded.',
        ],
      },
      {
        date: '30 Nov', title: '🖼️ New artwork for 106 cards', tag: 'corrigé',
        points: [
          '🆕 48 cards that only showed their name now have artwork: Jack Skellington, Shin, Rumi, Winnie-the-Pooh, the Gundam…',
          '✨ 58 others got a better full-card image: Gray Fullbuster, Nathan Drake, Leon S. Kennedy, Pluto, Romário, Jennifer Aniston…',
        ],
      },
      {
        date: '30 Nov', title: '🎮 84 requested heroes arrive', tag: 'nouveau',
        points: [
          '🕹️ Video games: Warhammer, Final Fantasy, Elden Ring, Bloodborne (new album), Cyberpunk, Hades, Red Dead…',
          '🎬 Pop Culture: Anna, Pippin and Merry, KPop Demon Hunters, The Hangover, Gumball, Teletubbies, Totally Spies…',
          '✨ All from 4★ to 6★, with 3 new 6★.',
        ],
      },
      {
        date: '30 Nov', title: '🎄 Tonight 10 pm: the Christmas update', tag: 'nouveau',
        points: [
          '⏸️ The game takes a break from 8 pm to 10 pm (Paris time) to install V3. Your collection is kept: cards, coins, boosters, achievements.',
          '📺 During the break, the release screen shows everything: the TV Pack (limited booster for one week, its rules and rates), the new boosters, the new achievements and the unique album titles.',
        ],
      },
      {
        date: '30 Nov', title: '🖼️ Better care for your 6★ artwork', tag: 'amélioré',
        points: [
          '🖼️ Every 6★ pulled now goes past the team: if its artwork isn’t good enough, a better one arrives in the next patch.',
        ],
      },
      {
        date: '30 Nov', title: '📚 23 new Pop Culture albums', tag: 'nouveau',
        points: [
          '⚔️ Anime: Kingdom, Gundam, Fate, Madoka Magica, Initial D, K-On!, Claymore, Kakegurui, Saiki K., Reborn!',
          '🎬 Movies, series and cartoons: Despicable Me, Bambi, 101 Dalmatians, Winnie-the-Pooh, Coraline, Planet of the Apes, Hazbin Hotel, The Punisher…',
          '✨ 168 cards, including 19 6★. Some artwork is coming soon.',
        ],
      },
      {
        date: '30 Nov', title: '🖼️ Reported images now fix themselves', tag: 'amélioré',
        points: [
          '🔎 Tap 🖼 under a card whose image looks wrong: within minutes it’s checked and, if needed, replaced by a better image for everyone.',
          '🔁 If the new one isn’t right either, you can report it too.',
        ],
      },
      {
        date: '30 Nov', title: '🐍 The AK-47 | Fire Serpent goes 3D', tag: 'amélioré',
        points: [
          '🐍 Like the Dragon Lore and the Howl, the 6★ AK-47 | Fire Serpent now comes out of its card in 3D: the serpent on the rifle, the wooden stock and handguard.',
        ],
      },
      {
        date: '30 Nov', title: '🌍 177 new World cards and 2 albums', tag: 'nouveau',
        points: [
          '🍓 New Fruits & vegetables album (under Food) and new Transport album: Titanic, Concorde, TGV, Rafale…',
          '🏙️ Cities (Annecy, Lille, Nantes, Manchester, Bali…), villages from Ardèche, theme parks, chefs, the Big Mac and drinks.',
          '⬆️ Lyon, Marseille, Nice, Bordeaux and Toulouse move up to 5★.',
          '✨ 7 of them are 6★.',
        ],
      },
      {
        date: '30 Nov', title: '🎬 155 actors, directors and creators join', tag: 'nouveau',
        points: [
          '🌟 Tom Cruise, Robert Downey Jr., Scarlett Johansson, Zendaya, Sean Connery, Vin Diesel, Pedro Pascal, Meryl Streep…',
          '🎥 Behind the camera: Spielberg, Nolan, Kubrick, Cameron, Tim Burton, Luc Besson, George Lucas.',
          '😂 From France: Gad Elmaleh, Alexandre Astier, Pierre Niney, Éric Judor, Ramzy Bedia, Florence Foresti…',
          '📺 YouTube: Rémi Gaillard, Anyme, Le Rire Jaune, AmineMaTue, Ultia, Sidemen.',
          '✨ 36 of them are 6★.',
        ],
      },
      {
        date: '30 Nov', title: '🎄 A clearer Advent calendar', tag: 'amélioré',
        points: [
          '🎄 The tree now lies flat: it no longer tilts under your finger.',
          '🎁 No more list of gifts under the tree: each door stays a surprise until you open it.',
          '🔤 An opened door’s gift now fits entirely inside its door, on phone and PC.',
        ],
      },
      {
        date: '30 Nov', title: '🏆 206 new Sport cards', tag: 'nouveau',
        points: [
          '🎾 Tennis and motorsport: Alcaraz, Sinner, Borg, Leclerc, Norris, George Russell, Rovanperä…',
          '🏀 Team sports: Anthony Edwards, Embiid, McDavid, Mahomes, and all 32 NFL teams.',
          '🥊 Combat, Olympic sports and more: Ngannou, Ciryl Gane, Léon Marchand, Noah Lyles, Vingegaard, Firouzja…',
          '✨ 11 are 6★ and 31 are 5★.',
        ],
      },
      {
        date: '30 Nov', title: '🦸 35 heroes are back in their albums', tag: 'nouveau',
        points: [
          '🌟 8 are 6★: Aladdin, Scar, Olaf, Donkey, Tom, Scrooge McDuck, Lucy (Elfen Lied) and Hannibal Lecter.',
          '🎬 Also: Jafar, Puss in Boots, Captain Hook, Tinker Bell, Pluto, Bob the Builder, Samurai Jack, Raphael, Team Rocket, Tyson and Kai…',
        ],
      },
      {
        date: '30 Nov', title: '⚽ 95 footballers join Sport', tag: 'nouveau',
        points: [
          '🌟 Yamal, Haaland, Bellingham, Vinícius Júnior, Pedri, Rodri, Hakimi, Donnarumma, Olise, Musiala, Barcola, Zaïre-Emery, Saliba, Maignan…',
          '🕰️ Legends too: Romário, Sócrates, George Weah, Higuita, Valderrama, Francescoli, Jairzinho, Rivelino, Tostão.',
          '✨ 24 are 6★ and 33 are 5★. They are sorted by position: forwards, midfielders, defenders, goalkeepers.',
          '⬆️ 8 cards gain stars: Kvaratskhelia moves up to 6★; Putellas, Bernardo Silva, Kimmich and João Neves to 5★; Chevalier, Safonov and Pacho to 4★.',
        ],
      },
      {
        date: '30 Nov', title: '🎤 264 artists join Music', tag: 'nouveau',
        points: [
          '🇫🇷 75 French artists: GIMS, Aya Nakamura, SDM, Tiakola, Werenoi, David Guetta, DJ Snake, Magic System, Louane, Freeze Corleone, Théodora, Ziak…',
          '🌍 189 artists from around the world: The Beatles, Rihanna, Taylor Swift, Coldplay, Lady Gaga, The Rolling Stones, Pink Floyd, Billie Eilish, Travis Scott, Amy Winehouse, Mozart…',
          '✨ 94 of them are 6★, each with its own clip; 95 are 5★.',
        ],
      },
      {
        date: '30 Nov', title: '🗂️ Cards in the right albums', tag: 'corrigé',
        points: [
          '🐾 World: birds, fish, insects and reptiles leave “Mammals”; cities and monuments leave “Natural sites”; foreign dishes, snacks, drinks and desserts leave “French dishes”.',
          '🎬 Pop Culture: the Magi characters filed under “Kingdom” join Magi, the film Parasite gets its own album, Lum is back in Lamu, actors and musicians are back where they belong.',
          '⚽ Sport: national teams leave the clubs, beach volleyball and competitions join their own album.',
          '♻️ 79 duplicate cards are merged. With equal stars, your copies move to the card we keep; lower-star versions are refunded in coins at the Forge price.',
          '👋 13 cards of people who aren’t athletes (Christine Lagarde, Haruki Murakami…) leave the game, refunded the same way.',
        ],
      },
      {
        date: '30 Nov', title: '🎮 309 new Gaming cards', tag: 'nouveau',
        points: [
          '🆕 Six new families: Brawl Stars, Clair Obscur, Cuphead, Dota 2, NieR and Doki Doki Literature Club.',
          '⚔️ Bigger families: Warcraft (Frostmourne 6★, Ragnaros, Deathwing), Final Fantasy (Zidane, Rinoa, Terra, Auron, Yuna…), Zelda, Elden Ring (Radahn 6★), Baldur’s Gate, Kingdom Hearts, Persona, Dragon Quest, Digimon, Clash, Roblox, Fortnite and more.',
          '🗡️ Sekiro: Shadows Die Twice joins as a 6★.',
        ],
      },
      {
        date: '30 Nov', title: '🖼️ 129 cards have new art', tag: 'amélioré',
        points: [
          '🎮 Esport players: the wrong pictures (a car, mangoes, a knee, a painting…) give way to the right photo, including 6★ donk, Mata and Chronicle.',
          '✨ The 6★ cards that weren’t full art now are: Gojira, Asuna, Hu Tao, the Nissan GT-Rs, Loch Ness, the Dofus…',
          '🔁 Better pictures on many cards: Goku, Zoro, Tracer, Mercy, Ronaldo, Pogba, John Cena, the Eiffel Tower…',
          'Your cards stay the same: only the art changes.',
        ],
      },
      {
        date: '30 Nov', title: '🎮 Gaming stars reviewed', tag: 'amélioré',
        points: [
          '✨ 29 cards become 6★: Pikachu, Giratina, Groudon, Kyogre, Reshiram, Latios, Koraidon, Miraidon, Samus, Leon S. Kennedy, Cyberpunk 2077, Arthas, Nathan Drake, Dante, Jin, Kazuya, Joker, Doom Slayer, John Marston, GTA: Vice City, Tommy Vercetti, Sans, Creeper, GLaDOS, Gordon Freeman, Phoenix Wright, Yasuo, Thresh and the AK-47 | Fire Serpent.',
          '⭐ 24 cards move up to 5★: Gyarados, Alakazam, Flareon, Sage, the Reaver, Prime, Oni and Ion Vandals, AK Vulcan, AWP Asiimov, Malenia, Silksong, Clair Obscur, Ken, Illidan, Dota 2, Celeste…',
          '🪂 Fortnite: Midas, Peely and Jonesy are now 5★, ten iconic outfits are 4★.',
          '🔪 22 CS knives with dull finishes go from 5★ to 4★; Wakfu classes lose one star (Dofus ones don’t change).',
          '🖼️ Leon, Jin, Kazuya, Tommy Vercetti, Gordon Freeman and Phoenix Wright are reframed to fill the card; Joker and John Marston now stand alone on theirs.',
          'If you already own these cards, they follow their new rarity.',
        ],
      },
      {
        date: '29 Nov', title: '♥ “Wanted” filter, Baldur’s Gate 3 is now 6★', tag: 'amélioré',
        points: [
          '♥ Collection → Albums: the “♥ Wanted” button shows only the albums and families in your wishes, across all themes.',
          '✨ Baldur’s Gate 3 goes from 5★ to 6★.',
          '🎾 Gaël Monfils goes from 4★ to 5★.',
          'If you already own these cards, they follow their new rarity.',
        ],
      },
      {
        date: '28 Nov', title: '🔧 Night notifications, selling on phones', tag: 'corrigé',
        points: [
          '🌙 No more notifications in the middle of the night: between 11 pm and 8 am, they wait until 8 am, as promised in the settings. The roulette reminder also shows the right draw time.',
          '📱 On phones, the “Sell or trade a card” sheet now opens on screen (it used to open at the bottom of the page).',
          '🔨 From December 1st, your duplicates are “to forge or to trade” in the Collection, with a direct link to the Forge.',
        ],
      },
      {
        date: '28 Nov', title: '🖼️ Jubelle has artwork', tag: 'corrigé',
        points: [
          '🖼️ Jubelle (Summoners War) was the last card still without a picture: the card now has its artwork, in the collection and full size.',
        ],
      },
      {
        date: '28 Nov', title: '🔥 Forge → sale: your wanted duplicates go to the market in one tap', tag: 'nouveau',
        points: [
          '🔥 When you forge, if other players want some of your cards (a wish for the card, its album or its family), the Forge offers to put them up for sale. One tap: they go to the market, the rest is forged.',
          '🪙 Suggested price = 1.5× the Forge value: 1★ 8 · 2★ 23 · 3★ 60 · 4★ 150 · 5★ 450 · 6★ 1,500 coins. The market’s “Sell” screen starts from this price too.',
          '🔔 Players who want the card get a notification: “… is selling a card you want”. Just one for the whole batch.',
          '🛒 10 open sales at most: the most valuable cards go first. A card that does not sell stays on sale, you can take it back whenever you like.',
          'Why: forging took one tap, selling took several. Now selling to someone who wants the card is just as easy.',
        ],
      },
      {
        date: '28 Nov', title: '📜 Contracts end on December 1st', tag: 'nouveau',
        points: [
          '📜 On 1 December at midnight (Paris time), contracts stop. Until then, you can still sign them.',
          '🔥 After that, a duplicate is forged for coins, or sold and traded on the market.',
          '🎯 Missions: no more “contract” missions. If your weekly mission asks for contracts, it counts as done on 1 December: all you have to do is claim it.',
          '🎖️ Achievements: the “contract” achievements you’ve already earned stay, with their rewards. The others disappear from the list.',
          'Why: contracts paid more than selling or trading, so nobody was selling or trading anymore.',
        ],
      },
      {
        date: '28 Nov', title: '🪙 New economy on December 1st', tag: 'nouveau',
        points: [
          '📅 A much more generous daily login: day 1 = 250 coins (the price of a booster), +20 each day, ×2 on days 7, 14 and 21, and day 30 = 2,000 coins + 51 boosters. A perfect month brings 18,900 coins instead of 7,050.',
          '🔥 Forge: each day, forged duplicates and booster opening coins pay 100% up to 3,000 coins, then 50% up to 10,000, then 25%. Everything goes back to 100% at midnight. The Forge screen shows how much full yield you have left.',
          '🎲 Roulette, starting now: a card bet = 3 5★ cards (or still 1 6★ card, or 1,500 coins).',
          'Why: the biggest openers were earning more than 10 times more coins a day than everyone else. Logging in every day now really counts.',
        ],
      },
      {
        date: '27 Nov', title: 'One-tap trades: their wishes first', tag: 'amélioré',
        points: [
          '♥ “Ask” for a card from a player now offers them a card they’re looking for first: from their wishlist, and now also from the albums and families they want whole. The message tells you so.',
          '🤝 Same in “For you”, and when someone asks you for a card, “Pick something else” shows cards from your wanted albums first.',
        ],
      },
      {
        date: '27 Nov', title: 'On phones, buttons stay in place', tag: 'corrigé',
        points: [
          '👤 Player profile: “See their collection”, “Offer a trade”, “Message” and “Add friend” now sit under their name instead of spilling over their banner (and on computers, their name is no longer cut off).',
          '📦 Opening recap: the buttons fit inside the panel (“Forge these duplicates” across the full width) and the chat bubble no longer covers them.',
          '🔤 With a large text size on your phone, the Trades tabs stay on one line and the recap no longer slips under the top bar.',
        ],
      },
      {
        date: '27 Nov', title: 'Badges become medallions', tag: 'amélioré',
        points: [
          '🏅 Profile badges are now drawn medallions (booster, cup, book, star, padlock, flame…), each with its own tint.',
        ],
      },
      {
        date: '27 Nov', title: 'Handier everywhere: collection, market, forge, friends', tag: 'amélioré',
        points: [
          '📚 Collection: an “Almost done” row at the top of Albums, with the albums where you’re only 1 to 3 cards short (“−2” on the cover).',
          '📚 Inside an album, tap the theme › family › album trail to jump back up. On phones, filters tuck behind a “Filters” button.',
          '🛒 Market: each listing shows whether you already own the card or it’s on your wishlist, and a “Missing / Wishlist” filter sorts them.',
          '👤 Tap a name (market seller, chat, “among players” under a card) to open their profile. A “Message” button on profiles and friends opens the private chat.',
          '🏆 Leaderboard: tap “you are Nth” to jump to your row, and the “Friends” filter keeps only your friends, with their real ranks.',
          '🔥 Forge: “Forge these duplicates” from the pack summary (nothing burns without your OK), and an “All 4★ and below” chip.',
          '📦 Empty reserve: the summary shows how to get a booster right away (missions, streak, calendar, buying with coins).',
          '🎰 Roulette: “Same bet as last time” puts your number and payment back in one tap.',
          '🎁 Referral: “Share” opens your phone’s share sheet.',
          '🎄 The Advent openings “Frozen tear” and “Christmas star” now play once picked.',
        ],
      },
      {
        date: '26 Nov', title: 'Collection loads faster', tag: 'amélioré',
        points: [
          '⚡ The copy of your collection kept on this device now stays valid much longer, even after logging in again: the game reloads it in full less often at startup.',
        ],
      },
      {
        date: '26 Nov', title: 'Handier collection and missions', tag: 'amélioré',
        points: [
          '🔎 Collection → Albums: the search covers all 5 themes and card names (“Goku” shows his albums and his cards), sorted by theme.',
          '📖 “See the album” under an open card, and in the Cards view an album name opens that album.',
          '★ Pin your favourite albums (star on the cover): they stay at the top of the Albums view, with the last 5 you opened. Kept on this device.',
          '🎯 Missions: “Claim all” claims the daily missions, the bonus and the weekly ones in one go.',
          '› On phones, the arrow of the tab bar gets a dot when a hidden tab on the right has one.',
        ],
      },
      {
        date: '26 Nov', title: 'Card pictures and freshly pulled 6★', tag: 'corrigé',
        points: [
          '🖼️ Leo (Summoners War), Tinky Winky and the Coiffe Kitsou (Dofus) finally have their picture.',
          '✨ A freshly pulled 6★ could stay stuck on the placeholder picture in your collection: it now shows its real picture. Cards already affected fix themselves.',
        ],
      },
      {
        date: '26 Nov', title: 'God pack in a ×5 or a ×10', tag: 'corrigé',
        points: [
          '✦ A God pack opened in a ×5 or a ×10 plays its “GOD PACK” sequence right before its cards, at the end of the big booster: it could play earlier, on ordinary cards. The cards you got were already the right ones.',
        ],
      },
      {
        date: '26 Nov', title: '🎄 The Event tab opens on 1 December', tag: 'amélioré',
        points: [
          '🎁 The Event tab, greyed out until now, opens on its own on 1 December at midnight (Paris time), even if the game is already open: the first door of the Advent calendar is waiting for you.',
        ],
      },
      {
        date: '26 Nov', title: 'Faster start after an update', tag: 'amélioré',
        points: [
          '⚡ After an update, your collection is no longer reloaded in full at launch: the game picks up from the copy kept on your device.',
          '📊 Leaderboard: your row is recalculated as soon as you open it, other players’ every 10 minutes.',
        ],
      },
      {
        date: '26 Nov', title: 'Wallet text fixed', tag: 'corrigé',
        points: [
          '🪙 The Wallet no longer says coins can never be exchanged for cards: with the Market, players can do it between themselves.',
        ],
      },
      {
        date: '26 Nov', title: 'Profile pictures show everywhere', tag: 'corrigé',
        points: [
          '🖼️ An uploaded profile picture only showed on the profile page. It now also appears in the leaderboard, chat, friends, market and games.',
        ],
      },
      {
        date: '26 Nov', title: 'The 14 Wonders of the World are now 6★ cards', tag: 'corrigé',
        points: [
          '🏛️ The 14 Wonders are no longer secret cards: they are 6★ cards like any other, found in the World Pack and the Bebou Pack. Their 3D scene stays the same.',
          '📚 If you already had one, you keep it and it becomes 6★.',
        ],
      },
      {
        date: '26 Nov', title: 'More 6★ cards in full art', tag: 'amélioré',
        points: [
          '🖼️ 26 more 6★ cards are now full art, centred on the face (Ninho, “Libérée, délivrée”…).',
        ],
      },
      {
        date: '26 Nov', title: '5★ and 6★ cards in full art', tag: 'amélioré',
        points: [
          '🖼️ About 650 5★ and 6★ cards with a horizontal photo are now full art, centred on the face, instead of sitting whole inside a frame.',
        ],
      },
      {
        date: '26 Nov', title: 'Better-framed 6★ cards', tag: 'amélioré',
        points: [
          '🖼️ 6★ cards with a square photo (Diam’s…) are now full art, centred on the face, instead of sitting whole inside a frame.',
        ],
      },
      {
        date: '26 Nov', title: '🎄 The Advent calendar', tag: 'nouveau',
        points: [
          '🎁 New Event tab: from 1 to 24 December, one door a day. A missed door can be caught up until 31 December.',
          '📦 In total: 95 boosters, 13,000 coins and, on the 24th, a God Pack with at least one 6★.',
          '❄️ 9 Christmas cosmetics to keep forever: 3 frames, 2 banners, 2 profile animations (snow, northern lights) and 2 booster openings.',
        ],
      },
      {
        date: '25 Nov', title: 'End of season 0: the rewards', tag: 'nouveau',
        points: [
          '🏆 Season 0 ends on 30 November: 1st a God pack, 2nd 20 boosters, 3rd 15 boosters, 4th to 10th 10 boosters, and 1 booster for everyone else from one card earned.',
          '🎖️ The top 3 get the “Season 0 podium” title and the “Season podium” frame; every player who opened at least 100 boosters during the season gets the “Season 0 player” title.',
          '🤫 6★ pity: the counter no longer moves before the 6★ is revealed.',
        ],
      },
      {
        date: '26 Nov', title: 'Artwork for over 350 cards', tag: 'amélioré',
        points: [
          '🖼️ Over 350 cards that had no picture now have one: Dofus, Wakfu, Genshin Impact, Summoner’s War, Fast & Furious, X-Men, esports…',
          '✨ About a hundred pictures replaced, mostly 6★: music, football, esports, anime.',
          '🗂️ French departments and regions now have their own family, separate from countries.',
          '🎵 New background music for 6★ cards: the French theme songs of Code Lyoko, South Park, Yu-Gi-Oh! and Inazuma Eleven, Kaamelott, plus the Zelda and Crash Bandicoot themes (South Park keeps Primus in English).',
          '🎶 Over 100 more clips for 6★ Music cards, and music for Suits, Bakuman, Fortnite, Dofus, Wakfu, Genshin Impact and the 1998 and 2018 world champions.',
        ],
      },
      {
        date: '25 Nov', title: 'The big reshuffle: 848 new cards', tag: 'nouveau',
        points: [
          '🆕 848 new cards: Dofus and Wakfu, Genshin Impact, Summoners War, Studio Ghibli, wrestling, LoL and CS esports, Paralympics, X-Men, Elite, Fast & Furious…',
          '🗂️ Albums sorted differently: football by position (forwards, midfielders, defenders, goalkeepers, managers), cars by origin, a single Ghibli album, Yu-Gi-Oh and Countries & French regions; the Paralympics get their own family; “Songs” becomes “Singles”.',
          '⭐ Over 500 cards change stars (new 6★: Roman Reigns, Nuguri, Canyon, m0NESY, NiKo, Chihiro, Totoro…).',
          '🔁 Duplicate cards (Hulk Hogan actor and wrestler…) are now one: your copies move to the card that stays, nothing is lost.',
        ],
      },
      {
        date: '24 Nov', title: 'Entrance themes, colour sound waves', tag: 'amélioré',
        points: [
          '🎵 Sound waves in colour: bass in the middle, treble on the edges; they follow the kick drum and sparkle on the highs.',
          '🤼 Every 6★ wrestler walks out to his entrance theme: The Undertaker, Stone Cold, The Rock, John Cena, Triple H…',
          '🏆 “Ramenez la coupe à la maison” for Griezmann and Kanté, “RISE” for the LoL World Championship, “Take Over” for ShowMaker.',
          '🎮 League of Legends 6★ play the Summoner’s Rift music (season 1), Palworld its theme.',
          '📺 New openings: Assassination Classroom, Steins;Gate, Detective Conan, Doraemon, Mushoku Tensei, Seven Deadly Sins… Rambo, Aizen, and “Inferno” for the Berserk Eclipse.',
          '🖼️ 42 cards in full art: Perceval and the Joker re-centred, Rimuru, Subaru, Michonne, Thierry Henry, Randy Orton…',
        ],
      },
      {
        date: '23 Nov', title: 'Tighter Roulette, new 6★', tag: 'amélioré',
        points: [
          '🎲 Roulette: just one number per draw. The bet: 1,500 coins, 2 5★ cards or 1 6★ card (4★ cards can’t be bet anymore).',
          '🆕 Two new 6★: Rocket (Galactik Football) and Mount & Blade.',
          '⭐ Harvey Specter and Dwayne Johnson become 6★.',
          '🏀 Daiki Aomine plays “Misdirection” (Kuroko’s Basket).',
          '🖼️ 43 cards in full art: Rem, Rias Gremory, Obi-Wan Kenobi, Rick Grimes, Neymar, Céline Dion, Rayman 2…',
          '🗑️ The Antoine Daniel card is removed from the game.',
        ],
      },
      {
        date: '20 Nov', title: 'Movie and game music, new 6★', tag: 'amélioré',
        points: [
          '📺 The next card drop lands in early December: TV shows, with their contestants and hosts. Tell us which ones you want in the mini survey.',
          '🎬 Movie and video game 6★ cards play the music of their movie or game: Star Wars, Harry Potter, The Godfather, Rocky, Final Fantasy, The Last of Us, Minecraft, Halo… 86 in all.',
          '🕵️ L Lawliet plays “L no Theme” (Death Note).',
          '⭐ Michael Scott, Suguru Getou, Haruka Nanase and Knight become 6★.',
          '🖼️ 36 cards in full art, better framed: Kakashi, Sasuke, Sanji, L, the Joker, Dexter, Brimstone, Scooby-Doo…',
        ],
      },
      {
        date: '17 Nov', title: 'V3: the game feels more alive under your finger', tag: 'amélioré',
        points: [
          '📖 Collection: tap a card and it flies up to the viewer, then lands back in its place when you close it.',
          '👍 Riffle your binders: in the viewer, slide your thumb along the right edge to flip through cards; it slows down on 5★ and 6★.',
          '🔄 A face-down card turns over when you drag it to the right, around its edge.',
          '✂️ Tearing: the booster seal resists notch by notch and a slit of light opens; let go halfway and the fold stays.',
          '🎵 End of an opening: your coins arrive all at once, with music, on a rolling counter.',
          '🎲 Games: hold your finger down to speed up ×3.5, duel cards flip over, and the roulette ball really bounces.',
          '⚖️ Trades: a balance tips towards the heavier side, and an accepted trade gets sealed.',
          '⚡ Smoother everywhere: booster wheel, viewer, Forge, Workshop, market, Collection scroll wheel, chat with the keyboard, swipeable notifications.',
        ],
      },
      {
        date: '17 Nov', title: 'Series theme songs and new 6★ art', tag: 'amélioré',
        points: [
          '📺 6★ cards from TV series play their theme song: Friends, Game of Thrones, Breaking Bad, Stranger Things, The Sopranos, Malcolm… 56 series and films in all.',
          '🦸 Marvel MCU: the 6★ play Alan Silvestri’s Avengers theme. Hellsing: “The World without Logos”.',
          '⭐ Aelita (Code Lyoko) and Palworld become 6★.',
          '🖼️ 27 cards in full art, better framed: Alucard, Sukuna, Wolverine, Jett, Reyna, Killjoy, E.T.…',
          '🔥 Forge: your duplicates are sorted by star (1★, 2★, 3★…); with many of them, only the 1★ used to show. Nothing was lost.',
          '🛠️ Big pulls: the feed no longer shows some cards three times after switching menus.',
        ],
      },
      {
        date: '15 Nov', title: '6★ music, cards and profile', tag: 'amélioré',
        points: [
          '🎵 6★ music now loops as long as you stay on the card, and songs start at the chorus.',
          '🎶 New music: GODS for Faker, Zeus, Oner and Keria, Ranbu no Melody for Bleach, See You Again for Fast & Furious, Clubbed to Death for Neo… and covers replaced by the original.',
          '⚔️ Demon Slayer: Tengen, Muichirou, Mitsuri, Gyoumei, Obanai and Sanemi become 6★.',
          '⚽ Inazuma Eleven: the European names (Mark Evans, Axel Blaze…).',
          '🎮 Gumayusi becomes 6★. Carlos Ruiz moves to baseball, and “Balde de Ubaldis”, a duplicate of Marion Bartoli, is removed.',
          '🖼️ 79 cards in full art, and better-framed faces.',
          '👤 A roomier profile.',
        ],
      },
      {
        date: '15 Nov', title: 'Cartoons: the theme song of the 6★', tag: 'nouveau',
        points: [
          '📺 A 6★ cartoon card (Marge Simpson, SpongeBob, Captain Harlock, Heidi, Grizzy…) now plays its cartoon’s theme song, when opened and in the Collection: all 55, across 49 cartoons. In English where the English theme differs.',
        ],
      },
      {
        date: '15 Nov', title: 'Collection: choose your layout', tag: 'amélioré',
        points: [
          '🔲 Cards and albums: pick the grid size next to the search. On PC, 2 rows of 6, 4 rows of 8 or 6 rows of 10, always whole on screen. On phones, more and more cards per row.',
          '↕️ Scrolling always stops on a whole row. On phones, the row lines up right under the top of the screen.',
        ],
      },
      {
        date: '15 Nov', title: 'Profile: build your own world', tag: 'nouveau',
        points: [
          '🎨 Customise: a full-screen workshop with a live preview of your profile. On phones it stays pinned at the top, on PC it sits beside the choices.',
          '🖼️ 41 new items: 13 backgrounds (some animated), 13 drawn frames, 9 letterings for your title and 6 showcases. Your colour tints them all.',
          '🔗 Matches: a frame and a background of the same kind react to each other. Fire + Ember, Neon + Synthwave, Pixel + Checkerboard… there are 10.',
          '🔒 Locked no longer means hidden: you see the real item, what to do and how far along you are. Tap it to try it on.',
          '🎖️ Achievements: 49 more tiers (137 in all), from very easy to very long, and a new “Every theme” ladder. Every new item is earned there.',
          '💬 Your frame and title also show in the chat, on your friends’ lists and in the ranking.',
          '🪙 Coins: no more “+N” on every booster while opening. They all arrive at the end, once the cards are revealed, and fill up the counter.',
          '🚪 On your next visit, the game takes you once to “Customise” to show you all this. Close it whenever you like.',
        ],
      },
      {
        date: '14 Nov', title: 'v2.0.1 to v2.0.8: launch touch-ups', tag: 'amélioré',
        points: [
          'Notifications: the game offers to turn them on at each login, and every type is on by default (adjust them in your profile).',
          'Trades: in “Pick something else”, you can ask for any of the other player’s cards (star filters and search); outside their duplicates, they approve.',
          'Wishes: “I want the album” (or a whole family) in one tap, from the album in your Collection.',
          'Pulled card: a “Collection” button to its album, and your progress (15/235 · 2.4%).',
          'Collection: on desktop, 2 rows of 6 cards, one wheel notch = one row, and a “Duplicates” button.',
          'Animations: always on, even if your device asks to reduce them (3D CS skins included).',
          'Collection: scrolling stops row by row, with two full rows always visible on desktop.',
          'Colours: one hue per game, coloured leaderboard bars, and achievements coloured by progress.',
          'Games: a clearly visible graduated rule for Pack Battle and Battle Royale scores, with no light effect at the end.',
          'Big collections: beyond 8,000 different cards, the collection and profile show again.',
          '5★ cards: the “Swiss” frame is back on 5★ cards with a landscape photo.',
          'Battle Royale: on desktop, cards now show large across the full width.',
          'Collection: 5★ and 6★ cards are no longer blurry in the grid.',
          'Clips: a volume slider in the track label, remembered on your device.',
          'Card viewer: “Replay” at the top, buttons tidied under the card, and they fade out when you zoom.',
          'Collection: the filter bar stays stuck at the top when you scroll.',
          'General chat: messages only, drops stay in Big pulls.',
          'Images: 95 more 6★ cards in full art.',
          'English: the big pulls time and a few tabs were displayed wrong, now fixed.',
        ],
      },
      {
        date: '13 Nov', title: 'Fixes: Star Wars and The Mandalorian, Oner and ShowMaker, new images', tag: 'corrigé',
        points: [
          'Star Wars and The Mandalorian: Grogu, the Mandalorian, Cobb Vanth and Koska Reeves move to The Mandalorian album.',
          'Oner and ShowMaker are now 6★.',
          'New images: Iron Man reframed, 15 The Walking Dead cards, Will Smith, Captain America, Winter Soldier, Scarlet Witch, Joey Tribbiani, Jeff Tuche, Rex, Ben 10, ZywOo, Oner, ShowMaker, Dembélé, Fernando Alonso, Ballon d’Or, LaLiga, Zelda, Alan Wake II, PNL, Idol and more.',
        ],
      },
      {
        date: '12 Nov', title: 'More full-art 6★ cards, new images and the real booster rates', tag: 'amélioré',
        points: [
          'Full art: 208 6★ cards whose photo used to sit in a strip now fill the whole frame (photos cropped on the face; covers, cars and groups kept whole on a background taken from the image).',
          'New images for 77 cards: Gojo, Kaneki, Aizen, Byakuya, Lelouch, Minato, Shikamaru, Mulan, Neo, John Wick, Indiana Jones, Louis de Funès, François Pignon, Pierre Brochant, Perceval, Arthur (Kaamelott), Kanye West, Orelsan, Stevie Wonder, One Direction, Thomas Müller, Gerrard, Kanté, Neuer, s1mple, apEX, Keria, Neon, Tracer, Sephiroth, Heineken, the Nissan GT-R, the Skyline R34…',
          'Norman fait des vidéos has been removed from the game.',
          'Booster sheet: the real rates. Per-card percentages now add up exactly (100% in total), the god pack and the pity are counted in (6★: 1 booster in 38.6), so is each card’s chance, and the World Pack shows the chance of its secret Wonders.',
          'The card count shown now follows the real catalogue: {CARTES} cards to collect (locked Bébous are no longer counted).',
          'Clips: American Idiot finally plays American Idiot (it was 21 Guns), Pump It and Bande organisée play the right track, and Francis Poulenc has his own. 20 songs also have the right artist printed (Bad → Michael Jackson, Someone Like You → Adele…).',
        ],
      },
      {
        date: '12 Nov', title: 'The new 6★ Music cards have their clip', tag: 'nouveau',
        points: [
          'Songs, artists and albums that moved up to 6★ now play their 30 s clip when you draw them and in the viewer.',
        ],
      },
      {
        date: '11 Nov', title: 'Pop Culture and Sport: 3,024 new cards', tag: 'nouveau',
        points: [
          'Anime: 1,843 new characters in the series already in the game (Toji Fushiguro, Himiko Toga, Bokuto, Akaza, Escanor, Echidna, Dabi…), from 1★ to 4★.',
          'Music: 1,136 new songs by artists already in the game, from 1★ to 4★.',
          'Sport: 45 Ligue 1 players (Kvaratskhelia, Désiré Doué, João Neves, Lucas Hernandez…).',
          '5★ and 6★ cards don’t change: the collection is simply fuller.',
        ],
      },
      {
        date: '11 Nov', title: 'Trades reworked, booster of the moment and seasons', tag: 'nouveau',
        points: [
          'Trades: under each card, see who has it, who is selling it and who wants it. “For you” sets up ready-made trades based on your wishes: you ask in one tap, then the other player accepts, picks another card or declines. Your “Protect” button keeps a card out of suggestions.',
          'Booster of the moment: a limited-edition booster, with its countdown at the top of the shop.',
          'Seasons: every month, a ranking of the new cards you win, boosters for everyone at the end, and a frame and a title for the podium.',
          'Opening animations to unlock: the burn (Ember achievement) and the fan (Cartographer achievement), to pick from a booster’s sheet.',
          'Also: cards you don’t own show their blurred artwork, gloves and a 3D CS 6★ sticker, apostles in the Eclipse, new sounds for 6★ cards, and a collection that updates faster.',
        ],
      },
      {
        date: '11 Nov', title: '56 songs in 6★, Finn from Adventure Time', tag: 'nouveau',
        points: [
          'New 6★: Give Me the Night, Temperature, Plus près des étoiles, Caravane, Le Temps des cathédrales, Je ne suis pas un héros, Laisse pas traîner ton fils, Gravé dans la roche, Suicide social, Le monde ou rien, Mosaïque solitaire, Avant la douane, and the great classics (Für Elise, Swan Lake, Ride of the Valkyries…).',
          'Anime openings in 6★: Unravel, KICK BACK, Kaikai Kitan, Guren no Yumiya, Sign, crossing field, Peace Sign, Idol, Black Rover, Brave Shine, Snow Fairy, Fly High!! and more.',
          'Moving up to 6★: Locked Out of Heaven, Take on Me, Wonderwall, In the End, Dream On, Every Breath You Take, Californication, L’Aziza, Ne me quitte pas, Petite Marie, La Boulette… Every 6★ plays its clip.',
          'Finn the Human (Adventure Time) arrives in 6★. Gérard Depardieu has been removed from the game.',
        ],
      },
      {
        date: '11 Nov', title: '3D CS 6★ skins and the Eclipse for Berserk', tag: 'nouveau',
        points: [
          'In the viewer, Counter-Strike 6★ skins appear in 3D inside the card: the camera zooms in, then your finger, mouse or gyroscope turns the weapon.',
          'Berserk 6★ cards have their own animation, the Eclipse, both on opening and in the viewer.',
        ],
      },
      {
        date: '11 Nov', title: 'New star sort: Pop Culture, World and Sport', tag: 'amélioré',
        points: [
          'Pop Culture: 530 cards go up in stars, 335 of them moving to 6★ (Leonardo DiCaprio, Morgan Freeman, Louis de Funès, Bruce Lee, Asterix and Obelix, the Bleach captains, Blue Lock…).',
          'World: 75 cards change stars (Paris, Heineken and the Nissan GT-R move to 6★, for example).',
          'Sport: 287 cards change stars (Ousmane Dembélé, T1 and Rey Mysterio move to 6★). Antoine Dupont, Tadej Pogačar, Naoya Inoue and Hikaru Nakamura leave 6★.',
          'Cards you’ve already drawn follow automatically: collection, showcase, trades and ongoing announcements.',
        ],
      },
      {
        date: '11 Nov', title: '37 5★ and 6★ cards with a better image', tag: 'corrigé',
        points: [
          'New images for Eminem, Bruno Mars, Chris Brown, Charles Aznavour, Allumer le feu, Tchikita, Mon fils ma bataille, Iron Man, Hulk, Han Solo, Yoda, the Joker, Ron Weasley, Michael Scofield, Fernand Naudin, Jess Day and Jayce.',
          'Anime: Ichigo, Kisuke Urahara, Eren, Giyuu, Shikamaru, Ippo, Aquamarine, Yuno Gasai, Exodia and the Blue-Eyes White Dragon.',
          'Sport: Zidane, Deschamps, Alex Ferguson, Kobe Bryant, Evander Holyfield, Bugha, Footix and WrestleMania. Plus Ratchet and the Maki.',
        ],
      },
      {
        date: '11 Nov', title: 'Sport Pack: 278 new Sport & Esport cards', tag: 'nouveau',
        points: [
          'Esport: new pro players from League of Legends (old and new), Counter-Strike, Valorant, Call of Duty, Apex Legends (Zer0 6★, Reps, Yulariman and Blinkzr 5★) and Fortnite.',
          'Sport: Lin Dan (6★), Lee Chong Wei, Gao Ling and Carolina Marín (Badminton); Shohei Ohtani (6★), Aaron Judge and Bobby Witt Jr. (Baseball); Shai Gilgeous-Alexander (Basketball); Félix and Alexis Lebrun (6★, Table Tennis); Luke Littler (6★), Luke Humphries and Gian van Veen (Darts); The Rock (6★, Wrestling); Remco Evenepoel and Paul Seixas (Cycling); Efren Reyes and Raymond Ceulemans (Billiards).',
          'Moving up to 6★: Antoine Dupont (Rugby), Tadej Pogačar (Cycling), Naoya Inoue (Boxing) and Hikaru Nakamura (Chess) – cards already drawn follow automatically.',
        ],
      },
      {
        date: '10 Nov', title: 'Hugo’s feedback: the Market, bigger cards, faster opening', tag: 'nouveau',
        points: [
          'New Market in Trades: put a card up for sale at a fixed price in coins, and buy other players’ cards in one move (no auctions: first to buy gets it).',
          'Trades in three clear tabs: Market, With a friend, Offers.',
          'Opening: “Direct 4★” goes straight to your first 4★ (or opens the whole booster if there isn’t one), without scrolling through the others; the tear is much quieter.',
          'The pity at the top right now only moves once the booster is finished: no more spoilers.',
          'Contracts: 10 cards for each star level, from 1★ to 5★.',
          'Collection: bigger cards, fewer per row. And you can see other players’ full collections from their profile.',
          'Round shapes and the round font are back on boosters, with touches of colour.',
          'All 5★ cards are full art; anime 6★ cards play their anime’s opening, and the missing clips for 6★ Music have arrived (Au DD…).',
        ],
      },
      {
        date: '10 Nov', title: 'The whole game moves to the Games area style', tag: 'amélioré',
        points: [
          'Collection, Trades, Ranking, Achievements, Friends, Profile, Suggestions: same look as the Games area – black, fine lines, square corners, corner marks.',
          'Big page titles, uppercase labels, more readable text (especially on phones).',
          'Buttons, tabs, menus and windows are identical from page to page. Cards, boosters and the opening don’t change.',
        ],
      },
      {
        date: '10 Nov', title: 'New sound: softer, closer, more precise', tag: 'amélioré',
        points: [
          'All the everyday sounds are redone with “materials”: cardboard, felt, wood, crumpled foil – no more shrill beeps.',
          'Everything you touch answers with a small, muffled “tock”, placed right where you touch.',
          'Whooshes follow the speed of the animations, and impacts land exactly on the frame.',
          'Lighter on phones: sounds are built once at launch, then simply replayed.',
        ],
      },
      {
        date: '10 Nov', title: 'Profile: drag-and-drop showcase, clearer page', tag: 'amélioré',
        points: [
          'Showcase: tap a card in your collection to add it, tap it again to remove it. Drag it onto a slot to place it, drag showcase cards to reorder them, or out of the showcase to remove them (on a phone: hold the card, then drag).',
          'While you choose, the showcase stays at the top of the screen; “Auto-fill” fills the empty slots with your best cards.',
          'Tidier profile dashboard: three key figures, then Activity, Collection, Rarities and Universes, with a colour code (blue = progress, green = activity, gold = achievements, rainbow = 6★).',
        ],
      },
      {
        date: '10 Nov', title: 'Your suggestions handled faster', tag: 'amélioré',
        points: [
          'Tom and Hugo have a new tool to read your suggestions and reported cards, and to sort out your issues (missing boosters, referral, blocked trade) in seconds. Keep reporting everything in the Suggestions tab!',
        ],
      },
      {
        date: '10 Nov', title: 'Always the latest version', tag: 'amélioré',
        points: [
          'When an update is released, the game updates itself the next time you reopen it (or come back to it), even when installed on your home screen. Never during a booster opening, and you stay logged in.',
          'Display issue? Profile menu → “Repair and update”: the game clears its caches and reloads the latest version.',
        ],
      },
      {
        date: '10 Nov', title: 'Ranking fixed', tag: 'corrigé',
        points: [
          'The ranking had stopped showing since collections grew so much: it’s back, and opens faster.',
          'Your row is up to date as soon as you open the ranking; other players’ rows refresh every 5 minutes.',
        ],
      },
      {
        date: '10 Nov', title: 'Survey: you choose what comes next', tag: 'nouveau',
        points: [
          'A one-minute survey opens when you log in: the universes you want to collect, the new game features that tempt you, your rating of the game and a free comment. The answers decide what arrives first.',
          '“Later” closes it: it comes back an hour later, until it’s filled in.',
        ],
      },
      {
        date: '10 Nov', title: '6★ cards: their scene everywhere', tag: 'amélioré',
        points: [
          'Opening a 6★ card in Collection, Trades, Contracts, Profile or Big draws replays the scene of its family (cartridge, vinyl, manga panel, tunnel…), then the card flips. One tap skips the scene; “Replay” runs the full version again.',
          'All 26 scenes have been reworked: the scene’s card is the real brushed-aluminium back, it blends into the card seamlessly, and the text is more readable on phones.',
        ],
      },
      {
        date: '10 Nov', title: 'Berserk: six new cards', tag: 'nouveau',
        points: [
          'Six new Berserk cards beyond the Golden Age, in the Pop Culture booster: Femto, the Skull Knight and Guts (Berserker Armour) in 6★, Schierke, Farnese and Serpico in 5★.',
          'The Eclipse: a booster hiding a 5★ or 6★ Berserk card gives itself away – its glow turns blood red, then, once opened, the black sun rises over a lake while “Behelit” plays in the background.',
        ],
      },
      {
        date: '9 Nov', title: 'Trades: “Accept” fixed, and find who has a card', tag: 'nouveau',
        points: [
          'The “Accept” button on a received trade works first time (you sometimes had to tap the thin balance bar in the middle first).',
          'Trades → “Find a card”: search for any card in the game, then “Who has it?” shows the players who own it and how many spares they have. “Trade” opens the trade with the card already requested: all that’s left is to choose what you give.',
          'Collection: “Find an owner” on a card’s sheet, and tapping a card you’re missing directly shows who has it.',
          'More flexible card search everywhere: several words in any order (“pikachu pokemon”, “messi foot”), ignoring accents and apostrophes, the universe or artist, the number, or “6★” for stars.',
        ],
      },
      {
        date: '8 Nov', title: 'God pack, trades fixed and everything that has changed since V1', tag: 'nouveau',
        points: [
          'GOD PACK: 1 booster in 1,000 is a god pack. Only 4★ cards and above, at least one 5★ and one 6★, and its own animation on opening. The whole gang is notified when someone opens one.',
          'Trades: the “Accept” button on a received trade works again (it had become unreadable and didn’t always respond). It now opens a “Yes, trade” confirmation that stays on screen, and if the trade gets stuck, the reason stays written in the trade.',
          'Faces: over 600 cards recropped so the whole face is visible, and no longer hidden under the name.',
          'Patrick Bruel and everything related to him (his songs, Le Prénom) have been removed from the game.',
          'Pack Battle: draws twice as slow, the two cards of the draw shown large in the centre, and both columns the same size at the end.',
          'Battle Royale: you can wager from 1 to 5 boosters, the same number for everyone. The total stars of all your cards break the tie.',
          '“Image to review”: a button in every viewer (collection, profile, trades, contracts, opening) to report a broken or missing image in one tap.',
          'New artwork for 27 5★ and 6★ cards (Michael Jordan, Usain Bolt, Altaïr, Ciri, Edward Elric…).',
          'Cards that had no real image have been removed from the game (5★ and 6★ stay while we find them one).',
          'Rarities revised: some stars mostly known outside Europe and the United States drop in stars.',
          'Pitbull: the clip played is now “International Love”.',
          'Discord: drawn 6★ and secret cards are announced there with the card shown face up, large, and the player’s name. Logged in with Discord? You automatically get the “Card” role on the server.',
        ],
      },
      {
        date: '7 Nov', title: 'Version 1 – Bébou Cartes', tag: 'nouveau',
        points: [
          'Season 1: everyone starts from zero. Sign up with Discord or a simple nickname, 15 free boosters and double recharge during your first 24 hours.',
          'The roulette starts with a base pot: coins and a 6★ card gifted by the club.',
          '{CARTES} cards to collect across 4 themes – Gaming, Pop Culture, Sport and World – plus secret cards.',
          '5 boosters (Bebou, Gaming, Popculture, Sport, World), 1 free booster every 5 minutes (up to 15 in reserve), openings by 5 or 10.',
          'Collection by families and albums, binders, the forge and Contracts to turn your duplicates into something new.',
          'Direct trades between friends and an offer board open to everyone.',
          'Tiered achievements: every tier comes with a reward – coins, boosters, titles, badges or animated frames.',
          'Customisable profile, ranking, friends and referral, Games area.',
          'One big update a month: new cards, new features. Everything will be announced here.',
        ],
      },
    ],
  },
];
