/**
 * Offshore oil, gas and wind site - English narration, one line per tour stop.
 * Key = voiceId = file name of a future recording: public/assets/voice/en/offshore/<key>.mp3
 * Plain ASCII only (the voice picks the English voice from the script of the text).
 */
export const offshoreVoice = {
  intro:
    'Welcome to the offshore site. Here, in about 45 metres of water, a fixed steel platform produces oil and gas from wells under the sea bed, and three wind turbines make electricity from the sea wind. Follow the tour from the sea bed to the top of the derrick, then along the pipelines and the power cable.',
  jacket:
    'This is the jacket, the steel foundation of the platform. Four battered legs, leaning slightly outwards for stability, are tied together by diagonal braces. The frame stands on the sea bed and lifts the deck high above the waves. Piles are driven through the legs deep into the soil, so the whole structure can resist wind, waves and current for decades. Jackets like this are used in water from a few tens of metres to a few hundred metres deep.',
  splash:
    'The band painted yellow is the splash zone, where waves wet the steel and the air dries it again. This is where steel corrodes fastest, so it gets the thickest coating. Below the water the silver blocks are sacrificial anodes, made of a metal that corrodes more easily than steel. They dissolve slowly instead of the legs. This is called cathodic protection, and the anodes are checked and replaced during inspections.',
  foundation:
    'Down at the sea bed each leg ends in a mudmat, a flat steel raft that stops the leg from sinking into soft mud before the piles are driven. The piles go through the pile sleeves and are hammered tens of metres into the soil. Notice how the legs are wider at the bottom than at the top: the wide base gives stability against overturning.',
  deck:
    'This is the main deck, the working surface of the platform, about 18 metres above the sea. That height is called the air gap, and it is chosen so that even the biggest expected wave passes under the deck. Everything on the deck is packed close together because every square metre has to be carried by the steel below.',
  wells:
    'Six conductor pipes run from here down through the jacket and into the sea bed, one for each well. Each well is drilled thousands of metres down to the reservoir rock. The red stack on top of a well is the Christmas tree, a block of valves that controls the flow and can shut the well in an emergency. The pipes leaving it carry a mix of oil, gas and water to the header.',
  derrick:
    'This is the drilling derrick. The top drive, the rotating machine that moves up and down inside the tower, turns the drill string, a long chain of steel pipes with a drill bit at the end that grinds through rock. Drilling mud is pumped down the pipe and comes back up outside it. The mud cools the bit, carries the rock cuttings to the surface, and its weight holds back the pressure of oil and gas in the rock, which prevents a blowout.',
  separator:
    'Well fluid is a mixture of oil, gas and salty water, and gravity separates it here. Inside this horizontal separator the gas rises to the top, the oil floats in the middle, and the heavier water sinks to the bottom. The level gauge on the side shows the three layers. Each fluid leaves through its own outlet. The water is cleaned before it goes back into the sea.',
  gas:
    'The gas leaves the top of the separator and passes through the scrubber, a vertical vessel that takes out liquid droplets. Then the compressor raises its pressure so it can flow through the export pipeline to the shore. The yellow dots show the gas moving through the yellow pipes.',
  oil:
    'The oil leaves the bottom of the separator and is pushed by this export pump into the oil riser. A riser is a vertical pipe that carries the fluid from the deck down to the pipeline on the sea bed. The orange dots show the oil moving. The oil and the gas leave through two separate risers, standing side by side outside the north face of the jacket.',
  power:
    'A platform is an island with no electric grid. These two gas turbine generators burn part of the gas the platform produces to make electricity for the pumps, the compressor, the lights and the living quarters. The grey plumes are their exhaust. A power cable from the wind farm can share this load and save fuel.',
  flare:
    'This long boom carries the flare. If the pressure in a vessel gets too high, relief valves open and the gas flows to the knock-out drum, which catches liquid droplets, and then to the flare tip, where it is burned. The boom is long so that the heat and the flame stay far from the people on the deck. Burning the gas is much better than releasing it, because methane warms the climate far more than the carbon dioxide made by burning it.',
  quarters:
    'These are the living quarters and, on top of them, the helideck. The crew work in shifts of several weeks and then go home by helicopter. The helideck is a square about 22 metres wide with a white circle and an H, a ring of lights for night landings and a safety net round the edge. The two orange boats on the east side are the lifeboats for an emergency evacuation.',
  crane:
    'This pedestal crane unloads the supply vessel. Food, drilling mud, pipes and spare parts arrive in containers and baskets, and the crane operator lifts them between the vessel and the deck. The boom swings out over the vessel and the hook goes up and down. The crane works only in moderate waves, because a heaving vessel can make a load swing dangerously.',
  landing:
    'This is the boat landing. The floating pontoon rises and falls with the tide between two guide piles, and a long stair climbs from it to the deck. People transferring from a boat step across here. If you swim here, climb out by the steps at the east end of the pontoon, then walk up the stair to the platform.',
  vessel:
    'This is a platform supply vessel. Its cargo deck is at the back, next to the platform, with the bridge and the accommodation at the front, so the crane can reach the cargo. The vessel is held in position by its engines and thrusters, and it rolls gently on the swell, just as a real ship does.',
  risers:
    'Here are the two export risers. They are steel pipes clamped to the outside of the jacket, running from the deck down to the sea bed, where each one bends into the pipeline. The riser is a critical part. It carries oil or gas at high pressure and it must resist waves, current and ship impact, so it is placed on the protected side of the jacket.',
  pipelines:
    'On the sea bed the oil and gas pipelines run north towards the shore, about four metres apart. They are wrapped in concrete to protect them and to keep them from floating. Cleaning and inspection devices called pigs are sent through the pipe from time to time. At the end of the area a pipeline end manifold, the PLEM, connects each line to the next section, and a buoy marks the place for boats.',
  subsea:
    'Not every well needs its own platform. This satellite well is a Christmas tree sitting on the sea bed. Its flowline runs along the bottom to the platform, and a thin umbilical next to it carries hydraulic fluid, electric power and chemicals to operate the valves from the platform. This way a field can reach oil that lies far from the platform.',
  windfarm:
    'Here is the wind farm. Wind at sea is stronger and steadier than on land, and there are no hills or buildings to slow it down, so a turbine produces more energy. These are 5 megawatt class turbines. The rotor is about 110 metres across, wider than a football pitch is long, and the tips reach about 150 metres above the sea.',
  turbine:
    'Inside the nacelle, the housing behind the rotor, a gearbox raises the slow turning of the blades to the fast turning of the generator. The whole nacelle turns on a yaw bearing to face the wind, and each blade can twist on its root to take less or more wind. The rotor turns about 6 to 12 times a minute, which still moves the blade tips at well over 100 kilometres per hour.',
  monopile:
    'This turbine stands on a monopile, a single steel tube more than 6 metres across, driven deep into the sea bed. On top sits the yellow transition piece, which joins the pile to the tower, carries the boat landing and the ladder, and holds the platform for technicians. A monopile is the cheapest foundation in shallow water, up to about 40 metres deep.',
  cable:
    'The turbines are connected to each other by cables on the sea bed. The gold dots show the electricity moving. A power cable leaves the middle turbine and reaches the platform through the J-tube, a curved pipe on the jacket that protects the cable from the waves. In this way the platform can use wind power instead of burning its own gas.',
  summary:
    'You have seen the whole site: the jacket on the sea bed, the wells and derrick, the separator and compressor, the flare, the risers and pipelines, the satellite well, and the wind farm with its cable. One site, two energy sources, and a lot of engineering to keep people safe at sea.',
} as const;

export type OffshoreVoiceId = keyof typeof offshoreVoice;
