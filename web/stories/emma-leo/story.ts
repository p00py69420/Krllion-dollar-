import type { Story } from '../types';

const p = (f: string) => `/stories/emma-leo/${f}`;

/** Example (English): a third wedding anniversary. Rain, blush light, a rose under glass. */
const story: Story = {
  slug: 'emma-leo',
  lang: 'en',
  title: 'For Emma',
  couple: ['Emma', 'Leo'],
  monogram: 'E L',
  theme: {
    sky: [
      { top: '#59636F', bottom: '#8C96A2', ink: '#F7F1EC' },
      { top: '#6B5560', bottom: '#C99186', ink: '#FFF4EE' },
      { top: '#F2D4D1', bottom: '#FBEAE2', ink: '#3A2630' },
      { top: '#F7E1DD', bottom: '#F2C9C6', ink: '#3A2028' }
    ],
    accent: '#9E2B3A',
    glow: '#FFB8B0',
    paper: '#FFF9F5',
    paperInk: '#2E2228',
    fonts: { display: 'fraunces', body: 'ebgaramond', hand: 'caveat' },
    particles: 'petals',
    grain: 0.6,
    leaks: true
  },
  artifact: { kind: 'rose', color: '#B3193A' },
  music: { generative: 'rain', title: 'Paper moons' },
  intro: { line: 'Three years, one umbrella', button: 'Open' },
  sections: [
    { type: 'hero', kicker: 'Married 14 June 2022', subtitle: 'Three years of borrowed umbrellas' },
    {
      type: 'chapter', artifact: 'left', title: 'The umbrella', date: 'October 2019', place: 'Rue des Martyrs',
      text: "It was raining sideways and you had the only umbrella on the street. You held it over a stranger for six blocks and pretended you were going the same way.\n\nYou weren't. I found out at the wedding.",
      photos: [{ src: p('p01-rain.webp'), caption: 'Six blocks' }]
    },
    { type: 'quote', artifact: 'small', text: 'Every rainy day since has felt like a small anniversary.', by: 'Emma' },
    {
      type: 'chapter', artifact: 'right', align: 'right', title: 'The café with the crooked lights', date: 'Winter 2020',
      text: 'We went back every Thursday. You always ordered for me and always got it slightly wrong, and it became my favourite drink.',
      photos: [{ src: p('p02-cafe.webp'), caption: 'Thursdays' }, { src: p('p06-window.webp'), caption: 'Our window seat' }]
    },
    {
      type: 'film', artifact: 'hidden', title: 'Summer, slowly',
      frames: [
        { photo: { src: p('p03-bridge.webp') }, line: 'The bridge where you dropped the ring. Twice.' },
        { photo: { src: p('p04-sea.webp') }, line: 'The sea that week was the colour of your dress.' },
        { photo: { src: p('p05-field.webp') }, line: 'And a field we never found again.' }
      ]
    },
    {
      type: 'polaroids', artifact: 'hidden', title: 'From the shoebox', text: 'Tap any print to look closer.',
      photos: [
        { src: p('p05-field.webp'), caption: 'The lost field' },
        { src: p('p03-bridge.webp'), caption: 'Pont at dusk' },
        { src: p('p04-sea.webp'), caption: 'Étretat, June' },
        { src: p('p02-cafe.webp'), caption: 'Thursday, again' }
      ]
    },
    { type: 'counter', artifact: 'small', since: '2022-06-14', before: 'Married for', after: 'and still sharing one umbrella.' },
    {
      type: 'letter', artifact: 'hidden', to: 'Emma,', from: 'Leo', place: 'Home', date: '14 June 2025',
      text: "Three years ago you promised to love me in sickness, in health and in Paris drizzle. You have kept all three.\n\nI have kept the umbrella. It is broken in two places and I will never throw it away.\n\nHappy anniversary. Let's get caught in the rain again."
    },
    { type: 'finale', artifact: 'center', title: 'Happy anniversary', text: 'A rose that will not wilt, for a love that has not.', signature: 'Leo', ask: { yes: 'I love you too', after: 'Same umbrella, forever.' } }
  ],
  showcase: { occasion: 'Wedding anniversary', blurb: 'Rainy streets turning into a blush summer, with a rose under glass at the end.', cover: p('p01-rain.webp') }
};

export default story;
