declare module '@svg-maps/india' {
  export interface SvgMapLocation {
    id: string;
    name: string;
    path: string;
  }
  export interface SvgMap {
    label: string;
    viewBox: string;
    locations: SvgMapLocation[];
  }
  const indiaMap: SvgMap;
  export default indiaMap;
}

declare module '@svg-maps/usa' {
  import type { SvgMap } from '@svg-maps/india';
  const usaMap: SvgMap;
  export default usaMap;
}
