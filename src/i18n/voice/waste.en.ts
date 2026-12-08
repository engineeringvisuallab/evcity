/**
 * Waste Management Complex - English narration, one line per tour stop (W5).
 * Key = voiceId = file name of a future recording: public/assets/voice/en/waste/<key>.mp3
 */
export const wasteVoice = {
  'waste-intro':
    'This complex takes the solid waste of the city and turns it into something useful. Recyclables are sorted and sold, waste burns to make electricity, food waste becomes compost and biogas, and only what is left is buried safely.',
  'waste-gate':
    'Every truck enters through this gate in the left lane and leaves in the right lane. The gate house keeps a record of each vehicle.',
  'waste-weigh':
    'A loaded truck stops on the weighbridge. Load cells under the steel platform weigh it. The truck is weighed again when it leaves empty, and the difference is the weight of the waste it brought.',
  'waste-wash':
    'Trucks that have been on the waste area drive through the water trough, and spray bars wash the mud and waste off the wheels, so the public road stays clean.',
  'waste-hall':
    'Collection trucks back onto the tipping apron and tip their load into the hall. A wheel loader pushes the heap together and feeds the infeed hopper. Big items such as sofas and tyres are pulled out here by hand.',
  'waste-trommel':
    'The infeed conveyor lifts the waste into the trommel, a big rotating drum with holes in its wall. Small pieces, mainly food waste, fall through the holes and go to composting. The larger pieces travel on to the sorting line.',
  'waste-sorting':
    'Workers stand on both sides of the sorting belt and pick out plastic, paper and metal by hand. A magnet over the belt lifts the steel cans, and an eddy current drum throws aluminium cans out of the stream.',
  'waste-baler':
    'Loose plastic, paper and metal are bulky. The baler squeezes them with a hydraulic ram into tight bales, so one truck can carry much more to the buyers who recycle them.',
  'waste-bays':
    'Each material has its own bay: plastic, paper, metal and glass. A forklift carries the bales from the baler to the bays. Recycling saves energy and raw material, and it keeps waste out of the landfill.',
  'waste-wte':
    'Waste that cannot be recycled is burned here at about eight hundred and fifty degrees. The heat boils water into steam, the steam spins a turbine, and a generator makes electricity. Burning also shrinks the waste to about a tenth of its volume.',
  'waste-bunker':
    'Trucks tip the waste into the bunker, a deep storage pit. A crane with a grab mixes the waste so that it burns evenly, and lifts it into the furnace hopper.',
  'waste-boiler':
    'In the furnace the waste burns on a moving grate. The hot gas passes through boiler tubes full of water, and the steam collects in the drum on the roof. The ash falls to the bottom, where the metal is picked out and the rest is used for road base.',
  'waste-turbine':
    'Steam from the boiler spins the turbine at three thousand turns a minute, which is exactly right for a fifty hertz generator. The generator makes the electricity, and the condenser turns the used steam back into water.',
  'waste-stack':
    'Before the gas leaves, it is cleaned. Lime neutralises the acid gases, activated carbon takes out dioxins and mercury, and bag filters catch the dust. The white cloud above the stack is mostly water vapour. The cooling tower beside it gives back the waste heat of the steam.',
  'waste-compost':
    'Food and garden waste is piled in long rows called windrows. A turner drives along each row to mix in air. For eight to twelve weeks the heap stays at fifty five to sixty five degrees, which kills germs, and it turns into compost for farms.',
  'waste-biogas':
    'Wet food waste goes into sealed tanks without air. Bacteria break it down and give off biogas, which is mostly methane. A gas engine burns it to make electricity and heat, and the flare burns any extra. What is left is a fertiliser.',
  'waste-landfill':
    'This is the sanitary landfill, the last stop for waste. Only what cannot be recycled, composted or burned comes here, mainly the ash and inert rubbish. Unlike an open dump, the waste lies inside a sealed cell: a clay bund three metres high runs all round it, and a liner under it keeps the dirty water out of the ground.',
  'waste-liner':
    'Look at the cut at the west end, where the layers can be seen. At the bottom is half a metre of compacted clay. On it lies a black H D P E plastic sheet two millimetres thick, then a geotextile felt that protects the sheet, and then thirty centimetres of gravel. Perforated pipes in the gravel collect every drop of leachate and lead it to the sump.',
  'waste-face':
    'This is the working face, where today\'s waste is placed. The yellow compactor drives up and down over the waste with its heavy steel padfoot wheels and squeezes it to about one tonne per cubic metre. The dozer spreads it in thin layers. At the end of the day the face is covered with fifteen centimetres of soil from the heap, which keeps away birds, flies and smell.',
  'waste-gaswells':
    'The east part of the cell is full and closed. It has a final cover of clay, topsoil and grass. Inside, the buried waste slowly rots without air and makes landfill gas, about half methane. The yellow well heads collect the gas, a blower pulls it through the header pipe, and the enclosed flare burns it, because methane is a much stronger greenhouse gas than carbon dioxide.',
  'waste-leachate':
    'Rain that soaks through the waste becomes leachate, a dark and very polluted liquid. Pumps in the sump lift it into this lined pond, where floating aerators mix air into it. Then the treatment container cleans it with a membrane bioreactor and reverse osmosis. The white wells around the cell let the laboratory test the ground water up and down stream.',
  'waste-drive':
    'The six lane road R6-13 used to stop short, fifty five metres south of the gate. This access drive now carries it into the complex: it widens from the twenty six metre haul road to the full road, curves onto the road\'s line and joins its last cross section, so collection trucks can drive straight in.',
  'waste-admin':
    'The administration building has the offices, the control room and the records of every load. Engineers plan the daily work here.',
  'waste-lab':
    'The laboratory tests water from the leachate pond and the wells, and the air at the stack. The results show whether the plant is clean and safe for its neighbours.',
} as const;
export type WasteVoiceId = keyof typeof wasteVoice;
