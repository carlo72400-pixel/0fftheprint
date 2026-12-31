const explanations = [
 [
  "fun 12",
  "Decide the purpose before launch",
  "The recreational exception depends on why you fly. A flight planned to advertise a venue serves that business, even if you donate the clip. Changing the invoice cannot change the job the aircraft is doing. For a small drone filming a promo in the US, plan under Part 107.",
  "You quote $250 for a ground recap and throw in an aerial opener. Take the aerial line off the invoice. The venue still expects a promo, so the purpose stays the same.",
  "Would a free promo for a friend’s salon qualify as pure recreation?",
  "No. Friendship and payment are distractions here. The intended use is advertising."
 ],
 [
  "fun reg",
  "What strictly recreational means",
  "The exception applies only when personal enjoyment is the entire purpose and you meet every required condition. That includes passing TRUST, carrying proof, following an FAA-recognized community organization’s safety guidelines, maintaining visual contact and following airspace rules. Register and meet Remote ID rules when required. A TRUST result alone does not authorize every flight.",
  "A sunset flight purely for enjoyment can qualify. Add a request to check where a client should put a stage, and your flight now has a production purpose. Separate the work from your personal outing.",
  "You fly to test whether a client’s requested camera move will work. No footage is delivered. What changed?",
  "The test supports the job. A useful way to screen a flight is to ask what task you intend to accomplish, even if you never press Record."
 ],
 [
  "19 33",
  "Who makes the final call",
  "Designate a remote pilot in command before or during the operation. One person must have clear authority to protect people, property and other aircraft. A camera operator can concentrate on framing while an observer scans for hazards, but neither arrangement transfers that responsibility away from the pilot in command.",
  "A director wants one more pass as a helicopter approaches. The observer calls the traffic. The pilot orders an immediate stop and gives way. The director can choose a different shot later.",
  "If the producer agrees to pay for damage, can the producer overrule the pilot?",
  "No. A private agreement cannot reassign the pilot’s regulatory responsibilities."
 ],
 [
  "12 19",
  "Supervision has to work in real time",
  "An uncertified person may manipulate the controls under Part 107 when a qualified remote pilot in command directly supervises and can immediately take direct control. The key issue is time. A warning by phone still leaves the trainee responsible for physically correcting the aircraft.",
  "Before a supervised exercise, agree on a transfer phrase and demonstrate the handoff with the aircraft safely grounded. If the pilot has to cross the set, unlock a device or reconnect a controller first, rethink the setup.",
  "A licensed friend watches a livestream from home and texts instructions. Is that enough?",
  "No. They cannot take direct control immediately. Even a qualified person nearby must actually supervise and be able to take over."
 ],
 [
  "reg rid",
  "Registration follows the operation",
  "Part 107 registration identifies each aircraft individually. The recreational registration system works differently, and registrations cannot be converted between those two types. A drone registered under Part 107 may also be flown recreationally. Registration and pilot certification answer separate questions about the aircraft and the person.",
  "Before using the Air 3S for work, match its registration and Remote ID details, mark the aircraft and carry proof. Part 107 registration costs $5 per aircraft and lasts three years.",
  "You own two aircraft for paid work. Does registering one cover both?",
  "No. Each needs its own Part 107 registration. Check the aircraft you actually packed."
 ],
 [
  "41 laanc",
  "Ground access and airspace access",
  "The owner controls access to the venue. Air traffic control manages traffic in the surrounding controlled airspace. A low flight can still overlap an arrival or departure route, particularly where the controlled area extends to the surface.",
  "For a Class C location, check the exact coordinates, altitude and time. Obtain prior authorization through an available FAA process, then read its conditions. A text from the manager and an unlocked controller do not complete that step.",
  "If the tower is visible and the venue is empty, may you launch in Class C without authorization?",
  "No. Neither visibility nor an empty lot changes the airspace classification."
 ],
 [
  "rid reg",
  "What Remote ID broadcasts",
  "Remote ID gives nearby receivers a way to identify a drone and its location during flight. A standard Remote ID aircraft also broadcasts the control station location. A broadcast module instead identifies the takeoff location. This helps authorities locate an operation when a safety concern arises.",
  "For a drone that must be registered, verify compliance before takeoff. The FAA describes standard equipment, a broadcast module and limited operation within an FAA-recognized identification area under its conditions. A successful signal does not grant airspace access.",
  "Can an app showing Remote ID active substitute for authorization near an airport?",
  "No. Identification tells others what is flying. Airspace authorization is a separate decision."
 ],
 [
  "cert 65",
  "From test score to pilot authority",
  "An initial passing score is one step. Apply through IACRA, the FAA certification system, and complete the required security review. Wait for certificate issuance. Afterward, keep your aeronautical knowledge current. A certificate and the recency requirement are separate.",
  "A Friday test result alone will not cover Saturday’s solo job. A valid temporary certificate can let you act as pilot before the permanent card arrives, provided all other conditions are met. Eligible pilots can maintain knowledge recency through free FAA recurrent training every 24 calendar months.",
  "Your card is in your wallet, but your last qualifying test or training was three years ago. Can you act as pilot in command today?",
  "No. Restore knowledge recency before exercising those privileges."
 ],
 [
  "51 37",
  "The ground moves under you",
  "Above ground level (AGL) measures the vertical separation from the terrain directly beneath the aircraft. A controller may instead show height relative to launch. Over changing terrain the two values diverge. Tracking local ground reduces unexpected encounters with low-flying aircraft.",
  "You hold 320 ft above launch while the land drops 120 ft into a quarry. Your new height is 440 ft AGL. Away from qualifying structures, descend more than 40 ft for a margin or change the route before the drop.",
  "At 280 ft above launch, the ground rises 70 ft. What is your height AGL?",
  "210 ft. Subtract the rise. Also check whether trees, wires or rising terrain have reduced your obstacle clearance."
 ],
 [
  "51 41",
  "Two dimensions of the structure exception",
  "Both distances matter. Stay within 400 ft horizontally of the structure and no more than 400 ft above its immediate top to use the exception. This allows close work around tall structures while bounding the elevated flight. Authorization limits, visibility, clouds and collision avoidance still apply.",
  "With a 200 ft tower on level ground, the height rule alone can allow 600 ft AGL beside it. At 500 ft AGL, descending after you exit the radius is too late. Plan the descent while still inside.",
  "The tower is 200 ft tall, but your authorization caps you at 150 ft. Which number controls?",
  "150 ft at most under that authorization. The structure exception does not raise a separate restriction."
 ],
 [
  "51 guide",
  "Why groundspeed matters",
  "Groundspeed measures motion relative to Earth. Airspeed measures motion through the surrounding air. Wind changes how fast the landscape moves beneath you, which changes the distance covered while you recognize a hazard and react. The standard Part 107 cap is 87 knots, approximately 100 mph.",
  "Imagine 45 knots through the air with a direct 15-knot tailwind. Groundspeed is about 60 knots. Turn around at the same airspeed and it becomes about 30 knots. These are arithmetic examples, not performance claims for your drone.",
  "At 90 knots over the ground but only 70 through the air, are you within the limit?",
  "No. The measured groundspeed exceeds 87 knots. The aircraft’s own limitations can be lower."
 ],
 [
  "51 31",
  "Visibility and visual contact are different tests",
  "Flight visibility is evaluated from the control station. You need enough visibility to identify prominent objects at least three statute miles away under the applicable conditions. Haze, rain and smoke reduce time to detect approaching traffic. The drone itself may become hard to see at a much shorter distance.",
  "An airport reports six miles, but a local smoke plume obscures a familiar landmark two miles from the controller. Investigate actual visibility at the site. Even with excellent visibility, keep the aircraft within the required visual line of sight.",
  "Does a three-mile visibility report permit a three-mile flight away from you?",
  "No. The weather minimum does not establish how far you can keep track of a small drone."
 ],
 [
  "51 weather",
  "Leave space for traffic emerging from cloud",
  "Part 107 requires at least 500 ft vertically below clouds and 2,000 ft horizontally from clouds. These margins give pilots more opportunity to see and avoid one another. Compare the cloud shape with your entire route, including the return flight.",
  "With a uniform base 800 ft above your site, 800 minus 500 leaves 300 ft below that deck. A lower fragment beside you can still violate horizontal clearance. The nearest airport’s reported base may differ from your site.",
  "A solid deck is 650 ft above the site. Can you fly at 200 ft underneath it?",
  "No. Only 450 ft separates you from the deck. The vertical calculation permits at most 150 ft before other limits and a safety margin."
 ],
 [
  "41 air",
  "Airspace is a volume",
  "Class B, C and D areas manage traffic around airports of different sizes. Their floors and ceilings change across a chart. Under Part 107, entering any of those volumes requires prior air traffic authorization. A nearby shelf above your planned altitude may leave you in a different class underneath.",
  "Start at the launch point, then trace the farthest point of the planned reveal and the automatic return route. Read each floor and ceiling. A route can begin outside controlled airspace and cross into a surface area halfway through.",
  "Only the last two seconds of the shot enter Class D. Is there a short-duration exception?",
  "No. Change the path or obtain authorization covering that portion before entering."
 ],
 [
  "41 air",
  "Which Class E matters here",
  "Class E can begin at the surface or higher above terrain. Section 107.41 specifically identifies the lateral boundaries of a Class E surface area designated for an airport. Its purpose is to protect airport operations that can extend down to low altitudes. Chart color alone is insufficient to identify the exact designation.",
  "Check the chart legend and current FAA data for the airport. Distinguish a designated surface area from a transition area beginning at 700 ft AGL. If the boundary or designation is unclear, resolve it before launch.",
  "Does Class E beginning 700 ft above ground automatically require authorization for a 100 ft flight underneath it?",
  "No, assuming no other applicable designation. Confirm the airspace actually occupied and any other restrictions."
 ],
 [
  "41 43",
  "What uncontrolled airspace means",
  "Class G is the airspace outside designated controlled classes. Section 107.41 does not require prior ATC authorization for Class G alone. Aircraft still use it. Low helicopters, agricultural aircraft and traffic at airports without towers can appear with little warning.",
  "For a rural property shoot, identify nearby strips and likely arrival paths before choosing a launch point. Check current flight restrictions and avoid disrupting traffic even if an app shows no authorization requirement.",
  "A private airstrip lies next to your location in Class G. Can you block its approach path?",
  "No. Airport interference and right-of-way rules apply independently of the airspace authorization rule."
 ],
 [
  "air chart",
  "Compare altitudes on the same scale",
  "A shelf is a layer extending outward from a controlled area. Its floor may be given above mean sea level (MSL). To compare it with your planned height above ground, first add terrain elevation. Mixing the two reference points can place the drone inside a shelf without an obvious change on the controller.",
  "Ground is 1,350 ft MSL. Flying 250 ft AGL puts you at 1,600 ft MSL, 400 ft below a 2,000 ft MSL floor. Identify the underlying class separately. These numbers are hypothetical.",
  "If the ground instead rises to 1,800 ft MSL and you maintain 250 ft AGL, where are you?",
  "At 2,050 ft MSL. If you are within that shelf laterally and below its ceiling, you have entered it."
 ],
 [
  "41 43",
  "Why a circle around the airport fails",
  "A fixed radius cannot account for runway orientation, irregular boundaries, shelves or neighboring airports. Use the current lateral boundary and altitude together. Then assess whether the route conflicts with real airport traffic.",
  "Compare a short flight under a shelf with a more distant location in a surface area. The second may require authorization even though it is farther from the terminal. Run the same check for an alternate landing area.",
  "A venue says it is six miles from the airport. What are you still missing?",
  "Exact coordinates, planned altitude, current airspace boundaries, operational hours and any additional restrictions."
 ],
 [
  "chart 51",
  "Reading a tower symbol",
  "On a typical sectional obstacle label, the top elevation is given above mean sea level. The parenthesized number gives height above the local ground. The first helps compare the obstacle with charted airspace. The second tells you how tall it is at its base.",
  "A label of 1549 (349) describes a top at 1,549 ft MSL and a height of 349 ft. The ground at the base is about 1,200 ft MSL. The chart may omit wires and smaller obstacles, so inspect the site too.",
  "Which number would you compare directly with a 1,500 ft MSL shelf floor?",
  "1,549. The top projects 49 ft above that floor if the obstacle is within the shelf laterally."
 ],
 [
  "chart 51",
  "Translate between ground and sea level",
  "Think of elevation as the starting number on a ruler. Height AGL is how far you move upward from it. Add for MSL. Subtract ground elevation for AGL. Use terrain below the aircraft, which can differ from your launch site.",
  "Start at 720 ft MSL and climb 180 ft. You reach 900 ft MSL. Hold that altitude as terrain falls to 600 ft MSL and your separation from the ground becomes 300 ft.",
  "An aircraft is at 1,100 ft MSL over an 850 ft ridge. How high above ground is it?",
  "250 ft. Recheck ground elevation wherever the terrain changes."
 ],
 [
  "chart air",
  "Decode the stacked numbers",
  "A charted Class C shelf often uses two numbers separated by a horizontal bar. Read the upper number as ceiling and the lower as floor. Both use hundreds of feet MSL unless a special marking changes the reference. The marks describe a layer of airspace, not a division problem.",
  "40 over 15 means 4,000 MSL above a floor of 1,500 MSL. With terrain at 1,300 MSL, a climb to 250 AGL reaches 1,550 MSL and enters that shelf.",
  "How high above 1,300 ft terrain is that floor?",
  "200 ft. At the floor you are entering the shelf. Do not round down or rely on a razor-thin margin."
 ],
 [
  "chart 41",
  "Surface means ground at that location",
  "SFC replaces a numeric lower boundary. The airspace begins at the surface, including at elevated terrain. A pilot cannot create an unregulated gap by keeping the aircraft at knee height after takeoff.",
  "Compare 40/SFC with 40/15 on a Class C chart. Both ceilings are 4,000 ft MSL. Only the second specifies a raised floor of 1,500 ft MSL. At a site 900 ft MSL, a 60 ft shot sits inside the first area and below the second.",
  "Does a parking garage roof count as a way to get under a surface area?",
  "No. Changing launch elevation does not remove the airspace requirement."
 ],
 [
  "chart air",
  "Identify the line before reading the altitude",
  "A dashed blue line normally marks a Class D boundary on a sectional. Dashed magenta often marks Class E beginning at the surface. The distinction matters because similar shapes can represent different airspace designations. Check the current legend and published hours.",
  "For an airport with a part-time tower, check the Chart Supplement and applicable notices for what happens after closing. The airspace may change to another class. Do not assume a silent radio means the area becomes Class G.",
  "Can you carry yesterday afternoon’s Class D assumption into a late-night shoot?",
  "Only after checking current hours and the published after-hours designation."
 ],
 [
  "laanc maps",
  "A grid number is a planning aid",
  "FAA facility maps show altitudes where authorization may be possible without additional safety analysis. The numbers are in feet above ground. They help controllers protect approach and departure traffic while giving operators an indication of what to request.",
  "Imagine the front of a venue sits in a 100 ft grid and the rear lot sits in a 50 ft grid. Check the entire requested area. An approval for one area does not automatically extend next door. The grid shown here is fictional.",
  "You want 80 ft inside a 100 ft grid. Can you take off based on that comparison alone?",
  "No. When authorization is required, wait for it and read the actual geographic, height and time limits."
 ],
 [
  "laanc 41",
  "What an authorization actually covers",
  "LAANC stands for Low Altitude Authorization and Notification Capability. It processes requests in supported airspace through approved providers. A request includes the flight footprint, requested altitude and time. A submission receipt and an authorization are different stages.",
  "Before a San Antonio venue shoot, map the shot path and return route. Request the airspace you need. Check the approval for limitations, effective times and special instructions. If LAANC does not serve the location, check the FAA’s other authorization process.",
  "The app says pending and the client is ready. Can the client approve the delay risk for you?",
  "No. Start with ground footage. Do not enter airspace requiring authorization until you have the applicable approval."
 ],
 [
  "maps laanc",
  "Why a grid can show zero",
  "Zero indicates that routine approval at a positive altitude is unavailable there. Sensitive approach paths or other traffic needs may require individual review. Zero does not predict whether a particular request will ultimately be approved.",
  "A producer wants a shot near a runway. Investigate further coordination for eligible Part 107 operations well ahead of time. Have a ground alternative. Moving the pilot outside the grid does nothing if the aircraft still flies into it.",
  "Can switching a controller to recreational mode override the zero?",
  "No. A controller setting changes neither the purpose of the flight nor the FAA’s requirements."
 ],
 [
  "laanc 41",
  "Treat time like a boundary",
  "Airspace coordination can depend on the schedule and location supplied. A change in light, talent arrival or client preference does not extend the approved period. Check the time zone on the actual authorization and plan to finish with margin.",
  "Your approval ends at 18:00. A take needs four minutes, the return takes three and you want three minutes of contingency. Starting at 17:50 uses every planned minute. Stop earlier if wind, battery or other conditions warrant it.",
  "At 17:56 the client asks for another full take. What do you do?",
  "Decline that take and finish safely within the window. Obtain valid coverage for a later flight before resuming."
 ],
 [
  "laanc tfr",
  "What can change after approval",
  "A temporary flight restriction (TFR) can impose additional limits for activities such as emergency response or protected events. An FAA notice (NOTAM) can describe current hazards or changes. Read the actual notice for location, times, altitudes and exceptions.",
  "Check the flight footprint when planning and again near launch. A stadium date, fire or security event can change the answer. A previously approved LAANC request does not waive a separate restriction.",
  "Your authorization is valid but a new restriction covers the route. Which do you follow?",
  "Both apply. Stay out unless you meet the separate conditions of the restriction or change the plan."
 ],
 [
  "weather aimwx",
  "Observation versus forecast",
  "A METAR describes observed airport weather at a stated time. A TAF is a terminal forecast covering a stated period. The observation tells you what has happened. The forecast helps you anticipate what may change before you finish. Local observations still matter because the station and set can be miles apart.",
  "Read the practice report as a sentence. KSAT identifies San Antonio International. On day 12 at 17:53 UTC, wind was from 150 degrees at 12 knots gusting to 22, visibility six statute miles, with broken cloud at 2,500 ft above the station.",
  "Which would you check to plan for a change during a two-hour shoot?",
  "Use the TAF for the expected trend, then compare fresh observations and what you see on site. A forecast is not a guarantee."
 ],
 [
  "weather aimwx",
  "Read the timestamp before the weather",
  "In a METAR time group, the first two digits give the day of the month. The next four give hour and minute in 24-hour time. Z indicates UTC. Aviation uses a common time reference so pilots crossing time zones can compare reports without guessing local time.",
  "121753Z means the 12th at 17:53 UTC. San Antonio is six hours behind UTC during Central Standard Time and five during Central Daylight Time. That makes this 11:53 CST or 12:53 CDT. Check which applies on the date.",
  "A report says 130230Z. During standard time, what is the local date and time?",
  "20:30 on the 12th. Subtract six hours and carry the date back across midnight."
 ],
 [
  "weather aimwx",
  "Read direction, speed and gusts separately",
  "In this METAR, 150 means wind arriving from 150 degrees true. The next two digits give the sustained speed in knots. G marks a reported gust. Direction matters because a tailwind that makes the first leg feel effortless can become a headwind on the way home.",
  "15012G22KT means 12 knots with gusts to 22. That is a 10-knot spread. Wind blows roughly toward 330 degrees. Compare the gusts with aircraft guidance and your recovery margin, especially near buildings.",
  "Which direction would give you a direct headwind in this simplified example?",
  "Travel toward 150 degrees true. The wind is coming from there. A gust value is not a guaranteed maximum for the rest of the day."
 ],
 [
  "weather 51",
  "Read the unit as well as the number",
  "SM means statute miles of reported visibility. A nautical mile is longer, so confusing the units changes the distance. US METAR visibility describes the reporting site. Part 107 evaluates flight visibility from the control station.",
  "6SM is six statute miles. A separate report of 2 1/2SM means two and a half. If that second value reflects the actual visibility at your controls, it is below the normal three-mile requirement.",
  "Does 6SM guarantee that a small gray drone will remain visible against a gray sky?",
  "No. Size, contrast, glare and obstacles can break visual contact much sooner. Meet both requirements."
 ],
 [
  "weather 51",
  "Find the ceiling, then check clearance",
  "BKN means broken coverage, five to seven eighths of the sky. The three digits are hundreds of feet above the station. The lowest broken or overcast layer normally defines the ceiling. An obscured sky may instead have a vertical visibility report. Scattered clouds still matter for separation.",
  "SCT010 BKN025 means scattered at 1,000 and broken at 2,500 ft above the station. The ceiling is 2,500, but you still need clearance from the lower clouds. Check actual conditions and any terrain difference at the set.",
  "What does OVC007 mean, and what vertical margin remains below it?",
  "Overcast at 700 ft above the station. If that same base is 700 ft above your site, 500 ft of separation leaves 200 ft at most under it."
 ],
 [
  "guide aimwx",
  "Density altitude is a performance clue",
  "Density altitude describes the altitude in the standard atmosphere with the same air density. Higher temperature at a given pressure reduces density. Propellers accelerate air to make thrust. With less mass in the same volume, a drone may need more power to maintain a hover.",
  "Compare two flights with the same payload at the same field. On a hot afternoon, check the aircraft’s actual hover behavior, temperature warnings and battery use. Leave extra reserve instead of copying the runtime from a cool morning.",
  "Does higher density altitude increase your legal altitude ceiling?",
  "No. It changes the performance available to you. The height and airspace rules remain in force."
 ],
 [
  "guide aimwx",
  "What happens behind a building",
  "Air separates as it flows around corners and roof edges. The sheltered side can contain rotating eddies, abrupt changes in speed and vertical gusts. A calm patch by your feet says little about the air at the roofline.",
  "A storefront reveal moves from a sheltered alley into an exposed street. Plan stand-off distance before the transition. If the drone is struggling to hold position, abandon the shot and recover along a clear path.",
  "Which part of the move deserves extra margin even when the alley feels calm?",
  "The transition near the corner or roof edge. The aircraft can move suddenly as the flow changes."
 ],
 [
  "aimwx guide",
  "Why the wind can arrive before the rain",
  "A thunderstorm downdraft spreads outward when it meets the ground. The leading edge of that cooler air can travel beyond the visible rain shaft. A rapid change in wind direction or speed can overwhelm your planned return margin.",
  "You are filming an outdoor event. Dust starts moving across the lot, a cool breeze arrives abruptly and the wind shifts. Treat these as warning signs. End the flight safely and follow the site’s severe weather plan instead of waiting for the first drops.",
  "The radar image shows rain several miles away. Does that settle the wind risk?",
  "No. Outflow may already be affecting you. Check the trend and conditions at the aircraft’s location."
 ],
 [
  "weather guide",
  "Temperature, dew point and fog",
  "Dew point is the temperature to which air must cool to become saturated at roughly constant pressure and moisture content. A small temperature spread means little further cooling may be needed. Suspended droplets can erase contrast and reduce visibility rapidly.",
  "A report ending in 18/17 gives a temperature of 18°C and a dew point of 17°C. The spread is 1°C. Watch low ground and water at dawn for patches of fog. A small spread is a warning, not a prediction by itself.",
  "If the spread shrinks from six degrees to one, what should you recheck?",
  "Visibility, low cloud, local cooling and your escape route. Decide using the actual conditions and trend."
 ],
 [
  "guide 51",
  "Why smooth air can hide poor visibility",
  "Stable air resists vertical movement. When mixing is weak, smoke, moisture or dust may collect near the surface. A temperature inversion can make that trapping stronger. Smooth control response does not mean you have enough visual range.",
  "Imagine a still morning with a visible haze layer over a venue. Compare identifiable landmarks at known distances in different directions. Consider how shooting into the sun affects your ability to spot the aircraft and other traffic.",
  "If the drone holds position perfectly but disappears into glare, which requirement is threatened?",
  "Visual line of sight. Check the separate visibility minimum too. Position hold cannot watch for traffic."
 ],
 [
  "49 guide",
  "Why balance matters on a multirotor",
  "The center of gravity is the balance point of the aircraft and everything attached. A side load gives gravity a longer lever arm relative to the thrust center. The controller compensates by asking certain motors for more thrust, leaving them less reserve to correct a gust.",
  "A light mounted well off center can create a larger turning effect than the same light near the center. Use compatible equipment and follow the manufacturer’s loading guidance. Check that sensors, vents and moving parts remain clear.",
  "Two setups weigh the same. Must they handle the same way?",
  "No. Weight distribution changes the torque the motors must counter. A secure but poorly balanced load can still compromise control."
 ],
 [
  "49 15",
  "What a secure attachment protects",
  "A loose item can shift the balance, obstruct a sensor, hit a propeller or fall onto someone. A mount that stays attached can still interfere with controllability. The remote pilot must verify security and the effect on flight characteristics.",
  "With power safely off, check an approved accessory’s retention, clearances and compatibility. Consider how vibration or airflow could move it. If the fit depends on an improvised restraint near a propeller, remove it and reassess.",
  "A camera assistant installed the accessory. Who must ensure it is safe before flight?",
  "The remote pilot in command. A crew member may help with the check, but the responsibility stays with the pilot."
 ],
 [
  "49 guide",
  "Budget for the difficult leg",
  "Groundspeed determines how long the return takes. A strong outbound tailwind can hide how slowly the aircraft will progress back into the wind. Remaining battery percentage alone cannot tell you whether the aircraft has enough energy for the trip.",
  "At a hypothetical 20-knot airspeed with 10 knots of wind along the route, you get 30 knots outbound and 10 returning. Equal distances take three times as long on return. Actual energy use also depends on power, gusts and payload.",
  "Why might turning back at exactly half battery be too late?",
  "You may need more time and power on the way home. Plan the return and an alternate landing site before departure."
 ],
 [
  "15 49",
  "Treat swelling as damage",
  "A swollen battery may indicate internal deterioration. Its ability to deliver power during a high-load climb can be compromised even if the displayed charge looks normal. Deformation can also keep a pack from seating or latching correctly.",
  "If you find swelling during inspection, do not launch with that pack or charge it to see if it improves. Follow the manufacturer’s damaged-battery handling instructions. Recheck the aircraft before installing a serviceable replacement.",
  "The display says 100%. Does that change the decision?",
  "No. State of charge and physical condition answer different questions. Do not fly an aircraft that is unsafe."
 ],
 [
  "3 49",
  "Use actual takeoff weight",
  "The small unmanned aircraft definition requires a weight below 55 pounds at takeoff. Include the battery, payload, mounts and attached equipment. This is a regulatory boundary. The manufacturer’s practical limit for a particular drone can be much lower.",
  "A hypothetical aircraft weighs 52 lb ready to fly. Adding a 3 lb sensor brings it to exactly 55 lb. It no longer meets the under-55 definition. The example illustrates a threshold, not an Air 3S payload recommendation.",
  "If a load keeps you under 55 lb, is it automatically acceptable?",
  "No. Verify the aircraft’s own limits, secure attachment, balance and safe controllability independently."
 ],
 [
  "37 43",
  "What giving way looks like",
  "The drone must yield to other aircraft. Give them room and avoid passing above, below or ahead unless well clear. Small aircraft can be extremely hard for a helicopter crew to see. Never depend on them spotting you or maintaining a predictable altitude.",
  "On a venue exterior, an observer calls a helicopter approaching from behind the building. Stop the camera move. Establish where the traffic is, move clear and descend or land if safe. Avoid turning a rushed descent into a hazard to people below.",
  "Does an airspace authorization give you priority over the helicopter?",
  "No. Authorization permits an operation under conditions. It does not reserve the sky for you."
 ],
 [
  "runway chart",
  "Read the number from the approach end",
  "A runway number generally approximates its magnetic direction rounded to the nearest ten degrees, with the final zero dropped. Think of the direction you face as you travel along the runway to land. Aircraft may approach from beyond either end.",
  "Runway 13 points roughly 130 degrees, toward the southeast. An aircraft landing on 13 normally approaches from the northwest. The number is approximate. Use current airport information rather than treating it as an exact heading.",
  "Which side would you look toward first for an aircraft on final to runway 13?",
  "Generally northwest of the threshold, looking for traffic moving southeast. Keep scanning other directions too."
 ],
 [
  "runway chart",
  "Reverse the direction by 180 degrees",
  "A runway has two ends. Turning around on the same strip changes your heading by half a circle. Because runway designations use tens of degrees, add 18 for numbers 01 through 18 and subtract 18 for numbers 19 through 36.",
  "13 plus 18 gives 31. For 27, subtract 18 to get 09. Parallel runway suffixes also reverse because left and right swap when viewed from the opposite direction.",
  "What is the opposite end of 18L?",
  "36R. A north-facing runway uses 36, and the opposite side of a parallel pair changes from left to right."
 ],
 [
  "radio 43",
  "What CTAF can and cannot tell you",
  "A Common Traffic Advisory Frequency helps pilots share position and intentions around an airport without an operating control tower. Listening can build awareness. Aircraft may be on another frequency or make no call, and radio silence is never proof of an empty pattern.",
  "Check the current chart or Chart Supplement for the specific airport. A call reporting final for runway 13 points you toward one approach path. Continue scanning for other arrivals, departures and helicopters.",
  "Does hearing no transmissions for a few minutes make it safe to cross a runway approach?",
  "No. Maintain visual awareness, avoid interference and comply with airspace requirements. CTAF does not grant clearance."
 ],
 [
  "pattern 43",
  "Picture the traffic pattern from above",
  "In a typical rectangular airport pattern, downwind runs parallel to the runway and opposite the landing direction. The base leg runs roughly perpendicular to the runway and leads into the turn to final. Final aligns with the landing runway. Predicting the next turn helps you spot a possible conflict earlier.",
  "With aircraft landing toward the east, downwind traffic generally heads west. It then turns onto base and finally east toward the threshold. Left and right patterns put those legs on different sides. Some aircraft approach straight in.",
  "A pilot reports base. What is the likely next leg?",
  "Final. Look for traffic turning toward the runway centerline and descending. Do not assume all aircraft follow the same pattern."
 ],
 [
  "29 65",
  "Night visibility works both ways",
  "Under standard Part 107 night rules, the pilot must have completed the applicable initial test or training after April 6, 2021 and remain current. Anti-collision lighting must be visible for at least three statute miles and flash fast enough to help avoid a collision. Other pilots need a chance to detect the drone.",
  "A steady camera light may illuminate a face but does not establish compliance. Verify the actual anti-collision equipment, attachment and effect on performance. Civil twilight also has a lighting requirement. A pilot may reduce intensity for safety when conditions warrant, but cannot extinguish it under this rule.",
  "Do three-mile lights let you fly three miles away by watching a blinking dot?",
  "No. The visibility rating of the light does not establish your ability to determine position, attitude and direction or detect hazards."
 ],
 [
  "29 41",
  "Night adds requirements",
  "Darkness reduces depth cues and can hide wires, cranes and people. It does not erase the location’s airspace rules. A tower may close or airspace may change at a published time, but you must verify the actual designation and the terms of any existing authorization.",
  "For an evening event, inspect obstacles and landing options in daylight. Check when the authorization ends, whether the route is covered at night, pilot recency, lighting, weather and people in the flight path.",
  "Your daylight authorization ends at sunset. Does installing a compliant strobe extend it?",
  "No. Obtain coverage for the later time or finish within the existing authorization."
 ],
 [
  "39 people",
  "Consent and participation differ",
  "Part 107 generally restricts flight over people unless they directly participate in operating the aircraft, are protected by a suitable covered structure or stationary vehicle, or the operation meets applicable rules for flight over people. A spectator’s consent does not turn them into a flight crew member.",
  "A concert organizer offers to put drone consent on every ticket. Unless your operation independently qualifies, keep the flight path away from the audience. Frame the crowd from the side and consider where the aircraft could go following a failure.",
  "If the performer signs a release, can you assume they are directly participating in the drone operation?",
  "No. Appearing on camera and performing a flight safety role are different things. Evaluate the operation under the actual rule."
 ],
 [
  "110 people",
  "Category 1 has more than a weight test",
  "The aircraft must weigh 0.55 lb or less, including everything aboard or attached, at takeoff and throughout the operation. It must also have no exposed rotating parts capable of lacerating skin on impact. Even a light aircraft can cause a propeller injury.",
  "A hypothetical 0.53 lb aircraft gains 0.04 lb when guards are installed. The new 0.57 lb weight fails Category 1. Guards by themselves do not establish suitability. Sustained flight over an open-air assembly also carries specific Remote ID conditions.",
  "Why can an accessory intended to improve safety change the regulatory answer?",
  "The complete configuration must satisfy every criterion at once. Reassess weight and injury risk after each change."
 ],
 [
  "145 people",
  "Moving vehicles introduce a second hazard",
  "A falling drone can injure occupants or distract a driver into a crash. Under Categories 1 through 3, the aircraft and operation must meet the applicable category requirements. Over moving vehicles, either use a closed or restricted site with everyone inside those vehicles on notice, or avoid sustained flight over moving vehicles. Category 4 has separate operating limitations.",
  "Following a car directly above it for several blocks is sustained exposure. A brief crossing alone does not fix missing category eligibility. A practical alternative is an offset route on a controlled property, with no overflight of occupants or bystanders.",
  "Does a film permit from the venue settle the moving vehicle question?",
  "No. Check the aircraft category, operation, occupants and site. Verify other restrictions separately."
 ],
 [
  "49 33",
  "Brief people before you need them",
  "The remote pilot must ensure everyone directly participating understands conditions, roles, hazards, emergency procedures and contingencies. Coordination reduces the time between a warning and a useful response. An observer and pilot must be able to communicate effectively.",
  "At a loud show, agree on simple calls for traffic, a person entering the landing area and a lost link. Name an alternate landing area. Confirm the observer can actually be heard from their assigned position over the music.",
  "Your observer cannot hear you after soundcheck. Can you rely on the original briefing?",
  "No. Restore effective communication or change the plan before flying with that observer."
 ],
 [
  "21 19",
  "Emergency authority has a narrow purpose",
  "An in-flight emergency requiring immediate action may justify a deviation from Part 107 only to the extent necessary to deal with it. The rule lets a pilot address the immediate danger. It does not excuse poor scheduling or create permission to finish a shot.",
  "A genuine control emergency threatens people at the planned recovery point. Protect people, use a safe available option and stop the deviation as soon as the emergency permits. Document what happened. The FAA may request a written report of the deviation.",
  "Does every emergency deviation automatically require the same report as an accident?",
  "No. A deviation report is required on FAA request under §107.21. Separately check the accident reporting triggers in §107.9."
 ],
 [
  "9 21",
  "Know which event starts the clock",
  "The remote pilot in command must report a qualifying operation to the FAA within 10 calendar days. Serious injury to any person, any loss of consciousness, or qualifying damage to other property can trigger reporting. The clock runs from the operation. Weekends count.",
  "Someone briefly loses consciousness but the drone is undamaged. The injury trigger independently matters. Address immediate safety, preserve facts and check any other applicable reporting requirements. Ten days is an outside deadline for this FAA report.",
  "Can you wait for a repair estimate if a loss of consciousness already occurred?",
  "No. That event independently triggers the FAA reporting obligation. Property cost is a separate test."
 ],
 [
  "9",
  "Use the right dollar amount",
  "For repairable property other than the drone, assess the cost of materials and labor. For a total loss, use the fair market value of the property. The Part 107 property threshold is more than $500. Exactly $500 does not exceed it. Injury triggers remain independent.",
  "A broken window needs $390 in glass and $160 in labor. The repair totals $550, so the property threshold is crossed. Damage solely to your own drone is excluded from this particular calculation.",
  "A sign is a total loss. Its fair market value was $470 and a new one costs $650. Which amount matters?",
  "Use $470 for this total-loss test. With no other damage or injury trigger, this example is below the reporting threshold."
 ],
 [
  "17 19",
  "Being fit to fly is a crew issue",
  "A physical or mental condition that would interfere with safe operation can rule out acting as pilot in command, manipulating the controls or serving as visual observer. Fatigue or drowsiness can slow reaction and narrow attention even before someone feels obviously impaired.",
  "After an overnight edit, you find yourself repeatedly missing radio calls. Reassign the role to a qualified, fit person or postpone. A brighter display cannot restore alertness. Seek appropriate professional advice about medication effects.",
  "Can you switch to observer if you are too drowsy to track moving aircraft?",
  "No. Detecting and communicating hazards is central to the observer’s job. Changing titles does not remove the impairment."
 ],
 [
  "31 33",
  "Visual contact is about situational awareness",
  "The pilot, person at the controls and observer if used must be able to see the aircraft throughout flight using unaided vision except corrective lenses. The required observation must be exercised by the pilot and person manipulating the controls, or by a visual observer. It supports knowing location, attitude, altitude, direction and nearby hazards.",
  "A live camera feed shows a perfect doorway composition but misses a helicopter outside the frame. A planned route behind a solid building can break required visual capability even with a strong video signal. Move the flight path or shooting position.",
  "Can you put a spotter on the far side of a building to extend the flight beyond your own ability to see the drone?",
  "No under the ordinary rule. The observer can perform the lookout function but does not remove the required visual capability of the pilot and controller."
 ],
 [
  "49 15",
  "Verify the system before committing",
  "Confirm control links work properly, available power is sufficient and the aircraft is safe for operation. A live video image alone does not prove commands are reaching the aircraft reliably. Preflight planning must also account for airspace, weather, ground hazards, people and property.",
  "Check the actual lost-link behavior, home point and recovery route before takeoff. An automatic climb might avoid trees yet exceed an authorization or hit a wire. If the link remains unreliable, keep the aircraft grounded until the cause is resolved.",
  "The automatic return height clears the roof but exceeds your approved ceiling. What should change?",
  "Choose a recovery plan and launch location that meet both obstacle and airspace constraints. If no safe option exists, do not launch."
 ]
];
const topics={
 fun:['Recreational flights','uas/recreational_flyers'],
 reg:['Aircraft registration','uas/getting_started/register_drone'],
 rid:['Remote ID','uas/getting_started/remote_id'],
 cert:['Pilot certification','uas/commercial_operators/become_a_drone_pilot'],
 laanc:['LAANC','uas/getting_started/laanc'],
 maps:['Facility maps','uas/commercial_operators/uas_facility_maps'],
 guide:['Remote pilot study guide','sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/remote_pilot_study_guide.pdf'],
 air:['Airspace classes','air_traffic/publications/atpubs/aim_html/chap3_section_2.html'],
 chart:['Chart legend','air_traffic/flight_info/aeronav/digital_products/aero_guide/'],
 tfr:['FAA flight restrictions','https://tfr.faa.gov/'],
 weather:['METAR and TAF guide','https://aviationweather.gov/help/data/'],
 aimwx:['Aviation weather','air_traffic/publications/atpubs/aim_html/chap7_section_1.html'],
 runway:['Runway markings','air_traffic/publications/atpubs/aim_html/chap2_section_3.html'],
 radio:['Traffic advisories','air_traffic/publications/atpubs/aim_html/chap4_section_1.html'],
 pattern:['Traffic patterns','air_traffic/publications/atpubs/aim_html/chap4_section_3.html'],
 people:['Flights over people','uas/commercial_operators/operations_over_people']
};
function reference(code){
 if(/^\d+$/.test(code))return ['14 CFR §107.'+code,'https://www.law.cornell.edu/cfr/text/14/107.'+code];
 const [label,path]=topics[code];
 return [label,path.startsWith('https:')?path:'https://www.faa.gov/'+path];
}
function explain(day,index){
 const slot=day===1&&index<2?variant:index;
 const [refs,title,reason,example,question,answer]=explanations[ids[day][slot]];
 const links=refs.split(' ').map(code=>{
  const [label,url]=reference(code);
  return '<a href="'+url+'" rel="noopener" target="_blank">'+label+' ↗</a>';
 }).join('');
 return '<div class="deep"><div class="tag">How it works</div><h3>'+title+'</h3><p>'+reason+'</p>'+
 '<div class="worked"><strong>In practice</strong><p>'+example+'</p></div>'+
 '<div class="tag">Your call</div><p>'+question+'</p><details><summary><span>Reveal the answer</span><span>Hide the answer</span></summary><p>'+answer+'</p></details>'+
 '<div class="sources">'+links+'</div></div>';
}
