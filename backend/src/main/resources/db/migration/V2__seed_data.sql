-- ===========================================================================
-- TouristPay - demo/reference data (currencies + sample Sri Lanka tours)
-- Safe to run repeatedly: it only inserts when the table is empty.
-- ===========================================================================

-- ------------------------------------------------------------- currencies --
INSERT INTO currency_rate (code, name, symbol, rate_vs_lkr, enabled)
SELECT 'LKR', 'Sri Lankan Rupee', 'Rs', 1.000000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM currency_rate WHERE code = 'LKR');

INSERT INTO currency_rate (code, name, symbol, rate_vs_lkr, enabled)
SELECT 'USD', 'US Dollar', '$', 300.000000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM currency_rate WHERE code = 'USD');

INSERT INTO currency_rate (code, name, symbol, rate_vs_lkr, enabled)
SELECT 'EUR', 'Euro', '€', 325.000000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM currency_rate WHERE code = 'EUR');

INSERT INTO currency_rate (code, name, symbol, rate_vs_lkr, enabled)
SELECT 'GBP', 'British Pound', '£', 385.000000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM currency_rate WHERE code = 'GBP');

INSERT INTO currency_rate (code, name, symbol, rate_vs_lkr, enabled)
SELECT 'AUD', 'Australian Dollar', 'A$', 195.000000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM currency_rate WHERE code = 'AUD');

INSERT INTO currency_rate (code, name, symbol, rate_vs_lkr, enabled)
SELECT 'CAD', 'Canadian Dollar', 'C$', 220.000000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM currency_rate WHERE code = 'CAD');

INSERT INTO currency_rate (code, name, symbol, rate_vs_lkr, enabled)
SELECT 'INR', 'Indian Rupee', '₹', 3.500000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM currency_rate WHERE code = 'INR');

INSERT INTO currency_rate (code, name, symbol, rate_vs_lkr, enabled)
SELECT 'JPY', 'Japanese Yen', '¥', 2.000000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM currency_rate WHERE code = 'JPY');

INSERT INTO currency_rate (code, name, symbol, rate_vs_lkr, enabled)
SELECT 'SGD', 'Singapore Dollar', 'S$', 225.000000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM currency_rate WHERE code = 'SGD');

INSERT INTO currency_rate (code, name, symbol, rate_vs_lkr, enabled)
SELECT 'AED', 'UAE Dirham', 'د.إ', 81.700000, TRUE
WHERE NOT EXISTS (SELECT 1 FROM currency_rate WHERE code = 'AED');

-- ------------------------------------------------------------ tour packages --
INSERT INTO tour_package (slug, title, summary, description, destination, category,
                          duration_days, duration_nights, max_guests, price_lkr,
                          discount_percent, deposit_percent, highlights, itinerary,
                          includes_list, excludes_list, image_url, featured, active,
                          rating, review_count)
SELECT 'sigiriya-cultural-triangle-escape',
       'Sigiriya and Cultural Triangle Escape',
       'Climb the Lion Rock, explore Polonnaruwa and Dambulla cave temples in 4 unforgettable days.',
       'A carefully paced journey through Sri Lankas ancient heritage. Watch the sun rise over Sigiriya rock, wander the royal ruins of Polonnaruwa by bicycle and stand inside the golden cave temples of Dambulla. Your personal guide handles every ticket, transfer and hotel detail so you can simply enjoy the history.',
       'Cultural Triangle', 'CULTURE',
       4, 3, 12, 185000.00, 10.00, 20.00,
       'Sunrise climb of Sigiriya Lion Rock|Bicycle tour of Polonnaruwa ruins|Dambulla Golden Temple|Village lunch with a local family|Private air-conditioned transport',
       'Day 1: Airport pickup, drive to Sigiriya, evening at leisure.|Day 2: Early Sigiriya climb, afternoon Polonnaruwa by bicycle.|Day 3: Dambulla cave temples and a village cooking experience.|Day 4: Minneriya safari optional, return to Colombo.',
       'Private transport with fuel and tolls|English speaking licensed guide|3 nights boutique hotel with breakfast|All entrance tickets|Bottled water on tour',
       'International flights|Lunch and dinner unless stated|Personal travel insurance|Tips and souvenirs',
       '/images/tours/culture.svg', TRUE, TRUE, 4.90, 128
WHERE NOT EXISTS (SELECT 1 FROM tour_package WHERE slug = 'sigiriya-cultural-triangle-escape');

INSERT INTO tour_package (slug, title, summary, description, destination, category,
                          duration_days, duration_nights, max_guests, price_lkr,
                          discount_percent, deposit_percent, highlights, itinerary,
                          includes_list, excludes_list, image_url, featured, active,
                          rating, review_count)
SELECT 'galle-south-coast-beach-escape',
       'Galle Fort and South Coast Beach Escape',
       'UNESCO ramparts, turtle bays and palm fringed beaches on Sri Lankas sunny south coast.',
       'Base yourself inside the historic Galle Fort for three relaxed days of ocean views, cinnamon islands and quiet golden bays. Walk the ramparts at sunset, meet rescued turtles at Habaraduwa and take a catamaran ride through the Madu River mangroves. Perfect for couples and families who want beauty without a hectic schedule.',
       'South Coast', 'BEACH',
       3, 2, 10, 125000.00, 0.00, 20.00,
       'Sunset walk on Galle Fort ramparts|Turtle hatchery visit|Madu River boat safari|Stilt fishermen viewpoint|Beachfront hotel with breakfast',
       'Day 1: Transfer to Galle, fort walking tour at golden hour.|Day 2: River safari, spice garden and beach time.|Day 3: Unawatuna beach morning, optional whale watching season trip.',
       'Airport or hotel transfers|2 nights beachfront hotel with breakfast|Licensed local guide|River safari boat fee|Mineral water',
       'Whale watching tickets (seasonal)|Lunch and dinner|Alcoholic drinks|Water sports equipment',
       '/images/tours/beach.svg', TRUE, TRUE, 4.80, 96
WHERE NOT EXISTS (SELECT 1 FROM tour_package WHERE slug = 'galle-south-coast-beach-escape');

INSERT INTO tour_package (slug, title, summary, description, destination, category,
                          duration_days, duration_nights, max_guests, price_lkr,
                          discount_percent, deposit_percent, highlights, itinerary,
                          includes_list, excludes_list, image_url, featured, active,
                          rating, review_count)
SELECT 'yala-wildlife-safari-adventure',
       'Yala Wildlife Safari Adventure',
       'Two dawn jeep drives through Yala in search of leopards, elephants and sloth bears.',
       'Yala holds one of the highest leopard densities on earth and this tour puts you inside the park at the best hours of the day. Track sloth bears near the waterholes, watch elephants cross the track and finish each day with a campfire dinner near the park boundary. Small groups, experienced trackers and ethical distance keeping.',
       'Yala', 'WILDLIFE',
       2, 1, 8, 98000.00, 5.00, 25.00,
       'Two private jeep safaris at dawn and dusk|Leopard tracking with expert tracker|Elephant and sloth bear spotting|Boundary campfire dinner|National park fees included',
       'Day 1: Transfer to Yala, afternoon safari, campfire dinner.|Day 2: Dawn safari, breakfast, visit to Bundala bird sanctuary.',
       'Private 4x4 jeep with driver tracker|1 night eco lodge full board|All national park fees|Two safari sessions|Breakfast, dinner and water',
       'Lunch on day 1|Alcoholic drinks|Camera binocular hire|Gratuities',
       '/images/tours/wildlife.svg', TRUE, TRUE, 4.95, 143
WHERE NOT EXISTS (SELECT 1 FROM tour_package WHERE slug = 'yala-wildlife-safari-adventure');

INSERT INTO tour_package (slug, title, summary, description, destination, category,
                          duration_days, duration_nights, max_guests, price_lkr,
                          discount_percent, deposit_percent, highlights, itinerary,
                          includes_list, excludes_list, image_url, featured, active,
                          rating, review_count)
SELECT 'ella-hill-country-railway-journey',
       'Ella Hill Country Railway Journey',
       'Ride the worlds most scenic train to Nine Arch Bridge and walk through tea plantations.',
       'Board the legendary blue train at Kandy and glide through tea covered hills, waterfalls and cloud forest until Ella. Spend three days walking to Little Adams Peak, standing under the Nine Arch Bridge and learning how Ceylon tea is plucked and rolled. Cool mountain air, green everywhere and slow, beautiful travel.',
       'Ella', 'HILL_COUNTRY',
       3, 2, 10, 112000.00, 0.00, 20.00,
       'Scenic Kandy to Ella train journey|Nine Arch Bridge at sunrise|Little Adams Peak hike|Working tea factory tour|Ravana waterfall stop',
       'Day 1: Kandy train to Ella, evening at Nine Arch Bridge.|Day 2: Little Adams Peak sunrise walk and tea factory tour.|Day 3: Ravana waterfall and transfer to the coast.',
       'Reserved train ticket in observation class|2 nights hill hotel with breakfast|English speaking guide for hikes|Factory tour fees|Private transfers',
       'Train meals|Lunch and dinner|Cable car tickets|Personal expenses',
       '/images/tours/hillcountry.svg', TRUE, TRUE, 4.85, 87
WHERE NOT EXISTS (SELECT 1 FROM tour_package WHERE slug = 'ella-hill-country-railway-journey');

INSERT INTO tour_package (slug, title, summary, description, destination, category,
                          duration_days, duration_nights, max_guests, price_lkr,
                          discount_percent, deposit_percent, highlights, itinerary,
                          includes_list, excludes_list, image_url, featured, active,
                          rating, review_count)
SELECT 'adams-peak-sunrise-trek',
       'Adams Peak Sunrise Trek',
       'A guided night climb to the sacred summit for the worlds most famous island sunrise.',
       'Begin the climb at midnight with headlamps, tea stalls and fellow pilgrims, reach the summit before dawn and watch the shadow of the peak stretch across the plains. This is a spiritual and physical highlight of Sri Lanka. Our guide sets a comfortable pace, arranges the climb permit and celebrates the sunrise with hot ginger tea.',
       'Adam''s Peak', 'ADVENTURE',
       2, 1, 10, 76000.00, 0.00, 25.00,
       'Guided midnight summit climb|Sunrise shadow of the peak|5500 steps with rest stops|Descent through Ella tea country|Climb permit and headlamp',
       'Day 1: Transfer to Dalhousie, briefing, midnight climb, sunrise, breakfast and rest.|Day 2: Village walk and return transfer.',
       'Licensed mountain guide|1 night guesthouse before the climb|Climb permit and headlamp rental|Breakfast after descent|Private transport',
       'Gloves and warm clothing hire|Dinner and lunch|Insurance|Porter service',
       '/images/tours/adventure.svg', FALSE, TRUE, 4.75, 64
WHERE NOT EXISTS (SELECT 1 FROM tour_package WHERE slug = 'adams-peak-sunrise-trek');

INSERT INTO tour_package (slug, title, summary, description, destination, category,
                          duration_days, duration_nights, max_guests, price_lkr,
                          discount_percent, deposit_percent, highlights, itinerary,
                          includes_list, excludes_list, image_url, featured, active,
                          rating, review_count)
SELECT 'udawalawe-elephant-day-tour',
       'Udawalawe Elephant Sanctuary Day Tour',
       'A full day among the herds of Udawalawe with a naturalist guide from the Elephant Transit Home.',
       'Udawalawe is Sri Lankas most reliable elephant park. Spend a long morning with open jeep tracks that bring you close to herds with calves, then visit the Elephant Transit Home to watch the orphaned elephants being bottle fed. A perfect single day safari from the south coast or Colombo.',
       'Udawalawe', 'WILDLIFE',
       1, 0, 8, 45000.00, 0.00, 20.00,
       'Full day private jeep safari|Naturalist guide on board|Elephant Transit Home feeding|Crocodile and bird spotting|Door to door pickup',
       'Morning: Pickup and three hour safari loop. Midday: Lunch at a local restaurant. Afternoon: Elephant Transit Home visit and return transfer.',
       'Door to door air conditioned transport|Private safari jeep|Naturalist guide|Park entrance fees|Bottled water and lunch',
       'Personal expenses|Binocular hire|Gratuities',
       '/images/tours/wildlife.svg', FALSE, TRUE, 4.70, 51
WHERE NOT EXISTS (SELECT 1 FROM tour_package WHERE slug = 'udawalawe-elephant-day-tour');

INSERT INTO tour_package (slug, title, summary, description, destination, category,
                          duration_days, duration_nights, max_guests, price_lkr,
                          discount_percent, deposit_percent, highlights, itinerary,
                          includes_list, excludes_list, image_url, featured, active,
                          rating, review_count)
SELECT 'bentota-water-sports-river-safari',
       'Bentota Water Sports and River Safari',
       'Jet skiing, banana boat rides and a calm river safari through the Bentota lagoon.',
       'The golden sand of Bentota is the water sports capital of the island. Choose your adrenaline in the morning, then slow down on a quiet river safari where herons, crocodiles and mangrove tunnels take over. Great for families and groups staying on the west coast.',
       'Bentota', 'BEACH',
       1, 0, 12, 38000.00, 0.00, 20.00,
       'Jet ski or banana boat session|River safari through mangroves|Lagoon picnic stop|Hotel pickup on the coast|Safety gear included',
       'Morning: Water sports session with certified instructors. Afternoon: Two hour river safari with a local boatman and lagoon picnic.',
       'Hotel pickup and drop off|Water sports session|River safari boat fee|Safety jacket and gear|Picnic refreshments',
       'Lunch and dinner|Photos and video|Alcoholic drinks|Extra water sport rounds',
       '/images/tours/beach.svg', FALSE, TRUE, 4.60, 39
WHERE NOT EXISTS (SELECT 1 FROM tour_package WHERE slug = 'bentota-water-sports-river-safari');

INSERT INTO tour_package (slug, title, summary, description, destination, category,
                          duration_days, duration_nights, max_guests, price_lkr,
                          discount_percent, deposit_percent, highlights, itinerary,
                          includes_list, excludes_list, image_url, featured, active,
                          rating, review_count)
SELECT 'anuradhapura-mihintale-pilgrimage',
       'Anuradhapura and Mihintale Pilgrimage',
       'Walk 2300 years of Buddhist history among giant dagobas, sacred bodhi trees and monastery ruins.',
       'Anuradhapura was one of the great cities of the ancient world. With a historian guide you will understand the scale of the Ruwanwelisaya stupa, stand under the Sri Maha Bodhi tree and climb Mihintale for the sunset over the sacred city. Comfortable walking, deep history and wonderful photography.',
       'Cultural Triangle', 'CULTURE',
       2, 1, 12, 88000.00, 0.00, 20.00,
       'Ruwanwelisaya and Sri Maha Bodhi|Abhayagiri monastery ruins|Mihintale sunset climb|Ancient bathing pools|Historian guide throughout',
       'Day 1: Arrive Anuradhapura, afternoon heritage circuit by bicycle.|Day 2: Morning ruins, transfer to Mihintale for sunset.',
       '1 night heritage hotel with breakfast|Licensed historian guide|Air conditioned transport|Bicycle hire day 1|All entrance tickets',
       'Lunch and dinner|Donations at temples|Shoulder covering rental|Tips',
       '/images/tours/culture.svg', FALSE, TRUE, 4.65, 44
WHERE NOT EXISTS (SELECT 1 FROM tour_package WHERE slug = 'anuradhapura-mihintale-pilgrimage');
