// A font file of the app is bundled as an asset, whose number Metro gives (ADR-012).
declare module '*.ttf' {
  const font: number;
  export default font;
}
