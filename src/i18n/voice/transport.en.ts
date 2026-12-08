/**
 * Highway & Traffic Engineering Centre - English narration, one line per tour stop. Key = stop id = voiceId.
 */
export const transportVoice = {
  intro: 'Welcome to the Highway and Traffic Engineering Centre. Here engineers learn how a road is designed, built, tested and run. There is a toll plaza, a traffic control centre, a signalised junction, a roundabout, a pavement test track, an asphalt plant and scale models of big interchanges.',
  toll: 'Every vehicle that enters crosses the weigh-in-motion strip. Sensors in the road weigh each axle while the truck is still moving, so overloaded trucks can be stopped before they damage the pavement. Then the toll booths collect the fee. One overloaded axle can do as much damage as thousands of cars.',
  tmc: 'This is the traffic management centre. Cameras on the poles, loops in the road and the weigh-in-motion strip send their data here. Operators watch the video wall, change the signal timings and put warnings on the variable message sign over the road.',
  junction: 'This junction is controlled by signals. The north-south road and the east-west road get green in turns, with an amber warning between them. The time each road gets is set from the traffic counts. Zebra crossings and stop lines keep the pedestrians safe.',
  roundabout: 'A roundabout makes every car slow down and give way to the traffic already on the ring. It needs no signals, and crashes here are slow and glancing, so they are much less serious than at a crossroads.',
  layers: 'A road is a stack of layers. At the bottom is the natural soil, the subgrade. On it come the granular subbase and the base, which spread the wheel load. On top are the binder course and the thin wearing course of asphalt that the tyres touch. Each layer is stronger than the one below.',
  apt: 'This machine is an accelerated pavement tester. A loaded wheel runs back and forth over the test lane day and night. In a few months it gives the road the damage of twenty years of traffic, so engineers can see which design lasts longest.',
  asphalt: 'This is the asphalt mixing plant. Stone of different sizes comes from the bins, the drum dryer heats it to about one hundred and sixty degrees, and hot bitumen from the tanks is mixed in. The dust is caught in the bag house before the gas leaves the stack. The hot mix is stored in the silos and loaded into trucks.',
  models: 'These are scale models of three interchanges from the Bogura structures kit: a cloverleaf with four loops, a diamond with four straight ramps and signals below, and a four level stack. An interchange lets two highways cross without any car having to stop.',
  lab: 'In the road materials lab soil and stone are tested. The C B R test pushes a plunger into compacted soil to measure how strong the subgrade is, and that number decides how thick the pavement must be.',
} as const;
