/* Flavor Guide: everything the page shows lives here.

   steps:       the seven moves. The order matters: a step's number is its place in this list.
   cuisines:    each cuisine's sequence. techs is [what you do, which step it is (1 to 7)], in cooking order.
                pantry lists ingredient ids from below; clicking one opens its note.
                plate: colors for the painted dish [sauce, chunks, garnish], used in the kitchen log.
   ingredients: one entry per ingredient. steps lists the moves it shines in (first = main one).
                how: how to use it. cue: what to look, listen or smell for.
   log:         my kitchen log, newest first. date is optional. dish: if it matches a dish in a cuisine's dishes list,
                that dish gets checked off in "Dishes from my notes". steps: the moves I practiced.
                img: a photo of what I made, from this folder, e.g. "photos/bourguignon.jpg" (square crops look best).
                Without one, the post shows a painted plate in the cuisine's colors.

   Writing: everything except the kitchen log is in ASD-STE100 style. One idea for each sentence, 20 words or
   fewer, active voice, commands for instructions, no contractions or phrasal verbs. One word for one meaning:
   "move" is only one of the seven steps, "aroma" (not smell), "burn" (not scorch), "become" (not turn).
   The kitchen log stays in my own voice. */
var FLAVOR = {

  steps: [
    { name: "Brown", icon: "pan", color: "#C2682A",
      def: "Cook at a high temperature to make new flavor compounds.",
      why: "Above approximately 140 °C (285 °F), amino acids and sugars react and make hundreds of new flavor compounds. This is the Maillard reaction. At a higher temperature, sugars also caramelize. Water keeps a surface at 100 °C. Thus a wet surface steams and does not brown.",
      tips: ["Dry the surface with a towel. If you have time, salt the food before you cook it.", "Do not put too much food in the pan. Cook in batches.", "Do not touch the meat. When a crust forms, the meat releases from the pan."],
      careful: "Brown residue (fond) adds flavor. Black residue is bitter.",
      good: ["beef-chuck", "chicken-thigh", "lamb-shoulder", "onion", "mushrooms", "eggplant", "tomato-paste", "roux", "dried-chili", "tomato"] },

    { name: "Bloom", icon: "drop", color: "#E09A12",
      def: "Heat spices in fat to extract the aroma compounds that dissolve in fat.",
      why: "Many aroma compounds in spices dissolve in fat but not in water. Hot oil extracts these compounds and carries them through the full dish. The heat also adds a toasted flavor.",
      tips: ["Put whole spices in hot fat first. Cook them until they sizzle, pop or become a little darker.", "Then add ground spices. Cook them for 30 to 60 seconds at a lower heat.", "Prepare the next ingredient before you start. To stop the cooking, add the onions or the liquid."],
      careful: "Ground spices, especially paprika, burn in seconds and become bitter.",
      good: ["cumin-seed", "mustard-seed", "cardamom", "cinnamon", "clove", "bay", "star-anise", "sichuan-pepper", "dried-chili", "fenugreek", "curry-leaves", "turmeric", "coriander-ground", "paprika", "berbere", "ras-el-hanout", "cajun-seasoning", "doubanjiang", "curry-paste", "ghee", "niter-kibbeh"] },

    { name: "Build", icon: "garlic", color: "#D4422A",
      def: "Make the flavor base with aromatics, fermented pastes or sauces.",
      why: "When you cook aromatics in fat, they become soft and sweet. Their sharp sulfur compounds become less strong. Fermented pastes add glutamates (savory flavor) and salt. This layer gives most of the flavor to the dish.",
      tips: ["To sweat, cook at low heat with no color. This gives a sweet, clean base.", "To sauté, cook at medium-high heat until the food has some color. This gives more depth.", "Add the onions first and the garlic later. Garlic burns faster.", "Add a small quantity of salt to the onions. The salt removes water and makes them soft."],
      careful: "Burned garlic is bitter. It makes the full pot bitter.",
      good: ["onion", "garlic", "ginger", "scallion", "mirepoix", "holy-trinity", "ginger-garlic-paste", "doubanjiang", "douchi", "curry-paste", "tomato-paste", "coconut-milk"] },

    { name: "Deglaze", icon: "pour", color: "#8C2342",
      def: "Dissolve the brown residue from the pan in a liquid.",
      why: "The fond on the pan contains concentrated browning products. These products dissolve in liquid. When you scrape the fond, its flavor goes from the pan into the sauce.",
      tips: ["Remove the unwanted fat first.", "Add liquid to the hot pan. Scrape the pan with a wooden spoon.", "Boil the wine until it reduces. Then add the stock."],
      careful: "If the fond is black, do not deglaze it. Clean the pan and start a new sauce.",
      good: ["wine", "stock", "shaoxing", "vinegar"] },

    { name: "Braise or simmer", short: "Braise", icon: "pot", color: "#7C7F2C",
      def: "Make the ingredients tender and combine their flavors.",
      why: "Tough cuts of meat contain much collagen. During long, moist cooking below boiling, the collagen slowly changes into gelatin. At the same time, flavors go between the liquid and the solids. Sharp spices become less strong.",
      tips: ["To braise, cover the pot and put the food partially in liquid. To simmer, put the food fully in liquid.", "Keep small bubbles. Do not boil the liquid fast. Fast boiling makes meat tough and dry.", "Many braises taste better on the next day."],
      careful: "Add only a little salt now. The liquid reduces later.",
      good: ["beef-chuck", "chicken-thigh", "lamb-shoulder", "lentils", "tofu", "eggplant", "star-anise", "cinnamon", "bay", "cardamom", "clove", "coconut-milk", "stock", "chocolate"] },

    { name: "Concentrate", icon: "reduce", color: "#4E2A1C",
      def: "Evaporate water to make the flavor stronger and the sauce thicker.",
      why: "Evaporation removes water. Flavor, salt, sugar and gelatin stay in the pot. The sauce becomes thicker and its flavor becomes stronger.",
      tips: ["Remove the lid and increase the heat. Or remove the solids and reduce only the liquid.", "The sauce is ready when it covers the back of a spoon. A line from your finger stays open (nappe).", "A wider pan reduces faster."],
      careful: "Salt also becomes stronger. Taste and add salt at the end.",
      good: ["wine", "stock", "tomato-paste", "coconut-milk"] },

    { name: "Finish", icon: "lemon", color: "#4F8A2B",
      def: "Balance richness, acidity, sweetness, saltiness and freshness.",
      why: "The last changes are for balance. Acid makes the flavor brighter and decreases richness. Salt increases flavor and hides bitterness. Sweetness makes sharp flavors softer. Fat adds body. Fresh herbs add aromas that cooking destroys.",
      tips: ["Taste. Change one thing. Taste again.", "Remove the pot from the heat. Then add acid and herbs.", "At the end, stir in cold butter. The butter makes the sauce glossy."],
      careful: "Fresh herbs and citrus lose their flavor quickly. Add them immediately before you serve.",
      fixes: [
        ["Flat or dull", "Add salt first. Then add a small quantity of acid."],
        ["Too salty", "Add liquid with no salt. Or add acid, fat or a little sugar."],
        ["Too sour", "Add a little sugar, some fat or a little salt."],
        ["Too bitter", "Add salt. Then add a little sugar."],
        ["Too sweet", "Add acid, salt or a little chili."],
        ["Too spicy", "Add fat, dairy or sugar."],
        ["Heavy or greasy", "Add acid or fresh herbs."]
      ],
      good: ["lime", "lemon", "preserved-lemon", "vinegar", "fish-sauce", "palm-sugar", "herbs", "butter", "cream", "garam-masala", "kasuri-methi", "sichuan-pepper", "scallion"] }
  ],

  cuisines: [
    { id: "sichuan", name: "Sichuan",
      techs: [["Brown", 1], ["Bloom fermented pastes", 2], ["Fry aromatics", 3], ["Braise", 5], ["Reduce", 6]],
      dishes: ["Mapo tofu", "Fish-fragrant eggplant"], plate: ["#B8260F", "#F3E4C8", "#4F8A2B"],
      aside: "Fish-fragrant (鱼香) dishes contain no fish. The name comes from the seasonings for fish dishes: pickled chili, garlic, ginger, scallion, sugar and vinegar.",
      pantry: ["doubanjiang", "douchi", "sichuan-pepper", "dried-chili", "garlic", "ginger", "scallion", "shaoxing", "vinegar", "tofu", "eggplant"] },

    { id: "indian", name: "Indian",
      techs: [["Temper whole spices", 2], ["Brown onions", 1], ["Fry aromatics", 3], ["Bloom ground spices", 2], ["Simmer", 5], ["Finish", 7]],
      dishes: ["Chana masala", "Dal makhani"], plate: ["#C46A1A", "#E9C06A", "#4F8A2B"],
      aside: "This cuisine blooms two times. The cook adds whole spices first and ground spices after the onions.",
      pantry: ["cumin-seed", "mustard-seed", "cardamom", "cinnamon", "clove", "bay", "ghee", "onion", "ginger-garlic-paste", "tomato", "turmeric", "coriander-ground", "garam-masala", "kasuri-methi", "lentils", "cream", "lemon", "herbs"] },

    { id: "ethiopian", name: "Ethiopian",
      techs: [["Sweat onions", 3], ["Add spiced butter or oil", 3], ["Bloom berbere", 2], ["Simmer", 5], ["Concentrate", 6]],
      dishes: ["Misir wat", "Doro wat"], plate: ["#A3300F", "#D2632B", "#F4E6CC"],
      aside: "Often, the onions cook slowly in a dry pot before the cook adds fat.",
      pantry: ["onion", "niter-kibbeh", "berbere", "garlic", "ginger", "tomato-paste", "lentils", "chicken-thigh"] },

    { id: "french", name: "French",
      techs: [["Brown", 1], ["Sauté aromatics", 3], ["Deglaze", 4], ["Braise", 5], ["Reduce", 6], ["Enrich", 7]],
      dishes: ["Beef bourguignon", "Coq au vin"], plate: ["#5E1A17", "#8A4A2C", "#E07B2E"],
      aside: "This is the only cuisine in these notes with a deglaze step.",
      pantry: ["beef-chuck", "chicken-thigh", "mushrooms", "mirepoix", "garlic", "tomato-paste", "wine", "stock", "bay", "butter", "herbs"] },

    { id: "thai", name: "Thai",
      techs: [["Fry curry paste in fat", 2], ["Build coconut sauce", 3], ["Simmer", 5], ["Balance sweet, sour, salty", 7]],
      dishes: ["Red curry", "Panang curry"], plate: ["#D5532A", "#F6E4C2", "#3E7A2A"],
      aside: "There is no browning step. The paste gives most of the flavor.",
      pantry: ["curry-paste", "coconut-milk", "fish-sauce", "palm-sugar", "lime", "herbs", "chicken-thigh"] },

    { id: "mexican", name: "Mexican",
      techs: [["Toast chilies", 1], ["Char vegetables", 1], ["Blend", 3], ["Fry sauce", 2], ["Simmer", 5]],
      dishes: ["Mole", "Enchiladas", "Birria"], plate: ["#4A1A12", "#8A3420", "#F2E6D0"],
      aside: "When you fry the blended purée in hot fat, it blooms and becomes thicker at the same time.",
      pantry: ["dried-chili", "tomato", "onion", "garlic", "lard", "cinnamon", "clove", "chocolate", "vinegar", "beef-chuck", "lime", "herbs"] },

    { id: "moroccan", name: "Moroccan",
      techs: [["Brown", 1], ["Bloom spices", 2], ["Braise", 5], ["Concentrate", 6], ["Finish with herbs or preserved lemon", 7]],
      dishes: ["Tagine"], plate: ["#B9661E", "#6E3A1E", "#F2C230"],
      aside: "The cone lid of the tagine catches the steam, and the water drips back into the pot. Thus the braise needs little liquid.",
      pantry: ["lamb-shoulder", "chicken-thigh", "onion", "ras-el-hanout", "ginger", "turmeric", "cinnamon", "preserved-lemon", "herbs"] },

    { id: "cajun", name: "Cajun and Creole",
      techs: [["Brown roux", 1], ["Sauté aromatics", 3], ["Bloom seasonings", 2], ["Simmer", 5], ["Finish", 7]],
      dishes: ["Gumbo", "Étouffée"], plate: ["#6B3A18", "#A1301E", "#4F8A2B"],
      aside: "The cook adds the trinity directly to the hot roux. This also stops the browning of the roux.",
      pantry: ["roux", "holy-trinity", "garlic", "cajun-seasoning", "stock", "bay", "scallion", "herbs"] }
  ],

  ingredients: {
    /* whole spices */
    "cumin-seed": { n: "Cumin seeds", k: "Whole spices", steps: [2, 1],
      how: "In an Indian tadka, cumin is often the first ingredient in the hot oil or ghee. All later ingredients cook in cumin-flavored fat.",
      cue: "The seeds sizzle immediately. In 10 to 30 seconds, they become a little darker and have a nutty aroma." },
    "mustard-seed": { n: "Mustard seeds", k: "Whole spices", steps: [2],
      how: "Put black or brown seeds in the hot oil first. Keep a lid near the pan.",
      cue: "The seeds pop and jump. Wait until most seeds pop. If you do not wait, they taste raw and bitter." },
    "cardamom": { n: "Green cardamom", k: "Whole spices", steps: [2, 5],
      how: "Crush the pods lightly. Fry them whole in fat, or add them to a pot that simmers.",
      cue: "The pods become a little larger and have a floral aroma." },
    "cinnamon": { n: "Cinnamon or cassia", k: "Whole spices", steps: [2, 5],
      how: "Fry a stick for a short time at the start. Keep it in the pot while the dish simmers. Remove it before you serve.",
      cue: "The stick opens a little and has a sweet, woody aroma." },
    "clove": { n: "Cloves", k: "Whole spices", steps: [2, 5],
      how: "Cloves are strong. Use two to four. Fry them with other whole spices, or add them to a braise.",
      cue: "The cloves become a little larger." },
    "bay": { n: "Bay leaves", k: "Whole spices", steps: [2, 5],
      how: "In an Indian tempering, fry the leaves whole. In a French braise, put them in a bouquet garni.",
      cue: "The leaves become glossy and have a strong aroma. Remove them before you serve." },
    "star-anise": { n: "Star anise", k: "Whole spices", steps: [5, 2],
      how: "One star gives aroma to a full pot of red-braised pork or beef.",
      cue: "The aroma becomes sweet, like licorice." },
    "sichuan-pepper": { n: "Sichuan peppercorns", k: "Whole spices", steps: [2, 7],
      how: "Fry them whole in oil for a numbing base. Or toast them dry and grind them. Put them on the finished dish, as on mapo tofu.",
      cue: "Toast them until they have a strong aroma and start to smoke." },
    "dried-chili": { n: "Dried chilies", k: "Whole spices", steps: [1, 2],
      how: "Sichuan: fry them whole in oil until they are dark red. Mexican: toast them on a dry comal, then soak and blend them.",
      cue: "This takes seconds, not minutes. Correct chilies have a strong aroma and are a little larger. Black chilies are bitter. Start again." },
    "fenugreek": { n: "Fenugreek seeds", k: "Whole spices", steps: [2],
      how: "Put a small quantity in a tadka or in niter kibbeh. The seeds become bitter quickly.",
      cue: "Remove them when they are golden brown, not dark." },
    "curry-leaves": { n: "Curry leaves", k: "Whole spices", steps: [2],
      how: "Put fresh leaves in the hot oil near the end of a tadka. Stand back, because the leaves spit oil.",
      cue: "The leaves crackle and become crisp." },

    /* ground spices and blends */
    "turmeric": { n: "Turmeric", k: "Ground spices and blends", steps: [2],
      how: "Add it after the onions, with the other ground spices. Its color and flavor dissolve in fat.",
      cue: "In 30 to 60 seconds, the aroma changes from raw and dusty to earthy." },
    "coriander-ground": { n: "Ground coriander", k: "Ground spices and blends", steps: [2],
      how: "Bloom it with the other ground spices after the aromatics.",
      cue: "It has a citrus aroma and a toasted aroma." },
    "paprika": { n: "Paprika", k: "Ground spices and blends", steps: [2],
      how: "Bloom it at a low heat or away from the heat. Its sugars burn in seconds.",
      cue: "The oil becomes red. Brown spots show that it cooked for too long." },
    "garam-masala": { n: "Garam masala", k: "Ground spices and blends", steps: [7, 2],
      how: "Usually, the cook adds it near the end. This keeps its light aromas.",
      cue: "Add it in the last few minutes of cooking." },
    "berbere": { n: "Berbere", k: "Ground spices and blends", steps: [2],
      how: "Berbere is an Ethiopian chili blend with fenugreek, cardamom and other spices. Bloom it in niter kibbeh after the onions become soft.",
      cue: "It becomes dark brick red and has a strong aroma. If it starts to stick, add a little water." },
    "ras-el-hanout": { n: "Ras el hanout", k: "Ground spices and blends", steps: [2],
      how: "Ras el hanout is a Moroccan blend. The name means \"head of the shop.\" Bloom it in the oil after you brown the meat and before you add the liquid.",
      cue: "It has a strong aroma in 30 seconds." },
    "cajun-seasoning": { n: "Cajun seasoning", k: "Ground spices and blends", steps: [2],
      how: "The blend contains paprika, cayenne, garlic, onion, thyme and oregano. Stir it in after the trinity becomes soft.",
      cue: "Cook it for 30 to 60 seconds. Then add the stock." },
    "kasuri-methi": { n: "Kasuri methi", k: "Ground spices and blends", steps: [7],
      how: "These are dried fenugreek leaves. At the end, crush them between your hands above the pot, as in dal makhani.",
      cue: "The aroma is a little like maple and celery." },

    /* pastes and ferments */
    "doubanjiang": { n: "Doubanjiang", k: "Pastes and ferments", steps: [2, 3],
      how: "This is a fermented paste of broad beans and chili. Fry it in oil at medium-low heat. It makes mapo tofu red.",
      cue: "The oil becomes red (红油, red oil). The paste has a savory aroma, not a raw aroma. This takes 1 to 2 minutes." },
    "douchi": { n: "Fermented black beans", k: "Pastes and ferments", steps: [3],
      how: "Rinse them and chop them roughly. Fry them with the aromatics.",
      cue: "In approximately 30 seconds, they have a strong, savory aroma." },
    "curry-paste": { n: "Thai curry paste", k: "Pastes and ferments", steps: [2, 3],
      how: "Fry it in oil, or in coconut cream that has \"cracked.\" Cracked cream has cooked until the fat separates.",
      cue: "Red oil separates from the paste. The paste has a sweet, toasted aroma, not a raw aroma. This takes a few minutes." },
    "tomato-paste": { n: "Tomato paste", k: "Pastes and ferments", steps: [1, 3, 6],
      how: "Fry it in the fat after the aromatics. Its sugars caramelize, and the heat removes its metallic taste.",
      cue: "Its color changes from bright red to brick red, and it starts to stick." },
    "ginger-garlic-paste": { n: "Ginger-garlic paste", k: "Pastes and ferments", steps: [3],
      how: "Stir it into the browned onions. Fry it before you add the ground spices.",
      cue: "In approximately one minute, the raw aroma becomes weaker." },
    "roux": { n: "Roux", k: "Pastes and ferments", steps: [1, 3],
      how: "A roux is flour that you cook in fat. A Cajun roux changes from blond to peanut-butter brown to milk-chocolate brown. A darker roux has a more toasted flavor, but it makes the sauce less thick.",
      cue: "Stir continuously. Black spots show that the roux burned. Make a new roux." },

    /* aromatics */
    "onion": { n: "Onion", k: "Aromatics", steps: [3, 1],
      how: "Sweat onions for a sweet flavor. Brown them for depth. For an Indian curry, browned onions can take 15 to 20 minutes.",
      cue: "Translucent (sweated), golden (sautéed), dark mahogany (caramelized)." },
    "garlic": { n: "Garlic", k: "Aromatics", steps: [3],
      how: "Add it after the onions, because it burns faster. Cut it smaller for a stronger flavor.",
      cue: "In 30 to 60 seconds, it has a strong aroma and is pale gold. Dark brown garlic is bitter." },
    "ginger": { n: "Ginger", k: "Aromatics", steps: [3],
      how: "Sichuan, Indian, Ethiopian and Moroccan cooks use ginger. Fry it with the garlic.",
      cue: "The aroma changes from raw to sweet and spicy." },
    "scallion": { n: "Scallion", k: "Aromatics", steps: [3, 7],
      how: "Fry the white parts with the aromatics. Put the green parts on the dish at the end for freshness." },
    "mirepoix": { n: "Mirepoix", k: "Aromatics", steps: [3],
      how: "Mirepoix is onion, carrot and celery, approximately 2:1:1. Sweat it for a sweet base. Brown it for a darker braise.",
      cue: "It is soft and translucent. If you brown it, the edges become golden." },
    "holy-trinity": { n: "Holy trinity", k: "Aromatics", steps: [3],
      how: "The holy trinity is onion, celery and green bell pepper. It is the base of Cajun and Creole cooking. Add it directly to the hot roux.",
      cue: "It becomes soft in approximately 5 to 8 minutes." },

    /* liquids */
    "wine": { n: "Wine", k: "Liquids", steps: [4, 6],
      how: "Use red wine for beef bourguignon and coq au vin. Deglaze with the wine. Reduce it before you add stock. This removes the harsh alcohol.",
      cue: "The aroma of alcohol becomes less sharp." },
    "stock": { n: "Stock", k: "Liquids", steps: [4, 5, 6],
      how: "Stock is the usual liquid to deglaze and braise. Homemade stock contains gelatin. The gelatin gives body to a reduced sauce." },
    "shaoxing": { n: "Shaoxing wine", k: "Liquids", steps: [4],
      how: "Shaoxing is a Chinese rice wine. Pour a small quantity around the edge of a hot wok. Or use it to deglaze and braise." },
    "coconut-milk": { n: "Coconut milk", k: "Liquids", steps: [3, 5],
      how: "Use the thick cream at the top to fry the curry paste. The thinner milk becomes the sauce.",
      cue: "The cream has \"cracked\" when drops of oil separate on the surface." },
    "vinegar": { n: "Vinegar", k: "Liquids", steps: [7, 4],
      how: "Vinegar is sharp when you deglaze and bright when you finish. Fish-fragrant eggplant uses Chinkiang vinegar. The chili marinade for birria also uses vinegar." },

    /* fats */
    "ghee": { n: "Ghee", k: "Fats", steps: [2],
      how: "Ghee is clarified butter. It does not burn at high heat. Thus it is a good fat for a tadka." },
    "niter-kibbeh": { n: "Niter kibbeh", k: "Fats", steps: [2, 3],
      how: "Niter kibbeh is Ethiopian spiced clarified butter. The cook simmers it with spices such as fenugreek, cardamom, garlic and ginger. Thus its spices are already bloomed." },
    "lard": { n: "Lard or oil", k: "Fats", steps: [2],
      how: "Use very hot fat to fry a blended chili sauce. The fat spatters.",
      cue: "The sauce hisses and becomes darker and thicker." },
    "butter": { n: "Butter", k: "Fats", steps: [7],
      how: "Remove the sauce from the heat. Stir in cubes of cold butter. The butter makes the sauce glossy and smooth.",
      cue: "The sauce is glossy and smooth. Do not boil it again, or the sauce separates." },

    /* mains */
    "beef-chuck": { n: "Beef chuck or short rib", k: "Mains", steps: [1, 5],
      how: "These cuts contain much collagen and need low heat for a long time. Dry them and sear them in batches.",
      cue: "The meat releases from the pan when it is brown. After 2 to 3 hours, you can cut it with a fork." },
    "chicken-thigh": { n: "Chicken thighs", k: "Mains", steps: [1, 5],
      how: "Thighs with the bone braise well (coq au vin, doro wat, tagine). Thighs stay juicy, but breasts become dry." },
    "lamb-shoulder": { n: "Lamb shoulder", k: "Mains", steps: [1, 5],
      how: "This is a usual cut for a tagine. Brown it. Then braise it with spices until the meat separates easily." },
    "lentils": { n: "Lentils", k: "Mains", steps: [5],
      how: "For misir wat, red lentils become soft and lose their shape in approximately 30 minutes. Whole black lentils for dal makhani take hours." },
    "tofu": { n: "Tofu", k: "Mains", steps: [5],
      how: "Soft tofu simmers gently in mapo sauce. Before this, put it in simmering salted water for a short time. This helps it to keep its shape." },
    "eggplant": { n: "Eggplant", k: "Mains", steps: [1, 5],
      how: "Fry or roast it first. Then simmer it in sauce for a short time. It absorbs flavor like a sponge." },
    "mushrooms": { n: "Mushrooms", k: "Mains", steps: [1],
      how: "Mushrooms contain much water. The water must evaporate before they can brown. Do not put too many in the pan.",
      cue: "They squeak, release their water and then become golden." },
    "tomato": { n: "Tomatoes and tomatillos", k: "Mains", steps: [1, 3],
      how: "Char them on a dry comal or under the broiler. Then blend them for salsas and moles. For Indian sauces, cook them until they are soft and thick." },
    "chocolate": { n: "Mexican chocolate", k: "Mains", steps: [5],
      how: "Melt it into the mole while it simmers. It adds a little bitterness, sweetness and body." },

    /* finishers */
    "lime": { n: "Lime", k: "Finishers", steps: [7],
      how: "Thai and Mexican cooks finish with lime. Add it after you remove the pot from the heat. Heat makes its flavor dull." },
    "lemon": { n: "Lemon", k: "Finishers", steps: [7],
      how: "At the end, a small quantity of lemon juice makes dal and chana masala brighter." },
    "preserved-lemon": { n: "Preserved lemon", k: "Finishers", steps: [7],
      how: "This is lemon that is cured in salt. Rinse it and chop the rind. Stir it into a tagine near the end." },
    "fish-sauce": { n: "Fish sauce", k: "Finishers", steps: [7],
      how: "Fish sauce gives the salty, savory part of the Thai balance. Add a small quantity at a time." },
    "palm-sugar": { n: "Palm sugar", k: "Finishers", steps: [7],
      how: "Palm sugar makes the salty and sour flavors of a Thai curry softer." },
    "herbs": { n: "Fresh herbs", k: "Finishers", steps: [7],
      how: "Use cilantro, parsley, mint or Thai basil. Cooking destroys their aromas. Thus add them at the very end." },
    "cream": { n: "Cream", k: "Finishers", steps: [7],
      how: "Cream makes dal makhani and French sauces richer. Stir it in at the end and heat it until it is warm." }
  },

  log: [
    { date: "Dec 2026", dish: "Started these notes", milestone: 1,
      note: "Mapped how eight cuisines build flavor onto seven moves." },
    { date: "Nov 2026", dish: "Beef bourguignon", cuisine: "french", steps: [1, 3, 4, 5, 6, 7],
      note: "For my first Friendsgiving. Three hours!" },
    { dish: "Mapo tofu", cuisine: "sichuan", steps: [1, 2, 3, 5, 6] },
    { dish: "Misir wat", cuisine: "ethiopian", steps: [2, 3, 5, 6] }
  ]
};
