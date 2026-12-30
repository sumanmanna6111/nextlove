export interface LoveConfig {
  partnerName: string;
  yourName: string;
  proposalText: string;
  finalMessage: string;
  /** Optional URL to an .mp3/.ogg/.m4a file. Leave "" for built-in romantic Web Audio soundtrack. */
  musicUrl: string;
  colors: {
    backgroundTop: string;
    backgroundBottom: string;
    petalWine: string;
    petalRuby: string;
    petalBright: string;
    petalLip: string;
    stemDark: string;
    stemLight: string;
    sepal: string;
    thorn: string;
    heartGlow: string;
    stardust: string;
    accent: string;
  };
}

export const CONFIG: LoveConfig = {
  partnerName: 'My Dearest',
  yourName: 'Yours Always',
  proposalText: 'Every petal holds a word for you. Will you be mine, forever?',
  finalMessage: 'You just made my whole universe bloom.',
  musicUrl: '',
  colors: {
    backgroundTop: '#14040c',
    backgroundBottom: '#030103',
    petalWine: '#380310',
    petalRuby: '#bd0e36',
    petalBright: '#e8265c',
    petalLip: '#f285a8',
    stemDark: '#123821',
    stemLight: '#54be74',
    sepal: '#2d7c46',
    thorn: '#873139',
    heartGlow: '#d9164c',
    stardust: '#dca6ba',
    accent: '#f06292',
  },
};
