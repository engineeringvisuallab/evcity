/**
 * Engineering Institute (campus) - English narration, one line per tour stop.
 * Key = voiceId = file name of a future recording: public/assets/voice/en/campus/<key>.mp3
 */
export const campusVoice = {
  intro:
    'Welcome to the Engineering Institute. This is where a student learns how things are designed, built and tested. The campus has a gate and an administration building, a central quad with the lecture halls and the library, a mechanical workshop, a materials testing lab, an electrical lab, two hostels with a mess hall, and a sports ground. Let us walk through it, starting at the gate.',
  gate:
    'This is the main gate. The access drive from the main road R6-7 ends here. The gate house at the side is where the guard checks visitors, and the barrier arm lifts to let a vehicle in. A campus is a small town, so it needs its own roads, lights and a clear entrance.',
  admin:
    'This is the administration building. The principal, the admission office and the accounts office work on two floors. Its door faces the spine road, and the small car park in front is for visitors. Every student comes here on the first day to register.',
  quad:
    'This is the central quad, the heart of the campus. Four paths meet at the monument in the middle, and the flag flies beside it. Students meet on the grass between classes, and every building opens onto this open space, so nobody has to walk far.',
  lecture:
    'This is the lecture hall block. It has three floors of classrooms and lecture theatres. The columned entrance is called a portico, and it keeps rain off the students. On the roof you can see the air handling units that move cool air into the big halls, and a stair tower at the end.',
  library:
    'This is the central library. Engineers read standards, handbooks and journals here before they design anything. The glass front lets daylight into the reading room, and the quiet floors above hold the book stacks. A book return kiosk stands by the steps.',
  workshop:
    'This is the mechanical workshop, the mechanical unit of the institute. The hall is open to the yard, so you can see the machines at work. Students learn turning, milling, drilling and hand work here. Before an engineer draws a part, he must know how it is made.',
  lathe:
    'These are lathes. A lathe spins the work piece, and a cutting tool moves along it and removes metal. The round part at the front that spins is the chuck, and it grips the work. Shafts, bolts, pulleys and bushes are all made on a lathe.',
  mill:
    'These are milling machines. Here the tool spins and the work moves under it on the table. The spinning tool is called a cutter, and it cuts flat surfaces, slots and the teeth of gears. Together with the lathe it makes most of the parts of a machine.',
  crane:
    'Look up at the overhead crane. It runs on two rails along the hall. The long beam is called the bridge, the trolley moves across the bridge, and the hook goes up and down. So the crane has three motions: long travel, cross travel and lifting. It carries heavy steel blocks safely over the machines.',
  matlab:
    'This is the materials and structures laboratory. Here materials are tested until they break, because an engineer must know how strong a material is before using it in a bridge or a building. The test results decide what size of steel bar or how rich a concrete mix a design needs.',
  utm:
    'This is the universal testing machine. It grips a steel bar at both ends and pulls it with a growing force. The machine records the force and how much the bar stretches. The result is a curve that shows the yield strength, where the bar starts to stretch for good, and the tensile strength, where it finally breaks. Reinforcement bars sold as grade sixty must reach about four hundred and twenty megapascals.',
  tests:
    'Here are three more tests. The red frame crushes a concrete cube. Cubes are cast, kept in the curing tank for twenty eight days, and then crushed to find the compressive strength, which for building concrete is usually twenty to thirty megapascals. The long rig bends a concrete beam with a hydraulic jack at the middle, to see where it cracks. And the stack of sieves on the shaker sorts sand and stone by size.',
  elab:
    'This is the electrical and electronics laboratory. Students build circuits, measure voltage and current, and test motors and transformers. The mains supply in Bangladesh is two hundred and thirty volts at fifty hertz. On the roof, sixteen solar panels change sunlight into direct current electricity, and an inverter turns it into alternating current.',
  wind:
    'This is a small wind turbine. The wind pushes on the blades, which are shaped like an aeroplane wing, so the rotor turns. The rotor drives a generator that makes electricity. The power grows with the cube of the wind speed, so twice the wind gives eight times the power. Students measure it and compare it with the solar panels.',
  lake:
    'This is the campus lake, beside the electrical lab. It stores rain water for the campus, cools the air and gives students a calm place to walk and think. A low stone wall keeps the edge safe, benches and lamps line the promenade, and on the little island stands a pavilion. Ducks swim on the water. Many real campuses are built around a lake like this one.',
  hostel:
    'These are the two student hostels. Each has four floors, with a balcony on every floor, and the doors face the east road. The tank on the roof stores water, so the taps keep running when the supply is low. Students park their bicycles at the front, because everything on this campus is a short ride away.',
  mess:
    'This is the mess hall. Meals are cooked in the kitchen and served here three times a day. The tall pipe on the roof is the vent that carries smoke and steam out of the kitchen. A good hostel always keeps its kitchen and dining hall close together.',
  sports:
    'This is the sports ground. The red surface is a running track, and inside it is the football pitch with a goal at each end. The four tall masts carry floodlights for evening matches. The bleachers on the north side seat the crowd, and you can see runners training on the track. Sport keeps a student healthy and teaches teamwork, which every engineer needs.',
  dept:
    'These are two of the department buildings. Every branch of engineering has its own department with teachers, classrooms, drawing halls and research rooms. On the left is Civil Engineering, which teaches buildings, bridges, roads and water. On the right is Computer Science and Engineering, which teaches programs, networks and data.',
  auditorium:
    'This is the auditorium. The institute holds its convocation here, and also seminars, competitions and cultural programs. The tall block at the back is the stage house, where lights, curtains and scenery hang above the stage. A big hall like this needs wide exits and strong ventilation for the safety of the crowd.',
  mosque:
    'This is the central mosque, a quiet place of prayer for students and teachers. It has a prayer hall under the big dome, four small domes at the corners and a tall minaret. A real campus gives its students a place to pray, and the same care goes into the design of every campus building.',
  medical:
    'This is the medical centre. A doctor and a nurse treat small injuries and illnesses, and the ambulance stands ready to take serious cases to the hospital. Labs and workshops have real hazards, so every engineering campus keeps first aid close by.',
  student:
    'This is the student centre. The ground floor is the cafeteria, and the upper floor has rooms for student clubs such as robotics, debating and photography. Next door is the bank with its cash machine, where students collect their stipend and pay their fees.',
  minar:
    'This is the Shaheed Minar, a memorial to the martyrs of the Language Movement of nineteen fifty two. Students lay flowers here on the twenty first of February. Beside it is the campus pond. It stores rain water, cools the air and brings birds to the campus.',
  bus:
    'This is the campus bus stop. The shuttle runs along the spine road, from the east road to the west end and back, and waits a few seconds at each stop. In Bangladesh we drive on the left, so the bus going east uses the northern lane. A bus saves students a long walk between hostel and class.',
  drive:
    'And this is the way out. The access drive runs south from the gate and meets the main road R6-7 in a T junction. The mouth of the drive widens so that buses and trucks can turn in without stopping the traffic. Thank you for visiting the Engineering Institute.',
} as const;

export type CampusVoiceId = keyof typeof campusVoice;
