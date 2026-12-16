// Body colours offered in the N menu 3D viewer (colours taken from the showroom packs). `null` = the vehicle's own factory colour.
export interface VehiclePaint {
  name: string;
  hex: number | null;
}

export const VEHICLE_PAINTS: VehiclePaint[] = [
  { name: 'আসল রং', hex: null },
  { name: 'Obsidian Truffle', hex: 0x0c0e13 },
  { name: 'Yukon Champagne', hex: 0xc4aa7e },
  { name: 'Alabaster Pearl', hex: 0xeae6dc },
  { name: 'Midnight Sapphire', hex: 0x0e203d },
  { name: 'Burgundy Velvet', hex: 0x4b0e1b },
  { name: 'Russet Bronze', hex: 0x6f432a },
];
