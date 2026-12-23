export interface ToyTheme3D {
  name: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  fogColor: number;
  floorTop: number;
  floorRim: number;
  hemiSky: number;
  hemiGround: number;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  cloudColor: number;
  puddingColor: number;
  petColors: number[];
  isDark: boolean;
}

export const THEMES_3D: ToyTheme3D[] = [
  {
    // Cotton-Candy Toybox (luminous, dreamy, joyful studio lighting!)
    name: 'cotton_candy',
    skyTop: '#ffd9ee',
    skyMid: '#e8dcff',
    skyBottom: '#ccf1ff',
    fogColor: 0xefe3ff,
    floorTop: 0xfff5fb,
    floorRim: 0xffcce6,
    hemiSky: 0xfff7ff,
    hemiGround: 0xe3d1ff,
    keyColor: 0xfff3de,
    keyIntensity: 1.55,
    rimColor: 0x99e8ff,
    cloudColor: 0xffffff,
    puddingColor: 0xff9ec8,
    petColors: [
      0xffb3d6, // strawberry milk
      0xcbb8ff, // taro lavender
      0xa3ebff, // ramune soda
      0xffe896, // yuzu custard
      0xb5f2cc, // melon cream
      0xffc8a6, // peach mochi
      0xfff6fa  // marshmallow
    ],
    isDark: false
  },
  {
    // Peach Golden Hour (warm creamy afternoon sunlight!)
    name: 'peach_hour',
    skyTop: '#ffe3c4',
    skyMid: '#ffd0df',
    skyBottom: '#ded4ff',
    fogColor: 0xffe4df,
    floorTop: 0xfff8f2,
    floorRim: 0xffceb3,
    hemiSky: 0xfff5e6,
    hemiGround: 0xf7cbd6,
    keyColor: 0xffe6ba,
    keyIntensity: 1.7,
    rimColor: 0xffb3db,
    cloudColor: 0xfffaf5,
    puddingColor: 0xffab78,
    petColors: [
      0xffc2a3,
      0xffb0cd,
      0xffe594,
      0xd5baff,
      0xb5ebff,
      0xffd0b8,
      0xfff7f0
    ],
    isDark: false
  },
  {
    // Matcha Cream Spa (calming mint-milk sanctuary!)
    name: 'matcha_spa',
    skyTop: '#d2faea',
    skyMid: '#cff1f9',
    skyBottom: '#e5f8d0',
    fogColor: 0xdff7f2,
    floorTop: 0xf4fff9,
    floorRim: 0xb0edd2,
    hemiSky: 0xf2fff8,
    hemiGround: 0xbae8dd,
    keyColor: 0xfffbe6,
    keyIntensity: 1.5,
    rimColor: 0x99f0ff,
    cloudColor: 0xf6fffb,
    puddingColor: 0x8ae8b8,
    petColors: [
      0xaef0cc,
      0xa8e8ff,
      0xffea9e,
      0xffbdd8,
      0xd0beff,
      0xcff09e,
      0xf5fff9
    ],
    isDark: false
  },
  {
    // Starlight Cozy Bedroom (velvety twilight pastel with glowing rim!)
    name: 'starlight',
    skyTop: '#241c4a',
    skyMid: '#3a2b69',
    skyBottom: '#2b3e6e',
    fogColor: 0x302659,
    floorTop: 0x453573,
    floorRim: 0x7b63bd,
    hemiSky: 0xcab8ff,
    hemiGround: 0x2c204d,
    keyColor: 0xffe8cc,
    keyIntensity: 1.45,
    rimColor: 0xff94d2,
    cloudColor: 0x6c59a1,
    puddingColor: 0xe688c6,
    petColors: [
      0xffb8db,
      0xd0c2ff,
      0xb0ecff,
      0xffe699,
      0xb2f0cc,
      0xffcba8,
      0xf7efff
    ],
    isDark: true
  }
];
