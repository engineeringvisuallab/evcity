/**
 * Nuclear power plant - English narration, one line per tour stop.
 * Key = voiceId = file name of a future recording: public/assets/voice/en/nuclear/<key>.mp3
 * N-1: intro and gate. N-2: admin and checkpoint. N-3: reactor. N-4: primary loop. N-5: secondary side. N-6: cooling. N-7: fuel, diesel, radiation zones. N-8: control room, summary. More lines are added with each next step (N-3..N-8).
 */
export const nuclearVoice = {
  intro:
    'Welcome to the nuclear power plant site. Here a controlled chain reaction in uranium fuel makes heat, the heat makes steam, and the steam turns a turbine, just like a thermal plant but without burning anything. This site is being built step by step: the reactor, the steam generators, the turbine hall and the cooling tower will appear one after another.',
  gate:
    'This is the main gate. A nuclear site is the most strictly guarded industrial site there is. Everyone is checked here, and the area inside is divided into zones: the closer you go to the reactor, the stricter the rules and the radiation monitoring.',
  admin:
    'This is the administration building and the car park. Managers, engineers and visitors work here, outside the protected area. Notice the distance: the offices are kept away from the reactor on purpose.',
  checkpoint:
    'This is the security checkpoint of the protected area. Everyone who goes in is checked, and carries a dosimeter, a small device that records radiation dose. The yellow trefoil sign means radiation: read it, respect it. A double fence and cameras surround the whole inner area.',
  containment:
    'This is the reactor containment building. Its steel-lined concrete walls are more than one metre thick, and the dome is shaped to resist pressure. If anything goes wrong inside, this is the last barrier that keeps radioactive material from reaching the people outside. For learning, we have cut a wedge out of the wall so you can look in.',
  vessel:
    'Inside stands the reactor vessel, a tall steel cylinder with thick walls. It holds the fuel and the water that flows around it. The water has two jobs: it carries the heat away, and it slows the neutrons down so that the chain reaction can continue. Four pipes on the side are the inlet and outlet of the cooling loops.',
  rods:
    'The glowing part is the core, made of hundreds of fuel assemblies. Above it hang the control rods. When the rods slide down between the fuel, they absorb neutrons and the reaction slows. When they are lifted, power goes up. Watch the glow: it follows the rods. In an emergency all rods drop at once and shut the reactor down. This is called a scram.',
  primary:
    'This is the primary loop. Water flows from the reactor through the orange hot leg to a steam generator, gives its heat away, and returns through the blue cold leg to the reactor. There are four identical loops. The water here is under about 155 times atmospheric pressure, so even at over 300 degrees Celsius it does not boil. It never leaves this closed circuit, and it is the only water that touches the fuel.',
  steamgen:
    'The tall unit is a steam generator. Hot primary water enters at the bottom and runs through thousands of thin U-shaped tubes, which you can see through the glass-like shell. Outside the tubes, clean secondary water takes the heat and turns into steam. The two waters never mix, and the tube wall is a barrier that keeps radioactivity inside the primary loop.',
  pump:
    'This is a reactor coolant pump. A big motor on top turns the impeller that pushes the water around the loop. The flywheel you see spinning keeps the pump coasting for a while even if the power fails, so cooling continues while the reactor shuts down.',
  pressurizer:
    'The pressurizer is a tall tank connected to one hot leg. The lower part holds water and the upper part holds steam. Electric heaters at the bottom raise the pressure, and a cold water spray at the top lowers it. This keeps the whole primary loop at the right pressure.',
  steam:
    'Here the secondary side begins. In each steam generator, clean water boils into steam. Four pipes carry that steam out of the containment and join into one big main steam header, which crosses the road on a pipe bridge and goes to the turbine hall. This steam is not radioactive in normal operation, because it never touched the reactor water.',
  hall:
    'This is the turbine hall. Its south side is left open so you can see the machines. A raised concrete deck carries the turbines and the generator, and the condenser sits under it. Everything here is very similar to a coal or gas power plant, only the heat source is different.',
  turbine:
    'The steam first enters the high pressure turbine. Then it passes through two moisture separator reheaters, which dry it and warm it up so that water droplets do not damage the blades. After that it flows through two low pressure turbines, where it expands and gives most of its energy. The discs you see turn together on one long shaft at 1500 revolutions per minute.',
  generator:
    'At the end of the same shaft sits the generator. A rotating electromagnet inside the generator makes electricity, about 1000 megawatts, enough for a large city. The step-up transformer outside raises the voltage so the power can travel far through the grid.',
  condenser:
    'After the last turbine the steam is almost cold and at very low pressure. It flows into the condenser, which sits under the turbines. Thousands of tubes carrying cooling water turn the steam back into liquid water. The low pressure here pulls the steam through the turbine, so a good condenser makes the plant more efficient. The cooling water comes from the cooling tower, which we add in the next step.',
  feedwater:
    'The condensed water is pumped back. A condensate pump moves it through feedwater heaters, a deaerator removes dissolved air, and a feed pump raises its pressure. Then the water travels through the feedwater ring inside the containment and enters the four steam generators again. This is a closed circuit, so the same water is used over and over.',
  cooling:
    'The condenser needs a lot of cold water to turn the exhaust steam back into liquid. Cold water from the tower basin is pumped to the west end of the condenser, flows through the tubes, takes the heat, and leaves at the east end a little warmer. The big orange pipe carries this warm water to the cooling tower. This is a third water circuit, completely separate from the other two.',
  tower:
    'This is a natural draught cooling tower. The warm water is sprayed over a grid of plastic slats called the fill, and falls in small drops. Air enters at the bottom, and since warm moist air is lighter, it rises up the tall curved chimney by itself, with no fan. A small part of the water evaporates and takes heat with it, and that is the white cloud you see. It is only water vapour, not smoke and not radioactive.',
  intake:
    'Because some water leaves as vapour, the tower needs make-up water. It comes through this intake channel from a river or a lake. A screen keeps fish and debris out, and a pump house pushes the water into the basin. The cold water pumps near the basin then send it back to the condenser, and the circuit starts again.',
  fuelbuilding:
    'South of the reactor stands the spent fuel building. When fuel has been in the reactor for about four to five years, it is moved here under water, through the transfer tube you can see between the two buildings. The building is open on the south side only for this lesson.',
  pool:
    'This is the spent fuel pool. Used fuel is still very hot and still radioactive, so it sits in racks under many metres of water. The water does two jobs: it carries away the decay heat, and it is a shield, so a person standing at the edge receives almost no radiation. The faint blue glow at the top of the fuel is real: it is called Cherenkov light.',
  crane:
    'The fuel handling crane moves along the pool on rails, and lowers a long mast with a grapple. The operator never touches the fuel. Every movement is slow and is done with the fuel always under water.',
  casks:
    'After several years of cooling in the pool, fuel can move to dry storage. Each fuel bundle goes into a sealed steel canister inside a thick concrete cask. The casks cool themselves by natural air flow through the vents, with no pumps, and the concrete shields the radiation. This is how used fuel is kept safe until a final repository is ready.',
  diesel:
    'If the plant loses all outside electricity, two emergency diesel generators start within seconds. Each one alone can power the pumps that keep the reactor and the fuel pool cool. They are tested regularly, which is why you may see the lamp turn orange, the engine shake and dark exhaust rise from the stack.',
  zones:
    'Radiation zones keep everyone safe. Green is the supervised area, like the offices. Yellow is the controlled area inside the fence, where you wear a dosimeter. Orange marks a radiation area, such as the line around the containment. Red is a high radiation area, like inside the containment while the reactor runs, and nobody goes in. At the door of the fuel building, a contamination monitor checks hands and clothes.',
  controlroom:
    'This is the main control building. The control room is open on the road side for this lesson. A small team of licensed operators works here around the clock, in shifts, and they watch the whole plant on one wall of screens. The room is built to stay safe and usable even in an emergency.',
  panels:
    'On the video wall you can see reactor power, the position of the control rods, a temperature trend, the turbine speed and a row of status lamps. These screens follow the real plant: when the rods go up, power rises. The operators have a desk for each main system, and a supervisor watches the whole room from the back.',
  scram:
    'The red button under the yellow guard is the scram button. About every ninety seconds we show a demonstration scram: all the control rods drop at once into the reactor, the power bars fall, the lamps and the ceiling alarm turn red, and after a few seconds the plant returns to normal. In a real plant, the system does this automatically within a moment, if anything goes beyond a safe limit.',
  summary:
    'Let us look at the whole plant. There are three separate water circuits: the primary loop, which touches the fuel; the secondary loop, which makes the steam and drives the turbine; and the cooling water loop, which ends in the tower. Radioactive material is held back by several barriers, one inside the other: the fuel itself, the steel reactor vessel and primary loop, and the thick containment building. Add the safety systems, the emergency power and the radiation zones, and you have defence in depth, the main idea of nuclear safety.',
} as const;

export type NuclearVoiceId = keyof typeof nuclearVoice;
