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
})();
