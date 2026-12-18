// Update v44.00 (December 5, 2026): Fortnite Infinite begins (Infinite: Season 1, Barrier Bay).
// Launch weekend: POIs and lore weren't on the wiki yet.
(function(){
const INF=G+"Infinite:_Season_1",INFC=G+"Infinite",BB=G+"Barrier_Bay",MRP=G+"Mark_Rein";
const i=SEASONS.findIndex(s=>s.id==="C7MS");if(i<0)throw new Error("no group C7MS");
SEASONS.splice(i+1,0,{id:"INFS1",ch:"Infinite",name:"Season 1",sub:"New Future",page:"Infinite:_Season_1",qs:[
 ["e","What is this season's new Battle Royale map called?","Barrier Bay",["Horizon Coast","Infinity Isle","Wallside Shores"],"It arrived with Update v44.00 on December 5, 2026.",BB],
 ["e","What separates Barrier Bay from the rest of its landmass on the eastern side?","A giant wall",["A giant canyon","A frozen sea","A river of lava"],"This season's teasers promised \"The Wall has a few secrets.\"",BB],
 ["e","Which naming convention did Fortnite drop when Infinite began this season?","Numbered \"Chapter\" names",["Numbered seasons","Battle Pass tiers","Named locations on the map"],"Infinite is occasionally called Chapter Infinite or Chapter ♾.",INFC],
 ["m","Unlike every Battle Royale map before it, Barrier Bay isn't an island. What is it?","A continent",["A peninsula","A floating sky island","An archipelago"],"It's part of a larger landmass.",BB],
 ["m","What is Barrier Bay's codename?","Vega",["Athena","Apollo","Helios"],"Earlier maps had Greek-myth codenames like Athena, Apollo and Helios.",BB],
 ["m","Infinite, which began this season, is Fortnite Battle Royale's which major installment?","Eighth",["Seventh","Ninth","Tenth"],"The ♾ symbol can be read as a sideways 8.",INFC],
 ["m","Epic's Mark Rein posts one \"word\" before every season. What was his word for this season?","Run",["Plunder","Hackers","Sliding"],"His word for Treasure Hunters was Plunder.",MRP],
 ["m","What is this season's slogan?","The Future has a Beginning.",["The Future Starts Now.","Beyond the Wall.","No End in Sight."],"Infinite: Season 1 began on December 5, 2026.",INF],
 ["h","Barrier Bay's codename breaks the tradition of Greek-myth codenames. What does it reference instead?","A star",["A planet","A constellation","A moon"],"Vega, also known as Alpha Lyrae, is the brightest star in the constellation Lyra.",BB],
 ["h","Barrier Bay is about 13.5% larger than which map, making it the largest Battle Royale map (as of December 2026)?","Oninoshima",["Asteria","Apollo","Helios"],"Oninoshima was Chapter 6's island.",BB],
 ["h","Which Marvel movie did a teaser say was coming to Fortnite Infinite on December 5, 2026?","Avengers: Doomsday",["Avengers: Secret Wars","Spider-Man: Brand New Day","Fantastic Four: First Steps"],"The teaser joked that N00bmaster69 will not return in the movie.",INF],
 ["h","A teaser loading screen for this season asked why the place had what in tactical gear?","A banana man",["A llama","A fish man","A cat"],"The loading screen was called \"NaNa Fight\".",INF],
 ["x","Barrier Bay is the first Battle Royale map since which island not to be based on a real-world location?","Asteria",["Helios","Oninoshima","Artemis"],"Asteria was Chapter 4's island.",BB],
 ["x","According to the Fortnite Wiki, Infinite is the first chapter of what?","Phase 2",["Phase 3","Act 2","Era 2"],"It abandoned the numbered \"Chapter\" naming of its predecessors.",INFC]
]});
const U=G+"Update_v44.00",OOT=G+"Out_of_Time";
const add=(id,...q)=>{const S=SEASONS.find(s=>s.id===id);if(!S)throw new Error("no group "+id);S.qs.push(...q)};
// Battle Pass, Infinite weapons, Runs and LEGO Fortnite Odyssey from the Update v44.00 page (added Dec 6, 2026).
add("INFS1",
 ["e","Which Marvel hero leads this season's Battle Pass in a Doomsday look?","Thor",["Captain America","Iron Man","Loki"],"Doomsday Thor leads the Battle Pass with Shakira and Rosie.",U],
 ["e","Which singer leads this season's Battle Pass alongside Doomsday Thor?","Shakira",["Lady Gaga","Billie Eilish","Ariana Grande"],"The Battle Pass has eight new outfits.",U],
 ["m","What happens when you win a Battle Royale match this season?","Your Run continues in an ongoing match with your loadout",["You start your next match with a Mythic","You become the next match's Boss","You skip the Storm in your next match"],"Winning makes you an Infinite.",U],
 ["m","Which item stays locked this season until someone reaches a 22-win Run?","Mjolnir",["The Infinity Gauntlet","Captain America's Shield","Doom's Arcane Gauntlets"],"Thor's Stormbreaker is available from the start.",U],
 ["m","What can this season's Storm do to Barrier Bay?","Split it into separate safe zones, each with its own winner",["Reverse and grow outward","Freeze everyone inside it","Follow the player in the lead"],"Barrier Bay has a giant wall at its edge.",U],
 ["m","Which new limited-time Zero Build mode arrived this season?","Battle Royale First-Person",["Battle Royale Top-Down","Battle Royale Hardcore","Battle Royale Pistols Only"],"It arrived with Update v44.00.",U],
 ["m","What does this season's Infinite Shatterpoint Shotgun fire?","A slug that explodes into cluster grenades",["A net that traps enemies","Shells that ricochet off walls","A blast that knocks down builds"],"It's one of the new Infinite Rarity weapons.",U],
 ["m","What's the name of the customizable Sprite medic in this season's Battle Pass?","Rosie",["Patch","Mendy","Bandage"],"She's one of the eight new outfits.",U],
 ["m","Which X-Men item arrived this season along with Cyclops' Visor?","Gambit's Deck",["Rogue's Gloves","Storm's Cloak","Jubilee's Sparklers"],"Thor's Stormbreaker and Wall Walkers arrived too.",U],
 ["m","What do this season's Wall Walkers let you do?","Climb walls",["Walk through walls","Build walls instantly","See through walls"],"They arrived with Update v44.00.",U],
 ["m","Which Marvel villain invades LEGO Fortnite Odyssey this season?","Doctor Doom",["Thanos","Loki","Galactus"],"Doomstadt's shield comes down on December 18, 2026.",U],
 ["h","Which of this season's Infinite Rarity weapons deals extra damage with its last round?","Infinite Last Gasp Pistol",["Infinite Shatterpoint Shotgun","Infinite Stampede SMG","Infinite Final Word Revolver"],"It arrived with Update v44.00.",U],
 ["h","What does the Infinite Stampede SMG get while you sprint?","Overdrive and a faster fire rate",["Unlimited ammo","Bullets that pierce walls","Extra headshot damage"],"It's one of the new Infinite Rarity weapons.",U],
 ["h","Which outfit style did gifting this season's Battle Pass unlock?","Wall Warden Peely",["Wall Warden Jonesy","Doomsday Peely","Wall Breaker Peely"],"Doomsday Thor, Shakira and Rosie lead the pass.",U],
 ["h","Which new resource arrived in LEGO Fortnite Odyssey this season?","Fluxstone",["Doomsteel","Starshard","Mythril"],"The Refinery outpost arrived with it.",U],
 ["x","Which outfit could you earn this season by eliminating Infinites?","Rebloomed Night Rose",["Wilted Night Rose","Thorned Night Rose","Night Rose Reborn"],"The Broken Demon's Chains back bling and Radiant Thorns pickaxe were rewards too.",U],
 ["x","Counting from the start, which season of Fortnite: Battle Royale is this?","The 44th",["The 43rd","The 45th","The 40th"],"It's also the first season of Infinite.",INF],
 ["x","What is this season's LEGO Fortnite Odyssey mini LEGO Pass called?","Winter Wishes",["Doom's Winter","Holly Jolly Pass","Frostbuild"],"It includes Crackshot's Cabin and three holiday vehicles.",U]
);
// Out of Time, the Chapter 7 finale.
add("C7MS",
 ["e","Which live event ended this season, and Chapter 7 with it?","Out of Time",["Zero Hour","The End","The Big Bang"],"It took place on December 5, 2026, at 2:00 PM ET.",G+"Treasure_Hunters"],
 ["h","What was the codename of this season's Out of Time live event?","HypeWhale",["HypeShark","GoldenKraken","TreasureWhale"],"Its total download was 2.26 GB.",OOT],
 ["h","Out of Time was the first live event to connect which two game modes at the same time?","Battle Royale and Fortnite OG",["Battle Royale and LEGO Fortnite","Battle Royale and Fortnite Festival","Fortnite OG and Fortnite Reload"],"It played out on Crossbones Isle and Athena.",OOT],
 ["x","What record did this season's Out of Time live event set?","The largest live event file size in Battle Royale history",["The shortest live event in Battle Royale history","The first live event with no countdown","The first live event held in two cities"],"It was 2.26 GB: 507 MB for the Pre-Event and 1.78 GB for the main event.",OOT]
);
// More from the v44.00 patch notes: new weapons, Sprites, Gizmos, Ranked and gameplay changes (added Dec 5, 2026).
add("INFS1",
 ["e","Since Update v44.00, what does a player become when they win a Battle Royale match?","An Infinite",["A Champion","A Legend","A Boss"],"Each win in a row raises your Infinite Level.",U],
 ["e","What does picking up a Victory Crown do this season?","Fully restores your Health and Shield",["Gives you a Mythic weapon","Doubles your XP","Reboots a teammate"],"Crowns can't be carried anymore.",U],
 ["e","Ranked had a full reset this season. From which rank, the lowest one, did everyone climb up again?","Bronze",["Silver","Gold","Platinum"],"Ranks go Bronze, Silver, Gold, Platinum, Diamond, Elite, Champion and Unreal.",U],
 ["m","What ends an Infinite's Run this season?","Getting eliminated",["Leaving the match","Losing your Victory Crown","Dropping your Infinite weapon"],"You can head back to the Lobby and resume your Run later.",U],
 ["m","Where do you find Infinite-tier weapons this season?","Infinite Vaults and Infinite Towers",["Supply Drops and Llamas","Fishing spots","Boss medallions"],"Non-Infinites can carry only one.",U],
 ["m","What do you earn for eliminating an Infinite this season?","Cosmetics and Gizmos",["A free Battle Pass tier","Their Victory Crown","A Reboot Card"],"Infinites are the season's big targets.",U],
 ["m","What does the Knock Tally Shotgun's magazine do this season?","It grows with each knockdown",["It refills on every elimination","It shrinks as you take damage","It never needs reloading"],"It's a new automatic shotgun.",U],
 ["m","What does the new Shield Breaker AR deal extra damage to?","Shields",["Vehicles","Builds","Wildlife"],"It arrived with Update v44.00.",U],
 ["m","What kind of scope does the new Wall Warden DMR have?","A thermal scope",["A night-vision scope","A holographic sight","No scope"],"The Crown Holder AR got a mid-range scope.",U],
 ["m","What does the new Gizmo, the Infinite Anchor, let you keep after you're eliminated?","Your Run level and loadout",["Your Victory Crown","Your Sprites","Your Battle Pass XP"],"Gizmos came with Infinite.",U],
 ["m","What does the new Deployable Extractor Gizmo call in?","An Extraction Crate",["A Supply Drop","A Battle Bus","A Reboot Van"],"The Portable Extractor and Sprite Locator are Gizmos too.",U],
 ["m","What does the new Dirk Sprite do when you crouch?","Cloaks you",["Heals you","Builds a wall","Reveals enemies"],"It's one of ten new Sprites.",U],
 ["m","What does the new Maddival Sprite give you when your Shield breaks?","A Shield Bubble Jr.",["A Small Shield Potion","A Chug Splash","A Crash Pad Jr."],"It's one of ten new Sprites.",U],
 ["m","Which new Sprite boosts vehicles this season?","Fixem",["Stitchup","Cammo","Burdie"],"It adds vehicle health and slows fuel use.",U],
 ["m","Which new Sprite gives you ammo this season?","Cammo",["Durrry","Specks","Nox"],"It grants ammo on level up.",U],
 ["m","What's the max Mastery level for a Sprite this season?","5",["3","10","100"],"After that, you extract it.",U],
 ["h","Which healing items stopped capping at 50 Shield and 75 Health this season?","Small Shield Potions and Bandages",["Slurp Juice and Med Kits","Chug Splash and Shield Kegs","Fish and Apples"],"It came with Update v44.00.",U],
 ["h","How many Infinite-tier weapons can a non-Infinite normally carry this season?","One",["Two","Three","None"],"The Fin Sprite raises it to two.",U],
 ["h","What does the new Fin Sprite let you equip at max level?","Two Infinite Rarity items",["Two Mythic items","An extra inventory slot","Unlimited shield"],"It levels up by eliminating Infinites.",U],
 ["h","What does the new Burdie Sprite share with nearby squadmates?","Healing",["Ammo","Shield","XP"],"It's one of ten new Sprites.",U],
 ["h","What does the new Specks Sprite share with your other Sprites?","XP",["Healing","Ammo","Cooldowns"],"It's one of ten new Sprites.",U],
 ["h","What does the new Durrry Sprite add to containers?","Food that heals more",["Extra ammo","Gold bars","Shield potions"],"It's one of ten new Sprites.",U],
 ["h","Which of these came back from the vault this season?","Striker AR",["Hammer AR","Tactical Shotgun","Heavy Sniper Rifle"],"The Lancehead Pistol and Thunder Pump Shotgun returned too.",U],
 ["h","Which returning Sprites came back on launch day this season?","Water, Ghost and Peeky Peely",["Air, Seven and Aura","Fire, Earth and Zero Point","Dash, Peely and Air"],"Air, Seven, Aura and Zero Point were set for December 12.",U],
 ["h","What does the new Sprite Locator Gizmo spawn?","A buried Chest with a Sprite",["A Supply Drop","A Sprite shrine","An Infinite Vault"],"Gizmos came with Infinite.",U],
 ["h","What changed about the Unreal rank this season?","You can lose it by demotion",["It was removed","It became the second-highest rank","It needs a 10-win streak"],"Ranked also had a full reset.",U],
 ["x","What was this season's Ranked reward for reaching Unreal?","Infinitaxe Pickaxe",["Infinity Carver Pickaxe","Infinity Wrap","Lock On Emoticon"],"The Infinity Carver Pickaxe was the Elite reward.",U],
 ["x","What was this season's Ranked reward for reaching Platinum?","Infinite's Case Back Bling",["Inescapable Siren Spray","Infinity Wrap","Lock On Emoticon"],"Gold earned the Inescapable Siren Spray.",U],
 ["x","What does the Infinite variant of a Sprite give this season?","Sprite Dust in Infinite POIs",["Faster Sprite XP","An extra ability","Double healing"],"Unvaulted variants gain Sprite XP faster.",U]
);
})();
